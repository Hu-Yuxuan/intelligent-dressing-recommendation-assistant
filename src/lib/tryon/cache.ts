import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Outfit } from "../types";

/**
 * TryOnCache —— 试穿图磁盘缓存（基于 sha hash key）
 *
 * Internal seam：实现细节（落盘到 public/tryon、多扩展名查找）藏在内部。
 * 主流程仅看 hashKey + get + put 三个语义操作。
 *
 * 缓存命中策略：
 *   key = sha256(person 前 8KB | outfit.items JSON | outfit.style).slice(0, 16)
 *   命中条件：public/tryon/<key>.{jpg|png|webp} 存在任一即视为命中。
 *
 * 注意：key 不使用 outfit.id（含时间戳 seed），保证跨会话同搭配可命中。
 */

const TRYON_DIR = path.join(process.cwd(), "public", "tryon");

export interface CacheHit {
  url: string; // /tryon/xxx.png
}

export interface CachePut {
  buffer: Buffer;
  mimeType: string; // image/jpeg | image/png | image/webp
}

export interface TryOnCache {
  /** 计算 (人像 + outfit) 的稳定 key */
  hashKey(personImageDataUrl: string, outfit: Outfit): string;
  /** 命中返回 url；未命中返回 null */
  get(key: string): Promise<CacheHit | null>;
  /** 写入；返回最终 URL */
  put(key: string, payload: CachePut): Promise<CacheHit>;
}

function extFromMime(mime: string): "jpg" | "png" | "webp" {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

/**
 * 默认实现：磁盘缓存。
 */
export const diskCache: TryOnCache = {
  hashKey(personImageDataUrl, outfit) {
    const h = crypto.createHash("sha256");
    h.update(personImageDataUrl.slice(0, 8192));
    h.update(JSON.stringify(outfit.items));
    h.update(outfit.style ?? "");
    return h.digest("hex").slice(0, 16);
  },

  async get(key) {
    for (const ext of ["jpg", "png", "webp"] as const) {
      const filepath = path.join(TRYON_DIR, `${key}.${ext}`);
      try {
        await fs.access(filepath);
        return { url: `/tryon/${key}.${ext}` };
      } catch {
        /* 不存在，继续 */
      }
    }
    return null;
  },

  async put(key, { buffer, mimeType }) {
    await fs.mkdir(TRYON_DIR, { recursive: true });
    const ext = extFromMime(mimeType);
    const filename = `${key}.${ext}`;
    await fs.writeFile(path.join(TRYON_DIR, filename), buffer);
    return { url: `/tryon/${filename}` };
  },
};
