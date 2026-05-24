/**
 * UI 标签词典：枚举值 → 中文展示文案。
 *
 * 这些常量被多处 UI 共用（scene 选择、style 多选、result 页单品分类标签），
 * 统一收在此处，避免在每个组件里重复硬编码中文。
 *
 * 后端 stylist/prompts.ts 也使用同义的中文标签（用于 LLM prompt），但与此处独立维护，
 * 因为两者关注点不同（前者是 UI 文案、后者是 LLM 输入），可独立演化。
 */

import type { Scene, StylePreference } from "./types";

export const STYLE_LABEL: Record<StylePreference, string> = {
  french: "法式优雅",
  minimal: "极简通勤",
  street: "街头潮流",
  japanese: "日系甜美",
  vintage: "美式复古",
  korean: "韩系学院",
  neutral: "中性帅气",
  any: "自由风格",
};

export const STYLE_OPTIONS: { value: StylePreference; label: string }[] = (
  Object.keys(STYLE_LABEL) as StylePreference[]
).map((v) => ({ value: v, label: STYLE_LABEL[v] }));

export const SCENE_OPTIONS: { value: Scene; label: string; sub: string }[] = [
  { value: "commute", label: "通勤", sub: "上班 / 开会" },
  { value: "date", label: "约会", sub: "见面 / 纪念日" },
  { value: "casual", label: "休闲", sub: "周末 / 逛街" },
  { value: "vacation", label: "度假", sub: "旅行 / 海边" },
  { value: "formal", label: "正式", sub: "婚礼 / 面试" },
];

export const ITEM_CATEGORY_LABEL: Record<string, string> = {
  top: "上衣",
  bottom: "下装",
  shoes: "鞋履",
  bag: "包袋",
  accessory: "配饰",
  outerwear: "外套",
  dress: "连衣裙",
};
