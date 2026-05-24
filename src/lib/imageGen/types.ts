/**
 * 图像生成 / 编辑 Provider 抽象层
 *
 * 用于虚拟试衣：输入用户全身照 + 服装描述 prompt，输出合成后的全身照。
 * MVP 阶段使用 mock provider，后续接入真实 provider（火山即梦 / 阿里万相 / Gemini 等）
 * 时仅需新增一个 provider 文件并在 index.ts 注册，无需改动业务层。
 */

export interface ImageGenInput {
  /** 用户全身照，data URL 格式（已压缩 1024px JPEG） */
  personImageDataUrl: string;
  /** 试穿描述 prompt */
  prompt: string;
}

export interface ImageGenOutput {
  /** 生成图像的二进制数据，由业务层负责落盘 */
  imageBuffer: Buffer;
  /** image/jpeg | image/png */
  mimeType: string;
  /** provider 调用耗时（毫秒） */
  costMs: number;
  /** 实际使用的模型 ID（便于日志追踪） */
  modelId?: string;
}

export interface ImageGenProvider {
  name: string;
  edit(input: ImageGenInput): Promise<ImageGenOutput>;
}
