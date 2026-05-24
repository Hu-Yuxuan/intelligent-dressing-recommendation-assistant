/**
 * imageGen —— 图像生成层入口
 *
 * 两个独立端口（不互相替代）：
 *  - getImageEditAdapter()：prompt + person → 编辑后图（mock / jimeng）
 *  - getVirtualTryOnAdapter()：person + cloth → 试穿图（kling）
 *
 * 业务侧应直接知道自己要走哪条路径，不应在运行时混用。
 */

import { getConfig } from "../config";
import { mockEditAdapter } from "./editAdapter/mock";
import { jimengEditAdapter } from "./editAdapter/jimeng";
import { klingTryOnAdapter } from "./tryOnAdapter/kling";
import type { ImageEditAdapter, VirtualTryOnAdapter } from "./types";

export type {
  ImageEditAdapter,
  ImageEditInput,
  VirtualTryOnAdapter,
  VirtualTryOnInput,
  ImageOutput,
} from "./types";

/**
 * 选择 ImageEditAdapter（由 IMAGE_PROVIDER 控制）
 *
 * 当 IMAGE_PROVIDER=kling 时，此函数仍回退到 mock —— 因为 kling 走另一条路径
 * （VirtualTryOn），不属于 ImageEditAdapter。这是有意的：edit 与 tryOn 是两个独立 seam。
 */
export function getImageEditAdapter(): ImageEditAdapter {
  const provider = getConfig().imageGen.provider;
  switch (provider) {
    case "jimeng":
      return jimengEditAdapter;
    case "mock":
    case "kling": // kling 不在此路径，回退 mock
    default:
      return mockEditAdapter;
  }
}

/**
 * VirtualTryOn 当前只有可灵一个 adapter；保留工厂以便未来扩展。
 */
export function getVirtualTryOnAdapter(): VirtualTryOnAdapter {
  return klingTryOnAdapter;
}
