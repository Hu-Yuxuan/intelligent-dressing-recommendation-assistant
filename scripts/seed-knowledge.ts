/**
 * scripts/seed-knowledge.ts
 *
 * 一次性脚本：让 LLM 生成 200+ 条穿搭规则 → embed → 写入 LanceDB
 *
 * 用法：
 *   npx tsx scripts/seed-knowledge.ts
 *
 * 也可以加参数：
 *   npx tsx scripts/seed-knowledge.ts --dry-run     # 只生成 JSON 不入库
 *   npx tsx scripts/seed-knowledge.ts --from-cache  # 从已有 JSON 重新入库
 */

import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";

// 加载 .env.local
config({ path: path.join(process.cwd(), ".env.local") });

import { generateAllRules } from "../src/lib/knowledge/generator";
import { upsertRules, countRules } from "../src/lib/knowledge/store";
import type { OutfitRule } from "../src/lib/knowledge/types";

const CACHE_FILE = path.join(process.cwd(), "data", "knowledge", "rules.json");
const DRY_RUN = process.argv.includes("--dry-run");
const FROM_CACHE = process.argv.includes("--from-cache");

async function main() {
  console.log("=".repeat(60));
  console.log("Knowledge Seeding Script");
  console.log("=".repeat(60));
  console.log(`mode: ${DRY_RUN ? "DRY RUN" : "LIVE"} | cache: ${FROM_CACHE ? "USE" : "FRESH"}`);
  console.log();

  let rules: OutfitRule[];

  if (FROM_CACHE && fs.existsSync(CACHE_FILE)) {
    console.log(`[seed] loading from cache: ${CACHE_FILE}`);
    rules = JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"));
    console.log(`[seed] loaded ${rules.length} rules from cache`);
  } else {
    console.log("[seed] generating rules via LLM (this may take 10-15 minutes)…");
    rules = await generateAllRules();

    // 缓存到 JSON 便于人工 review
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(rules, null, 2), "utf-8");
    console.log(`[seed] cached to ${CACHE_FILE}`);
  }

  // 简单去重：按 rule 文本去重
  const seen = new Set<string>();
  const deduped = rules.filter((r) => {
    const key = r.rule.trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(`[seed] ${rules.length} → ${deduped.length} after dedup`);

  // 统计分布
  const byCategory: Record<string, number> = {};
  for (const r of deduped) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
  }
  console.log("[seed] category distribution:", byCategory);

  if (DRY_RUN) {
    console.log("[seed] DRY RUN, skipping DB write.");
    return;
  }

  await upsertRules(deduped);
  const final = await countRules();
  console.log(`[seed] ✓ DB now has ${final} rules`);
}

main().catch((err) => {
  console.error("[seed] FAILED:", err);
  process.exit(1);
});
