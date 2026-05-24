import * as lancedb from "@lancedb/lancedb";
import path from "node:path";
import fs from "node:fs";
import { log } from "../logger";
import { embed, embedBatch, EMBEDDING_DIM } from "./embedding";
import type { OutfitRule, RuleHit, RuleQuery } from "./types";

/**
 * LanceDB 知识库读写层
 *
 * 数据存储路径：项目根/data/knowledge/
 * 表名：outfit_rules
 *
 * Schema:
 *   id          : string
 *   category    : string
 *   weight      : float
 *   data        : string (完整 OutfitRule 的 JSON)
 *   vector      : float32[2048]
 *
 * 元数据过滤通过 LanceDB 的 SQL where 表达式实现。
 */

const DB_DIR = path.join(process.cwd(), "data", "knowledge");
const TABLE_NAME = "outfit_rules";

let dbPromise: Promise<lancedb.Connection> | null = null;
let tablePromise: Promise<lancedb.Table> | null = null;

async function getDB() {
  if (!dbPromise) {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    dbPromise = lancedb.connect(DB_DIR);
  }
  return dbPromise;
}

/**
 * 初始化 / 获取 table（首次时建表）
 */
async function getTable(): Promise<lancedb.Table> {
  if (tablePromise) return tablePromise;
  tablePromise = (async () => {
    const db = await getDB();
    const tableNames = await db.tableNames();
    if (tableNames.includes(TABLE_NAME)) {
      return db.openTable(TABLE_NAME);
    }
    // 建表时需要至少一条样本数据来推断 schema，先留空
    log.info(`[knowledge] creating empty table ${TABLE_NAME}`);
    return db.createTable(TABLE_NAME, [
      {
        id: "__placeholder__",
        category: "body",
        weight: 0,
        data: "{}",
        vector: new Array(EMBEDDING_DIM).fill(0),
      },
    ]);
  })();
  return tablePromise;
}

/**
 * 重置表：开发期重新灌库时使用
 */
export async function resetTable() {
  const db = await getDB();
  const names = await db.tableNames();
  if (names.includes(TABLE_NAME)) {
    await db.dropTable(TABLE_NAME);
    log.info(`[knowledge] dropped table ${TABLE_NAME}`);
  }
  tablePromise = null;
}

/**
 * 批量入库（自动 embedding）
 */
export async function upsertRules(rules: OutfitRule[]): Promise<number> {
  if (!rules.length) return 0;

  log.info(`[knowledge] upserting ${rules.length} rules…`);

  // 分批 embed，避免单次请求过大
  const BATCH = 32;
  const records: Array<{
    id: string;
    category: string;
    weight: number;
    data: string;
    vector: number[];
  }> = [];

  for (let i = 0; i < rules.length; i += BATCH) {
    const slice = rules.slice(i, i + BATCH);
    const vectors = await embedBatch(slice.map((r) => r.searchableText));
    slice.forEach((r, idx) => {
      records.push({
        id: r.id,
        category: r.category,
        weight: r.weight,
        data: JSON.stringify(r),
        vector: vectors[idx],
      });
    });
  }

  // 重建表（更安全，避免 placeholder / 旧数据残留）
  await resetTable();
  const db = await getDB();
  const table = await db.createTable(TABLE_NAME, records);
  tablePromise = Promise.resolve(table);

  log.info(`[knowledge] ✓ upserted ${records.length} rules into ${TABLE_NAME}`);
  return records.length;
}

/**
 * 检索相关规则
 *
 * 策略：先用 query 的 (bodyType + scene + season + styles) 拼接出查询文本，
 * 用向量召回 + 元数据过滤同时进行。
 */
