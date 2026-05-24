import type { ImageGenProvider } from "./types";

/**
 * Mock provider：开发期占位实现，无新依赖。
 *
 * 行为：1.5~3s 随机延迟模拟生成耗时，然后把用户原图直接回传作为"试穿图"。
 * 这样能完整验证前后端链路（缓存、落盘、UI 状态切换），
 * 后续切换到真实 provider 仅需修改 IMAGE_PROVIDER 环境变量。
 */
export const mockProvider: ImageGenProvider = {
  name: "mock",
  async edit({ personImageDataUrl }) {
    const delay = 1500 + Math.floor(Math.random() * 1500);
    await new Promise((r) => setTimeout(r, delay));

    const match = personImageDataUrl.match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!match) {
      throw new Error("invalid personImageDataUrl: expected data URL with base64 payload");
    }
    const mimeType = match[1];
    const buffer = Buffer.from(match[2], "base64");

    return {
      imageBuffer: buffer,
      mimeType,
      costMs: delay,
      modelId: "mock",
    };
  },
};
