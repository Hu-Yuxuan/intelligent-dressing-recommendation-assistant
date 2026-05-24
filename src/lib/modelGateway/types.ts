/**
 * ModelGateway —— LLM 端口
 *
 * 业务面对的不是"OpenAI chat completions"，而是两个语义：vision / text。
 * Adapter 把这两个语义翻译成具体厂商的协议（智谱 / 后续可扩展）。
 *
 * 这是 ports & adapters 的"端口"侧——业务依赖此接口，永不依赖 zhipu.ts 直连。
 */

export interface VisionRequest {
  /** 用户文字部分（你期望模型回答什么） */
  prompt: string;
  /** 图片 dataURL 或 https URL */
  imageDataUrl: string;
  /** system 提示词，可选 */
  systemPrompt?: string;
  /** 强制 JSON 输出 */
  jsonMode?: boolean;
  /** 采样温度（默认 0.3，视觉任务保守） */
  temperature?: number;
  /** 单次调用超时（毫秒，默认 120s） */
  timeoutMs?: number;
}

export interface TextRequest {
  prompt: string;
  systemPrompt?: string;
  jsonMode?: boolean;
  /** 采样温度（默认 0.7） */
  temperature?: number;
  /** 单次调用超时（毫秒，默认 60s） */
  timeoutMs?: number;
}

export interface ModelGateway {
  /** 视觉模型：图 + prompt → 文本（业务通常期望返回 JSON 字符串） */
  vision(req: VisionRequest): Promise<string>;
  /** 文本模型：prompt → 文本 */
  text(req: TextRequest): Promise<string>;
  /** 当前在用的视觉/文本模型 ID（用于日志追踪） */
  modelIds(): { vision: string; text: string };
}
