# stylist

搭配生成的核心深模块。把 (Profile + Scene + Styles + 全身照) 转成 (BodyReport + 3 个 Outfit + 引用规则)。

## 入口

```ts
generateRecommendation(input, deps?)
buildMockRecommendation(profile, selection, seed?)
```

## 内部子步骤

```
analyzeBody (vision.ts)   → BodyReport
defaultRuleRetriever.retrieve (rag.ts)  → OutfitRule[]
generateOutfits (outfitGen.ts)          → Outfit[]
```

## 何时改这里

- 改 vision/text prompt 内容 → `prompts.ts`
- 调整 RAG 检索参数（topK / minWeight） → `rag.ts`
- 加新的归一化规则（体型/季型） → `normalize.ts`
- 改 mock 模板 → `mockResult.ts`
- 改流水线编排（如新增 step） → `index.ts`

## 何时不改这里

- 换 LLM 厂商 → `lib/modelGateway/`
- 改试穿图生成 → `lib/tryon/` 与 `lib/imageGen/`
- 改用户上传/前端表单 → `src/app/flow/**`
- 改知识库 schema 与召回算法 → `lib/knowledge/`

## 依赖注入

`generateRecommendation(input, { gateway, retriever })` 可在测试中注入：
- 假 gateway 跳过真实 LLM 调用
- 内存 retriever 跳过 LanceDB
