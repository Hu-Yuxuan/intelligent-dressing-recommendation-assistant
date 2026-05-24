# 2. LLM 端口与业务隔离 —— ModelGateway 抽象

## Context

第一版 `lib/llm.ts` 的 `callChat()` 把 OpenAI Chat Completions 协议直接暴露给业务：业务层（`analyze.ts`）必须知道 `messages: [{role, content: [{type: 'image_url'}]}]` 这种数组结构，并自己拼 `responseFormat: 'json_object'`。

这是一个**浅模块**：接口（OpenAI 协议）几乎和实现一样复杂，调用方没获得任何抽象 leverage；换厂商时业务层会被打散。

## Decision

引入端口模块 `lib/modelGateway/`，定义两个**业务语义**的方法：

```ts
interface ModelGateway {
  vision(req: VisionRequest): Promise<string>;
  text(req: TextRequest): Promise<string>;
  modelIds(): { vision: string; text: string };
}
```

智谱厂商作为 adapter `lib/modelGateway/zhipu.ts` 实现该端口；业务不再 import OpenAI 兼容协议。新增厂商（豆包、Claude 等）只需新增 adapter 文件，不改业务。

`extractJSON<T>()` 也并入此模块（`parseJson.ts`）：它是"模型脏 JSON 文本 → 类型对象"的辅助，属 gateway 关注点。

## Consequences

- 业务文件（`stylist/`）的 LLM 调用从 callChat 的协议拼装减为一次方法调用，可读性显著提升
- 单元测试可注入 fake gateway（依赖注入参数已留：`generateRecommendation(input, { gateway })`）
- 当前只有一个 adapter（智谱），是 [DEEPENING.md](.skills/engineering/improve-codebase-architecture/DEEPENING.md) 所说的"hypothetical seam" —— 未来真出现第二个 adapter 时，端口已在位，无需重构

## Considered alternatives

- 直接调智谱 SDK：smaller surface 但绑定厂商，违背 ports & adapters
- 用 LangChain 抽象：依赖太重，且其抽象更倾向于"Chain"而非"Gateway"，与本项目结构不匹配
