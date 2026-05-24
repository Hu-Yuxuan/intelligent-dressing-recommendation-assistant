/**
 * 规则生成器
 *
 * 思路：把"规则空间"切分成多个 batch（按体型 × 类别），
 *      每个 batch 让 LLM 输出 8-10 条结构化规则，避免一次输出过长。
 */

import { callChat, extractJSON, getModels } from "../llm";
import { log } from "../logger";
import type { BodyShape, ColorSeason, OutfitRule, RuleCategory, StyleTag } from "./types";

const BODY_SHAPES: BodyShape[] = ["梨形", "苹果形", "沙漏形", "H 形", "倒三角"];
const SEASONS: ColorSeason[] = ["暖春型", "冷夏型", "暖秋型", "冷冬型"];
const STYLES: StyleTag[] = [
  "法式优雅",
  "极简通勤",
  "韩系学院",
  "美式复古",
  "日系甜美",
  "街头潮流",
  "中性帅气",
];

interface GenBatch {
  topic: string;
  prompt: string;
  expectedCount: number;
}

/**
 * 生成所有 batch（覆盖 200+ 条规则）
 */
export function planAllBatches(): GenBatch[] {
  const batches: GenBatch[] = [];

  // 1) 体型规则：每种体型 × 8-10 条 → 5 × 10 = 50 条
  for (const shape of BODY_SHAPES) {
    batches.push({
      topic: `body:${shape}`,
      expectedCount: 10,
      prompt: bodyPrompt(shape),
    });
  }

  // 2) 配色规则：每种季型 × 6-8 条 → 4 × 7 = 28 条
  for (const season of SEASONS) {
    batches.push({
      topic: `color:${season}`,
      expectedCount: 7,
      prompt: colorPrompt(season),
    });
  }

  // 3) 风格规则：每种风格 × 6-8 条 → 7 × 7 = 49 条
  for (const style of STYLES) {
    batches.push({
      topic: `style:${style}`,
      expectedCount: 7,
      prompt: stylePrompt(style),
    });
  }

  // 4) 场景规则：5 个场景 × 6 条 = 30 条
  const scenes = ["通勤", "约会", "休闲", "度假", "正式场合"];
  for (const scene of scenes) {
    batches.push({
      topic: `scene:${scene}`,
      expectedCount: 6,
      prompt: scenePrompt(scene),
    });
  }

  // 5) 反向规则：每种体型一组禁忌 → 5 × 5 = 25 条
  for (const shape of BODY_SHAPES) {
    batches.push({
      topic: `anti:${shape}`,
      expectedCount: 5,
      prompt: antiPrompt(shape),
    });
  }

  // 6) 单品组合 / 比例规则：通用 20 条
  batches.push({
    topic: "combo:general",
    expectedCount: 20,
    prompt: comboPrompt(),
  });

  return batches;
}

/* ============== Prompt 构造器 ============== */

const FORMAT_NOTE = `
请输出严格的 JSON 数组，结构如下：
[
  {
    "rule": "一句话核心结论（30字内）",
    "reasoning": "解释为什么这条规则成立（30-80 字）",
    "itemSuggestions": ["具体单品1", "具体单品2", "具体单品3"],
    "antiPatterns": ["应避免的搭配（可选）"],
    "tags": ["标签1", "标签2"],
    "weight": 7
  }
]
要求：
- weight 1-10，越通用、越重要的越高
- itemSuggestions 必须具体（如"V 领针织衫" 而非 "上衣"）
- 不要任何 markdown 围栏，直接输出 JSON 数组
`;

function bodyPrompt(shape: BodyShape): string {
  return `你是一位资深时装造型师与体型分析师。请基于穿搭原理与色彩学知识，
为「${shape}」体型给出 10 条 **可独立执行** 的穿搭规则。

每条规则应当：
1. 针对该体型的视觉特征（如肩宽/腰臀差/上下身比例）
2. 涵盖不同范畴：上衣选择、下装选择、外套、连衣裙、配饰、剪裁
3. 不要重复，每条都要有独特视角

${FORMAT_NOTE}`;
}

function colorPrompt(season: ColorSeason): string {
  return `你是色彩季型理论专家。为「${season}」皮肤色彩季型的人，给出 7 条配色与单品颜色建议规则。

要求：
1. 涉及主色、辅色、点缀色的搭配建议
2. 包含禁忌色与替代方案
3. 提供具体单品例子（如"驼色羊毛大衣"而非"暖色外套"）

${FORMAT_NOTE}`;
}

function stylePrompt(style: StyleTag): string {
  return `你是「${style}」风格的资深穿搭顾问。请给出这种风格的 7 条核心穿搭法则。

要求：
1. 体现这种风格的精髓（剪裁、廓形、配色、材质）
2. 包含标志性单品与点睛配饰
3. 说明这种风格的"避雷区"

${FORMAT_NOTE}`;
}

