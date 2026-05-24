# tryon

试穿编排深模块。把 (人像 + Outfit) 转成 (磁盘 URL)，对调用方屏蔽缓存与 adapter 选择。

## 何时改这里

- 改 prompt 构造规则 → `prompt.ts`
- 改缓存策略（TTL / 内存缓存 / S3）→ `cache.ts`，可在不改 `index.ts` 主流程的前提下替换实现
- 改主流程顺序、加重试 → `index.ts`

## 何时不改这里

- 加新图像编辑 provider → 去 `lib/imageGen/editAdapter/`
- 改前端如何展示试穿图 → 去 `src/app/flow/result/`

## 接口

```ts
generateTryOn({ personImageDataUrl, outfit })
  → { url, cached, costMs, provider }
```

测试可注入 deps：
```ts
generateTryOn(input, { cache: inMemoryCache, adapter: fakeAdapter });
```
