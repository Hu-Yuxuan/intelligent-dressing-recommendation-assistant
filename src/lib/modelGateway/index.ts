import { ZhipuGateway } from "./zhipu";
import type { ModelGateway } from "./types";

export type { ModelGateway, VisionRequest, TextRequest } from "./types";
export { extractJSON } from "./parseJson";

let _instance: ModelGateway | null = null;

/**
 * 获取默认 ModelGateway 实例（懒加载单例）。
 * 当前仅一个 adapter（Zhipu）；新增厂商时在此处分流。
 */
export function getModelGateway(): ModelGateway {
  if (!_instance) {
    _instance = new ZhipuGateway();
  }
  return _instance;
}
