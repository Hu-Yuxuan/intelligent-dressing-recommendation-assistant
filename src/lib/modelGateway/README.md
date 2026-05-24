# modelGateway

LLM 厂商访问的统一端口（ports & adapters 模式）。

## 何时改这里

- 新增 LLM 厂商（豆包 / OpenAI / Claude）→ 新建 adapter 文件，在 `index.ts` 工厂分流
- 调整调用通用逻辑（超时、日志摘要、token 统计）→ 改 `zhipu.ts` 或抽到共享 helper

## 何时不改这里

- 改业务 prompt 内容 → 去 `lib/stylist/prompts.ts`
- 加新业务调用语义（如音频）→ 在 `types.ts` 扩 ModelGateway 接口
- 改 env 变量名 → 改 `lib/config.ts`

## 接口契约

```ts
interface ModelGateway {
  vision(req): Promise<string>;   // 图 + prompt → 文本
  text(req): Promise<string>;     // prompt → 文本
  modelIds(): { vision; text };   // 当前模型 ID
}
```

业务代码**只调这三个方法**，永远不直接看到 `messages`/`role`/`content` 这些 OpenAI 协议细节。
