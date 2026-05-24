import type { Outfit } from "../types";

const CATEGORY_LABEL: Record<string, string> = {
  outerwear: "外套",
  top: "上衣",
  dress: "连衣裙",
  bottom: "下装",
  shoes: "鞋履",
  bag: "包袋",
  accessory: "配饰",
};

const CATEGORY_ORDER = ["outerwear", "top", "dress", "bottom", "shoes", "bag", "accessory"];

/**
 * 把 Outfit 转成给图像编辑模型的中文 prompt。
 *
 * 设计要点：
 *  - 强保真锚点：明确要求保留人物身份/姿态/面部/肤色
 *  - 服装精确描述：颜色 + 款式 + 材质，按穿戴层次排序（外→内→下→鞋）
 *  - 风格 + 配色基调统一
 *  - 编辑级时尚摄影画面感
 */
export function buildTryOnPrompt(outfit: Outfit): string {
  const sortedItems = [...outfit.items].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
  );

  const itemsDesc = sortedItems
    .map((i) => {
      const label = CATEGORY_LABEL[i.category] ?? i.category;
      const color = i.color ?? "";
      const material = i.material ? `（${i.material}）` : "";
      return `${label}：${color}${i.description}${material}`;
    })
    .join("；");

  const palette = outfit.colorPalette?.length ? outfit.colorPalette.join(" / ") : "";

  return [
    `保持照片中人物的身份、面部、姿态、肤色完全不变，仅替换服装。`,
    `穿着搭配 —— ${itemsDesc}。`,
    palette ? `整体配色基调：${palette}。` : "",
    `风格定位：${outfit.style}。`,
    `画面：编辑级时尚摄影，自然柔和光线，干净背景，全身正面照，构图居中。`,
  ]
    .filter(Boolean)
    .join(" ");
}
