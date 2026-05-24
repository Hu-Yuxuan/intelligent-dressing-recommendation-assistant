import type { ImageEditAdapter } from "../types";

/**
 * Mock ImageEditAdapter
 *
 * 开发期占位：1.5~3s 随机延迟后，直接回传用户原图作为"编辑结果"。
 * 不引入新依赖，能完整验证前端链路（缓存、落盘、UI 状态切换）。
 */
export const mockEditAdapter: ImageEditAdapter = {
  name: "mock",
  async edit({ personImageDataUrl }) {
    const delay = 1500 + Math.floor(Math.random() * 1500);
    await new Promise((r) => setTimeout(r, delay));

    const match = personImageDataUrl.match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!match) {
      throw new Error("invalid personImageDataUrl: expected data URL with base64 payload");
    }
    return {
      imageBuffer: Buffer.from(match[2], "base64"),
      mimeType: match[1],
      costMs: delay,
      modelId: "mock",
    };
  },
};
