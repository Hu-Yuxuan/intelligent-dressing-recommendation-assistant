/**
 * tryon —— 试穿编排深模块
 *
 * 外部接口（业务唯一入口）：generateTryOn
 *
 * 主流程：
 *   1. 计算缓存 key
 *   2. 缓存命中？→ 返回
 *   3. 拼 prompt → 调 ImageEditAdapter
 *   4. 写缓存
 *   5. 返回 URL
 *
 * 业务侧（API 路由）只看到这一个函数。缓存策略、prompt 构造、adapter 选择等
 * 全部藏在 module 内部，可独立替换。
 */

import { getImageEditAdapter, type ImageEditAdapter } from "../imageGen";
import { log } from "../logger";
import type { Outfit } from "../types";
import { buildTryOnPrompt } from "./prompt";
import { diskCache, type TryOnCache } from "./cache";

export interface GenerateTryOnInput {
  personImageDataUrl: string;
  outfit: Outfit;
}

export interface GenerateTryOnResult {
  url: string;
  cached: boolean;
  costMs: number;
  provider: string;
}

/**
 * 可选依赖注入：测试可替换 cache / adapter。生产默认走真实实现。
 */
export interface GenerateTryOnDeps {
  cache?: TryOnCache;
  adapter?: ImageEditAdapter;
}

export async function generateTryOn(
  input: GenerateTryOnInput,
  deps: GenerateTryOnDeps = {}
): Promise<GenerateTryOnResult> {
  const cache = deps.cache ?? diskCache;
  const adapter = deps.adapter ?? getImageEditAdapter();

  const key = cache.hashKey(input.personImageDataUrl, input.outfit);

  const hit = await cache.get(key);
  if (hit) {
    log.info(`[tryon] cache hit | outfit=${input.outfit.id} | key=${key}`);
    return { url: hit.url, cached: true, costMs: 0, provider: adapter.name };
  }

  const prompt = buildTryOnPrompt(input.outfit);
  log.info(
    `[tryon] generating | outfit=${input.outfit.id} | provider=${adapter.name} | promptLen=${prompt.length}`
  );

  const start = Date.now();
  const out = await adapter.edit({
    personImageDataUrl: input.personImageDataUrl,
    prompt,
  });
  const written = await cache.put(key, { buffer: out.imageBuffer, mimeType: out.mimeType });
  const totalMs = Date.now() - start;

  log.info(
    `[tryon] ✓ done | outfit=${input.outfit.id} | provider=${adapter.name} | model=${out.modelId ?? "-"} | costMs=${out.costMs} | totalMs=${totalMs} | url=${written.url} | bytes=${out.imageBuffer.length}`
  );

  return {
    url: written.url,
    cached: false,
    costMs: totalMs,
    provider: adapter.name,
  };
}

export { buildTryOnPrompt };
