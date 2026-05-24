import { mockProvider } from "./mock";
import { klingProvider } from "./kling";
// 注意：jimeng (dreamina CLI) 需要即梦 maestro VIP 级别的账号才能调用，standard VIP 不可用
// 代码保留以备后续场景，暂不接入路由表
import { jimengProvider } from "./jimeng";
import type { ImageGenProvider } from "./types";

export type { ImageGenProvider, ImageGenInput, ImageGenOutput } from "./types";
export { klingProvider } from "./kling";
export { jimengProvider } from "./jimeng";
export { mockProvider } from "./mock";

/**
 * 根据 IMAGE_PROVIDER 环境变量返回对应 provider 实例。
 * 未配置或未知值时回退到 mock，保证开发期总能跑通。
 *
 * 可选值：
 *   - mock     Mock provider（开发期默认，原图回传）
 *   - kling    可灵 kolors-virtual-try-on（需服装图，效果最佳）
 *   - jimeng   即梦 dreamina CLI（需 maestro VIP，普通用户不可用）
 */
export function getImageGenProvider(): ImageGenProvider {
  const name = (process.env.IMAGE_PROVIDER ?? "mock").toLowerCase();
  switch (name) {
    case "mock":
      return mockProvider;
    case "kling":
      return klingProvider;
    case "jimeng":
      return jimengProvider;
    default:
      return mockProvider;
  }
}

/**
 * 按名字直接获取 provider（用于 API 路由层让前端按需指定）
 */
export function getImageGenProviderByName(name: string): ImageGenProvider {
  switch (name.toLowerCase()) {
    case "mock":
      return mockProvider;
    case "kling":
      return klingProvider;
    case "jimeng":
      return jimengProvider;
    default:
      throw new Error(`unknown image gen provider: ${name}`);
  }
}
