# Intelligent Dressing Recommendation Assistant

AI 穿搭推荐：用户提交身体画像与场景偏好，配合一张全身自拍，系统输出 3 套量身定制搭配 + 试穿示意图。

## Language

**Profile**：
用户提交的身体与偏好画像（gender / height / weight / ageRange / skinTone / stylePreferences / budget）。
_Avoid_: User、Account、Persona

**BodyReport**：
视觉模型对 Profile 全身照的结构化解读（bodyType / proportion / skinTone / faceShape / highlights / improvements）。一份 Profile 经过视觉分析产出唯一一份 BodyReport。
_Avoid_: AnalysisResult、UserAnalysis

**Outfit**：
一套搭配方案，包含 items / colorPalette / reasoning / style / title / emoji。
_Avoid_: Look、Recommendation、Suit、Combination

**OutfitItem**：
Outfit 中的一件单品。category 取值：top / bottom / outerwear / dress / shoes / bag / accessory。
_Avoid_: Garment、Piece、Product

**Scene**：
穿搭使用场景，影响 Outfit 风格走向。取值：commute / date / casual / vacation / formal。
_Avoid_: Occasion、Use Case

**StylePreference**：
用户的风格倾向标签。取值：french / minimal / street / japanese / vintage / korean / neutral / any。
_Avoid_: StyleTag、Aesthetic

**OutfitRule**：
知识库中的结构化穿搭法则，由 LLM 蒸馏得到。category 取值：body / color / scene / combo / anti-pattern / proportion / material。
_Avoid_: Tip、Advice、Heuristic

**TryOnImage**：
基于 Profile.photo 与一个 Outfit 合成的虚拟试穿图。
_Avoid_: Synthesis、Preview

**ModelGateway**：
对 LLM 厂商（智谱等）的统一访问端口。把"业务请求 → 模型调用 → 文本结果"封装为 vision/text 两个语义入口，对业务隐藏 OpenAI 兼容协议细节。
_Avoid_: LLMClient、AIWrapper、ChatService

**ImageEditAdapter**：
"用 prompt 对人物照做整体编辑"的能力适配器（mock / 即梦 等）。仅接收 personImage + prompt。
_Avoid_: ImageGenerator、Editor

**VirtualTryOnAdapter**：
"用人物照 + 服装图合成试穿图"的能力适配器（可灵 kolors-virtual-try-on）。必须接收 personImage + clothImage。
_Avoid_: TryOnService

**Stylist**：
搭配生成的核心深模块。把 (Profile + Scene + Styles + photo) 转成 (BodyReport + 3 个 Outfit + RAG 引用规则)。
_Avoid_: Recommender、AnalyzePipeline

## Relationships

- 一份 **Profile** 携带一张全身照，由 **ModelGateway.vision** 生成一份 **BodyReport**
- (**BodyReport** + **Scene** + **StylePreference**[]) 触发 **OutfitRule** 的 RAG 召回（Top-K）
- (**BodyReport** + **OutfitRule**[] + **Profile** + **Scene**) 由 **ModelGateway.text** 生成 3 个 **Outfit**
- (**Profile**.photo + **Outfit**) 由 **ImageEditAdapter** 或 **VirtualTryOnAdapter** 生成 **TryOnImage**
- **Stylist** 是上述 vision/RAG/text 三步流水线的深模块边界
- **OutfitRule** 由独立的知识库子系统（lib/knowledge/）管理，与 Stylist 通过 `retrieveRules(query)` 解耦

## Example dialogue

> **PM：** "新增一个'婚礼宾客'**Scene**？"
> **工程师：** "新增枚举值即可。**Stylist** 通过 `buildOutfitPrompt` 把 **Scene** 透传给 **ModelGateway**.text，**OutfitRule** 知识库可能需要补一批 scene=wedding 的规则。"
> **PM：** "如果用户没传**Profile**.photo？"
> **工程师：** "**Stylist** 走 mock 分支，直接返回 `buildMockRecommendation`，不调 **ModelGateway**.vision。"

## Flagged ambiguities

- "AnalyzeResult" 在代码里既指"整个流水线产物"（含 BodyReport + Outfit[] + knowledge）又被前端当作"结果对象"。**保留为最终回包结构的名称**，不要把它和 BodyReport 混用。
- "Provider" 之前在代码里同时指 LLM 厂商和图像生成厂商，已统一为 **Adapter**（按 ports & adapters 模式）。LLM 那一层称 **ModelGateway**，图像那一层分 **ImageEditAdapter** / **VirtualTryOnAdapter**。
- "Mock" 既是图像生成的占位实现（imageGen/editAdapter/mock），又是无 LLM 时的搭配兜底（stylist/mockResult）。它们是两个独立模块，只是恰好都叫 mock —— 通过文件路径区分。
