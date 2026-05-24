import { extractJSON, type ModelGateway } from "../modelGateway";
import { log } from "../logger";
import { buildOutfitPrompt } from "./prompts";
import type { BodyReport, Outfit, Scene, StylePreference, UserProfile } from "../types";
import type { OutfitRule } from "../knowledge/types";

interface RawOutfit {
  style?: string;
  title?: string;
  emoji?: string;
  items?: { category: string; description: string; color?: string; material?: string }[];
  reasoning?: string;
  colorPalette?: string[];
}

const VALID_CATEGORIES = new Set([
  "top",
  "bottom",
  "shoes",
  "bag",
  "accessory",
  "outerwear",
  "dress",
]);

function normalizeOutfit(raw: RawOutfit, idx: number, seed: number): Outfit {
  return {
    id: `outfit-${seed}-${idx}`,
    style: raw.style ?? "推荐风格",
    title: raw.title ?? "搭配方案",
    emoji: raw.emoji ?? "✨",
    items: (raw.items ?? [])
      .filter((it) => VALID_CATEGORIES.has(it.category))
      .map((it) => ({
        category: it.category as Outfit["items"][number]["category"],
        description: it.description,
        color: it.color,
        material: it.material,
      })),
    reasoning: raw.reasoning ?? "",
    colorPalette: (raw.colorPalette ?? []).slice(0, 5),
  };
}

/**
 * 文本生成子步骤：基于 BodyReport / Scene / Styles / Knowledge 让 LLM 生成 3 套 Outfit。
 *
 * 不变量：
 *  - 必须返回 ≤3 个 Outfit
 *  - 至少 1 个；零结果时抛错（业务侧不应处理空数组）
 *  - 单品 category 取值受限于 VALID_CATEGORIES，违规字段在 normalize 阶段被过滤
 */
export async function generateOutfits(args: {
  gateway: ModelGateway;
  report: BodyReport;
  profile: UserProfile;
  scene: Scene;
  styles: StylePreference[];
  knowledge: OutfitRule[];
  seed: number;
}): Promise<Outfit[]> {
  const { gateway, report, profile, scene, styles, knowledge, seed } = args;

  const prompt = buildOutfitPrompt({
    reportJSON: JSON.stringify(report, null, 2),
    profile,
    scene,
    styles,
    knowledge,
  });

  const raw = await gateway.text({
    prompt,
    systemPrompt:
      "你是一位资深造型师，输出严格遵循 JSON 格式，不输出多余内容。直接输出 JSON，无需思考过程。",
    jsonMode: true,
    temperature: 0.85,
    timeoutMs: 180_000,
  });

  let rawOutfits: RawOutfit[];
  try {
    const parsed = extractJSON<RawOutfit[] | { outfits: RawOutfit[] }>(raw);
    rawOutfits = Array.isArray(parsed) ? parsed : parsed.outfits ?? [];
  } catch (e) {
    log.error(`[stylist] outfit JSON parse failed: ${(e as Error).message}`);
    throw new Error(`搭配生成解析失败：${(e as Error).message}\n原始输出：${raw.slice(0, 500)}`);
  }

  if (!rawOutfits.length) {
    throw new Error("模型未生成任何搭配");
  }

  return rawOutfits.slice(0, 3).map((r, idx) => normalizeOutfit(r, idx, seed));
}
