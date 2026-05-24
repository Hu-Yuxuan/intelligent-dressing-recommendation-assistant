# 1. 图像生成端口拆为两个独立接口（不复用 ImageEditAdapter / VirtualTryOnAdapter）

## Context

虚拟试衣功能里需要接入多个厂商：mock / 即梦（基于 prompt 编辑人像图）、可灵（基于人像 + 服装图试穿）。

第一版用了**一个统一接口** `ImageGenProvider.edit({ personImageDataUrl, prompt })`。可灵实现因为还需要 `cloth_image`，被迫在 input 上用类型断言偷偷读 `clothImageDataUrl`。这是一个**撒谎的接口**：调用者读类型签名以为传 prompt 就够，运行时才报错。

## Decision

把图像生成层拆成两个独立端口（位于 `lib/imageGen/types.ts`）：

- **ImageEditAdapter** —— `edit({ personImageDataUrl, prompt }) → ImageOutput`
  - 适配器：mock、jimeng（dreamina CLI）
- **VirtualTryOnAdapter** —— `tryOn({ personImageDataUrl, clothImageDataUrl }) → ImageOutput`
  - 适配器：kling（kolors-virtual-try-on）

业务侧通过两个独立工厂函数 `getImageEditAdapter()` / `getVirtualTryOnAdapter()` 获取实例，调用前**就在编译期决定**走哪条路径。

## Consequences

- 接口诚实：每个 adapter 的输入合约与协议匹配，不再有运行时类型断言
- 工厂明确：`IMAGE_PROVIDER=kling` 时 `getImageEditAdapter()` 仍回退 mock —— 因为 kling 不属于 edit 路径
- 代价：日后若有厂商同时支持两种能力，需提供两个 adapter 实例（可能复用内部 helper）

## Considered alternatives

- 保持单一接口 + Optional 字段 + 文档约束：被否决，因为类型系统无法表达"某 adapter 必须有此字段"
- 在 input 上加 discriminated union：可行但调用方仍需 if/else 分流，复杂度未减