function scenePrompt(scene: string): string {
  return `你是穿搭场景顾问。请为「${scene}」场景给出 6 条穿搭原则。

要求：
1. 兼顾场合的得体度与个人表达
2. 提供"安全牌"组合与"加分项"组合
3. 注意细节（鞋袜、配饰、妆容关联）

${FORMAT_NOTE}`;
}

function antiPrompt(shape: BodyShape): string {
  return `请列出 5 条「${shape}」体型 **必须避免** 的穿搭误区。每条要：
1. 明确指出"什么不该穿"
2. 解释会暴露什么问题
3. 给出可替代的安全方案（itemSuggestions 字段填可替代单品）

${FORMAT_NOTE}`;
}

function comboPrompt(): string {
  return `请给出 20 条 **通用** 的穿搭比例与组合法则，例如：
- 上短下长 vs 上长下短的视觉效果
- 三色法则（一身不超过 3 个主色）
- 高腰穿搭如何拉长身材
- 廓形对冲（oversize 上衣 + 紧身下装）
- 季节性叠搭顺序

${FORMAT_NOTE}`;
}

/* ============== 调用 LLM 解析为 OutfitRule[] ============== */

interface RawRule {
  rule: string;
  reasoning: string;
  itemSuggestions?: string[];
  antiPatterns?: string[];
  tags?: string[];
  weight?: number;
}

/**
 * 执行单个 batch，返回结构化规则
 */
export async function generateBatch(batch: GenBatch): Promise<OutfitRule[]> {
  const { textModel } = getModels();
  log.info(`[gen] ▶ ${batch.topic}`);

  const raw = await callChat({
    model: textModel,
    messages: [
      {
        role: "system",
        content: "你是一位严谨的时装造型专家，输出严格遵循 JSON 格式，不输出多余内容。",
      },
      { role: "user", content: batch.prompt },
    ],
    temperature: 0.7,
    timeoutMs: 180_000,
    responseFormat: "json_object",
  });

  const parsed = extractJSON<RawRule[] | { rules: RawRule[] }>(raw);
  const rawRules = Array.isArray(parsed) ? parsed : parsed.rules ?? [];

  const out: OutfitRule[] = rawRules.map((r, idx) => normalizeRule(batch.topic, idx, r));
  log.info(`[gen] ✓ ${batch.topic} → ${out.length} rules`);
  return out;
}

/**
 * 把 LLM 的 raw 规则转换为标准 OutfitRule
 */
function normalizeRule(topic: string, idx: number, raw: RawRule): OutfitRule {
  const [type, key] = topic.split(":");
  const id = `${topic.replace(":", "-")}-${String(idx + 1).padStart(2, "0")}`;

  const category: RuleCategory = (() => {
    if (type === "body") return "body";
    if (type === "color") return "color";
    if (type === "style") return "body"; // 风格规则也按 body 类逻辑使用
    if (type === "scene") return "scene";
    if (type === "anti") return "anti-pattern";
    if (type === "combo") return "combo";
    return "body";
  })();

  const conditions: OutfitRule["conditions"] = {};
  if (type === "body" || type === "anti") {
    conditions.bodyType = [key as BodyShape];
  } else if (type === "color") {
    conditions.season = [key as ColorSeason];
  } else if (type === "style") {
    conditions.style = [key as StyleTag];
  } else if (type === "scene") {
    const sceneMap: Record<string, "commute" | "date" | "casual" | "vacation" | "formal"> = {
      "通勤": "commute",
      "约会": "date",
      "休闲": "casual",
      "度假": "vacation",
      "正式场合": "formal",
    };
    if (sceneMap[key]) conditions.scene = [sceneMap[key]];
  }

  const searchableText = [
    raw.rule,
    raw.reasoning,
    ...(raw.itemSuggestions ?? []),
    ...(raw.antiPatterns ?? []),
    ...(raw.tags ?? []),
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    id,
    category,
    conditions,
    rule: raw.rule,
    reasoning: raw.reasoning,
    itemSuggestions: raw.itemSuggestions ?? [],
    antiPatterns: raw.antiPatterns,
    source: "rule-engine",
    sourceDetail: `LLM-generated · ${topic}`,
    weight: clamp(raw.weight ?? 6, 1, 10),
    tags: raw.tags ?? [key],
    searchableText,
    createdAt: new Date().toISOString(),
  };
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * 主入口：跑完所有 batch，返回完整规则集
 */
export async function generateAllRules(): Promise<OutfitRule[]> {
  const batches = planAllBatches();
  log.info(`[gen] planned ${batches.length} batches`);

  const all: OutfitRule[] = [];
  for (let i = 0; i < batches.length; i++) {
    const b = batches[i];
    log.info(`[gen] [${i + 1}/${batches.length}] ${b.topic}`);
    try {
      const rules = await generateBatch(b);
      all.push(...rules);
    } catch (e) {
      log.error(`[gen] batch ${b.topic} failed: ${(e as Error).message}`);
    }
  }
  log.info(`[gen] ✓ total ${all.length} rules generated`);
  return all;
}
