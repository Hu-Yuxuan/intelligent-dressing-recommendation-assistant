import type { BodyShape, ColorSeason } from "../knowledge/types";

/**
 * 把 LLM 自由文本中的体型/季型描述归一化到知识库枚举值。
 * 模型可能输出 "H形 " / "梨型" / "暖秋" 等变体，做容错处理后再去 RAG 查询。
 */

export function normalizeBodyShape(s?: string): BodyShape | undefined {
  if (!s) return undefined;
  const cleaned = s.replace(/\s+/g, "").trim();
  if (cleaned.includes("梨")) return "梨形";
  if (cleaned.includes("苹果")) return "苹果形";
  if (cleaned.includes("沙漏")) return "沙漏形";
  if (cleaned.includes("倒三角") || cleaned.includes("倒三角形")) return "倒三角";
  if (cleaned.startsWith("H") || cleaned.includes("H形")) return "H 形";
  return undefined;
}

export function normalizeSeason(s?: string): ColorSeason | undefined {
  if (!s) return undefined;
  if (s.includes("春")) return "暖春型";
  if (s.includes("夏")) return "冷夏型";
  if (s.includes("秋")) return "暖秋型";
  if (s.includes("冬")) return "冷冬型";
  if (s.includes("通用")) return "通用型";
  return undefined;
}
