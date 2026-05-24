# imageGen

图像生成的两个独立端口。**不要把它们合并成一个接口** —— 见 `docs/adr/0001-*.md`。

## 何时改这里

- 加新 ImageEditAdapter（如 Gemini / SeedEdit）→ 在 `editAdapter/` 加文件，改 `index.ts` 工厂
- 加新 VirtualTryOnAdapter → 在 `tryOnAdapter/` 加文件，改 `index.ts` 工厂
- 改适配器内部协议、轮询、JWT → 在对应 adapter 文件内

## 何时不改这里

- 改业务对图像生成的"使用方式"（缓存、prompt 生成）→ 去 `lib/tryon/`
- 改 env 变量名 → 去 `lib/config.ts`

## 关键概念

- **ImageEditAdapter** = 拿一张人像 + 一段文字 → 出一张编辑后的图
- **VirtualTryOnAdapter** = 拿一张人像 + 一张服装图 → 出一张试穿图

两类能力的输入根本不同，强行用同一接口会出现 "撒谎的接口"。
