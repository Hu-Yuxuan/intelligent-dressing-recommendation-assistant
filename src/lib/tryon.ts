import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getImageGenProvider } from "./imageGen";
import { log } from "./logger";
import type { Outfit } from "./types";

const TRYON_DIR = path.join(process.cwd(), "public", "tryon");

const CATEGORY_LABEL: Record<string, string> = {
  outerwear: "外套",
  top: "上衣",
  dress: "连衣裙",
  bottom: "下装",
  shoes: "鞋履",
  bag: "包袋",
  accessory: "配饰",
};

/**
 * 把 outfit 拼成中文图像编辑 prompt。
 *
 * 核心原则：
 *  1) 强保真锚点：保留人物身份、姿态、面部、肤色
 *  2) 服装精确描述：颜色 + 款式 + 材质
 *  3) 整体风格 + 配色基调统一
 *  4) 编辑级时尚摄影画面感
 */
export function buildTryOnPrompt(outfit: Outfit): string {
  const categoryOrder = ["outerwear", "top", "dress", "bottom", "shoes", "bag", "accessory"];
  const sortedItems = [...outfit.items].sort(
    (a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category)
  );

  const itemsDesc = sortedItems
    .map((i) => {
      const label = CATEGORY_LABEL[i.category] ?? i.category;
      const color = i.color ? `${i.color}` : "";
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

/**
 * 根据 (人像 + outfit 内容) 生成稳定 hash，作为缓存 key。
 * 注意不使用 outfit.id（含 timestamp seed），保证跨会话同搭配可命中缓存。
 */
function hashKey(personDataUrl: string, outfit: Outfit): string {
  const h = crypto.createHash("sha256");
  // 只 hash 人像内容指纹（前 8KB 已经足够区分），避免 hash 长 dataURL
  h.update(personDataUrl.slice(0, 8192));
  h.update(JSON.stringify(outfit.items));
  h.update(outfit.style ?? "");
  return h.digest("hex").slice(0, 16);
}

function extFromMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

export async function generateTryOn(args: {
  personImageDataUrl: string;
  outfit: Outfit;
}): Promise<{ url: string; cached: boolean; costMs: number; provider: string }> {
  const { personImageDataUrl, outfit } = args;
  await fs.mkdir(TRYON_DIR, { recursive: true });

  const key = hashKey(personImageDataUrl, outfit);
  const provider = getImageGenProvider();

  // 先尝试命中缓存（任意扩展名）
  for (const ext of ["jpg", "png", "webp"]) {
    const filepath = path.join(TRYON_DIR, `${key}.${ext}`);
    try {
      await fs.access(filepath);
      log.info(`[tryon] cache hit | outfit=${outfit.id} | key=${key}.${ext}`);
      return { url: `/tryon/${key}.${ext}`, cached: true, costMs: 0, provider: provider.name };
    } catch {
      // 不存在，继续
    }
  }

  // 调 provider 生成
  const prompt = buildTryOnPrompt(outfit);
  log.info(`[tryon] generating | outfit=${outfit.id} | provider=${provider.name} | promptLen=${prompt.length}`);

  const start = Date.now();
  const out = await provider.edit({ personImageDataUrl, prompt });
  const ext = extFromMime(out.mimeType);
  const filename = `${key}.${ext}`;
  const filepath = path.join(TRYON_DIR, filename);
  await fs.writeFile(filepath, out.imageBuffer);

  const totalMs = Date.now() - start;
  log.info(
    `[tryon] ✓ done | outfit=${outfit.id} | provider=${provider.name} | model=${out.modelId ?? "-"} | costMs=${out.costMs} | totalMs=${totalMs} | file=${filename} | bytes=${out.imageBuffer.length}`
  );

  return {
    url: `/tryon/${filename}`,
    cached: false,
    costMs: totalMs,
    provider: provider.name,
  };
}
