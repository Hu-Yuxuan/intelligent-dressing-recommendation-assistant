/**
 * imageGen —— 图像生成的两个独立端口
 *
 * 这里有两类**根本不同**的能力，强行合并成一个接口会出现"撒谎的接口"：
 *
 *  1. ImageEditAdapter（prompt-driven edit）
 *     - 输入：人物照 + 文字描述
 *     - 例：mock（占位）/ 即梦 image2image / Gemini 2.5 Flash Image
 *
 *  2. VirtualTryOnAdapter（photo-based try-on）
 *     - 输入：人物照 + 服装图
 *     - 例：可灵 kolors-virtual-try-on
 *
 * 两个 adapter 类型互不兼容；调用方在编译期就要决定走哪条路径。
 *
 * 输出统一为 ImageOutput（业务侧不在意厂商差异）。
 */

export interface ImageOutput {
  /** 生成图像的二进制（业务层负责落盘） */
  imageBuffer: Buffer;
  /** image/jpeg | image/png | image/webp */
  mimeType: string;
  /** 端到端耗时（ms） */
  costMs: number;
  /** 实际使用的模型 ID（日志追踪） */
  modelId?: string;
}

/* ==== 端口 1：Prompt-driven Edit ==== */

export interface ImageEditInput {
  /** 用户全身照（dataURL） */
  personImageDataUrl: string;
  /** 编辑指令 */
  prompt: string;
}

export interface ImageEditAdapter {
  readonly name: string;
  edit(input: ImageEditInput): Promise<ImageOutput>;
}

/* ==== 端口 2：Photo-based Virtual Try-On ==== */

export interface VirtualTryOnInput {
  /** 用户全身照（dataURL 或 https URL） */
  personImageDataUrl: string;
  /** 服装图（dataURL 或 https URL） */
  clothImageDataUrl: string;
}

export interface VirtualTryOnAdapter {
  readonly name: string;
  tryOn(input: VirtualTryOnInput): Promise<ImageOutput>;
}