export async function retrieveRules(q: RuleQuery): Promise<RuleHit[]> {
  const topK = q.topK ?? 12;
  const minWeight = q.minWeight ?? 0;

  const queryText = buildQueryText(q);
  const queryVec = await embed(queryText);

  const table = await getTable();

  // LanceDB v0.x 的 search() 用法
  let search = table.search(queryVec).limit(topK * 3); // 多召回一些以便后续重排

  // 元数据过滤：按 weight 阈值
  if (minWeight > 0) {
    search = search.where(`weight >= ${minWeight}`);
  }

  const rawResults = await search.toArray();

  // 反序列化 + 在应用层做条件兼容性筛选与重排
  const candidates: RuleHit[] = rawResults
    .filter((row) => row.id !== "__placeholder__")
    .map((row) => {
      const rule = JSON.parse(row.data as string) as OutfitRule;
      const score = 1 - (row._distance as number); // L2 distance → similarity
      const matched = matchDimensions(rule, q);
      return { rule, score, matchedDimensions: matched };
    });

  // 应用层过滤：去掉条件明显不符的（例如 query 是 "梨形" 但规则只适用 "苹果形"）
  const filtered = candidates.filter((hit) => isCompatible(hit.rule, q));

  // 重排：score * 0.7 + matchBonus * 0.2 + weightBonus * 0.1
  filtered.sort((a, b) => {
    const aScore = composite(a, q);
    const bScore = composite(b, q);
    return bScore - aScore;
  });

  return filtered.slice(0, topK);
}

/**
 * 把 query 拼成自然语言用于向量检索
 */
function buildQueryText(q: RuleQuery): string {
  const parts: string[] = [];
  if (q.bodyType) parts.push(`体型：${q.bodyType}`);
  if (q.season) parts.push(`色彩季型：${q.season}`);
  if (q.scene) parts.push(`穿搭场景：${q.scene}`);
  if (q.styles?.length) parts.push(`风格倾向：${q.styles.join("、")}`);
  if (q.gender) parts.push(`性别：${q.gender}`);
  if (q.height) parts.push(`身高：${q.height}cm`);
  return parts.join("；") || "通用穿搭原则";
}

/**
 * 判断规则与查询条件是否兼容（强约束过滤）
 */
function isCompatible(rule: OutfitRule, q: RuleQuery): boolean {
  const c = rule.conditions;

  // 体型若 rule 限制了，必须命中
  if (c.bodyType && c.bodyType.length > 0 && q.bodyType) {
    if (!c.bodyType.includes(q.bodyType)) return false;
  }
  // 季型
  if (c.season && c.season.length > 0 && q.season) {
    if (!c.season.includes(q.season)) return false;
  }
  // 场景（场景 rule 的限制比较弱，不强约束）

  // 性别
  if (c.gender && c.gender.length > 0 && q.gender) {
    const g = q.gender === "other" ? "any" : q.gender;
    if (!c.gender.includes(g) && !c.gender.includes("any")) return false;
  }

  // 身高
  if (c.heightRange && q.height) {
    const [lo, hi] = c.heightRange;
    if (q.height < lo || q.height > hi) return false;
  }

  return true;
}

function matchDimensions(rule: OutfitRule, q: RuleQuery): string[] {
  const matched: string[] = [];
  const c = rule.conditions;
  if (c.bodyType?.includes(q.bodyType as never)) matched.push("bodyType");
  if (c.season?.includes(q.season as never)) matched.push("season");
  if (q.scene && c.scene?.includes(q.scene)) matched.push("scene");
  if (q.styles?.some((s) => c.style?.includes(s as never))) matched.push("style");
  return matched;
}

function composite(hit: RuleHit, _q: RuleQuery): number {
  const sim = hit.score; // 0-1
  const matchBonus = hit.matchedDimensions.length * 0.05;
  const weightBonus = hit.rule.weight / 10; // 1-10 → 0.1-1
  return sim * 0.65 + matchBonus + weightBonus * 0.15;
}

/**
 * 统计：当前库里多少条规则
 */
export async function countRules(): Promise<number> {
  const table = await getTable();
  const count = await table.countRows();
  // 减去 placeholder
  return count > 0 ? count - 1 : 0;
}
