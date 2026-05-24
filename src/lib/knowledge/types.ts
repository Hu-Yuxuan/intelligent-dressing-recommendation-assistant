/**
 * 穿搭规则知识库 - 类型定义
 *
 * 用于结构化存储"博主穿搭经验 / 穿搭学说"，作为 RAG 检索的最小单元。
 * 每条规则可以独立解释一个穿搭原理，并可作为生成搭配的"思维粒度"。
 */

/** 场景（与 src/lib/types.ts 中的 Scene 保持一致） */
export type Scene = "commute" | "date" | "casual" | "vacation" | "formal";

/** 体型分类 */
export type BodyShape = "梨形" | "苹果形" | "沙漏形" | "H 形" | "倒三角";

/** 色彩季型 */
export type ColorSeason = "暖春型" | "冷夏型" | "暖秋型" | "冷冬型" | "通用型";

/** 风格 token */
export type StyleTag =
  | "法式优雅"
  | "极简通勤"
  | "街头潮流"
  | "日系甜美"
  | "美式复古"
  | "韩系学院"
  | "中性帅气"
  | "新中式"
  | "运动休闲";

/** 规则类别 */
export type RuleCategory =
  | "body" // 体型适配规则
  | "color" // 配色规则
  | "scene" // 场景规则
  | "combo" // 单品组合规则
  | "anti-pattern" // "什么不该穿" 反向规则
  | "proportion" // 比例规则（高低腰、长短叠搭）
  | "material"; // 材质规则

/** 单条穿搭规则 */
export interface OutfitRule {
  /** 唯一 id（短哈希或 r-001 这种） */
  id: string;

  /** 规则类别 */
  category: RuleCategory;

  /** 适用条件（用于元数据预过滤） */
  conditions: {
    bodyType?: BodyShape[];
    season?: ColorSeason[];
    scene?: Scene[];
    style?: StyleTag[];
    gender?: ("female" | "male" | "any")[];
    /** 适用身高区间（cm），不限制则不写 */
    heightRange?: [number, number];
    /** 适用年龄段，不限制则不写 */
    ageRange?: ("18-25" | "26-30" | "31-40" | "40+")[];
  };

  /** 规则核心结论（一句话，结构化、可读） */
  rule: string;

  /** 推荐理由（解释为什么这条规则成立，30-80 字） */
  reasoning: string;

  /** 推荐的具体单品/做法（用于注入 outfit prompt） */
  itemSuggestions: string[];

  /** 反向告诫（什么应该避免） */
  antiPatterns?: string[];

  /** 规则来源 */
  source: "rule-engine" | "blogger" | "book" | "expert";

  /** 来源详情（如博主名 / 书名） */
  sourceDetail?: string;

  /** 重要程度 1-10，越高 RAG 越优先召回 */
  weight: number;

  /** 关键词标签（用于增强 BM25 检索） */
  tags?: string[];

  /** 用于 RAG 检索的"自然语言摘要"，会被 embed 成向量 */
  searchableText: string;

  /** 创建时间 */
  createdAt?: string;
}

/** 检索请求 */
export interface RuleQuery {
  bodyType?: BodyShape;
  season?: ColorSeason;
  scene?: Scene;
  styles?: StyleTag[];
  gender?: "female" | "male" | "other";
  height?: number;
  /** 召回数量 */
  topK?: number;
  /** 最小 weight 阈值 */
  minWeight?: number;
}

/** 检索结果 */
export interface RuleHit {
  rule: OutfitRule;
  /** 与 query 的相似度分数 0-1 */
  score: number;
  /** 命中的元数据维度（debug 用） */
  matchedDimensions: string[];
}
