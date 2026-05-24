# DressUp · AI 穿搭推荐 Demo

> 基于 Next.js 全栈 + 智谱 GLM 多模态模型 实现的 MVP 验证 Demo
> 详细产品方案见 [`docs/MVP_PRD.md`](./docs/MVP_PRD.md)

## ✨ 已实现功能

- 落地页（产品介绍 + 三步流程引导）
- 三步表单流：基础信息 → 全身照上传（自动压缩） → 场景与风格
- AI 分析 Loading 动效页
- 结果页：
  - 顶部模型来源标识（真实模型 / Mock）
  - 个人形象报告（体型 / 比例 / 肤色 / 脸型 / 优势 / 改进点）
  - 3 套不同风格搭配（带 emoji / 单品清单 / 配色卡 / 推荐理由）
  - 单套评分 + 整体满意度评分
  - 一键"换一批"重新生成
- **真实多模态模型接入**：智谱 GLM-5V-Turbo（视觉）+ GLM-4-Plus（文本）
- 自动兜底：未配置 Key 时走 Mock 数据
- Zustand 状态管理串联整个流程

## 🚀 启动

### 1. 配置环境变量

复制 `.env.local.example` 为 `.env.local`，填入你的智谱 API Key：

```bash
cp .env.local.example .env.local
# 编辑 .env.local，填入 LLM_API_KEY
```

`.env.local` 内容：
```
LLM_MODEL_ID="glm-5v-turbo"
LLM_API_KEY="your-key.xxxxx"
LLM_BASE_URL="https://open.bigmodel.cn/api/paas/v4"
LLM_TEXT_MODEL_ID="glm-4-plus"
```

> 智谱开放平台：https://bigmodel.cn/console/

### 2. 安装依赖并启动

```bash
npm install
npm run dev
```

打开 http://localhost:3000

## 🏗️ AI 推理架构

采用**两次调用**架构，成本可控且效果稳定：

```
[全身照 + 用户数据]
        ↓
   GLM-5V-Turbo（视觉模型）
        ↓
   个人形象报告 JSON
   { 体型 / 比例 / 肤色 / 脸型 / 优势 / 改进点 }
        ↓
   + 场景 + 风格偏好
        ↓
   GLM-4-Plus（文本模型，response_format=json_object）
        ↓
   3 套搭配 JSON 数组
```

**实测耗时**：30-40 秒（含两次 LLM 串行调用）
**单次成本**：约 ¥0.10-0.15

## 📁 目录结构

```
dress-up-recommand/
├── docs/
│   └── MVP_PRD.md              # 产品需求文档
├── src/
│   ├── app/
│   │   ├── page.tsx            # 落地页
│   │   ├── layout.tsx          # 全局布局
│   │   ├── globals.css         # Tailwind + 主题
│   │   ├── api/analyze/route.ts # /api/analyze（真实模型 + Mock 兜底）
│   │   └── flow/
│   │       ├── layout.tsx      # 流程页布局（含 StepBar）
│   │       ├── profile/page.tsx # Step1 基础信息
│   │       ├── photo/page.tsx   # Step2 上传 + 压缩
│   │       ├── scene/page.tsx   # Step3 场景与风格
│   │       ├── loading/page.tsx # AI 分析中
│   │       └── result/page.tsx  # 结果页
│   ├── components/StepBar.tsx
│   └── lib/
│       ├── types.ts            # 类型定义
│       ├── store.ts            # Zustand 状态
│       ├── mock.ts             # Mock 推荐逻辑（兜底）
│       ├── llm.ts              # GLM 客户端封装（含 JSON 解析）
│       ├── prompts.ts          # 视觉/文本 Prompt 模板
│       ├── analyze.ts          # 真实分析 pipeline（两步调用）
│       └── image.ts            # 浏览器端图片压缩
├── .env.local                  # 模型 Key（不提交）
├── .env.local.example
├── package.json
└── ...
```

## 🧪 测评建议

1. 首页点击「开始穿搭分析」
2. 填写基础信息（必填：性别 / 身高 / 体重 / 年龄段）
3. 上传一张**真实的全身照**（关键！图片质量直接影响识别效果）
   - ✅ 推荐：白天靠窗、纯色背景、正面全身
   - ❌ 避免：暗光、半身、复杂背景
4. 选择场景 + 0-3 个风格倾向
5. 等待约 30-60 秒（真实模型推理需要时间）
6. 在结果页：
   - 看顶部 chip 是否显示「🤖 GLM 真实模型 · Xs」
   - 检查形象报告是否准确（体型 / 肤色 / 比例）
   - 检查 3 套搭配是否真的回应了你的体型问题（看 reasoning 字段）
   - 给每套搭配打星 + 整体打分

## 🔧 调试技巧

**查看运行日志**：服务端日志会自动写入项目目录 `logs/dev.log`，包含每次模型调用的耗时、token 消耗、生成内容长度等。

```bash
# 实时查看
tail -f logs/dev.log

# 只看最近一次调用
tail -50 logs/dev.log

# 查看所有错误
grep ERROR logs/dev.log
```

日志格式示例：
```
[2026-05-24 05:50:03.453] [INFO] [analyze] ▶ start | scene=commute | styles=[minimal] | image=292KB
[2026-05-24 05:50:03.453] [INFO] [LLM] → glm-5v-turbo | text(799) + image(base64,~292KB) | temp=0.3
[2026-05-24 05:50:21.700] [INFO] [LLM] ← glm-5v-turbo | 18247ms | finish=stop | tokens=1250+380=1630
[2026-05-24 05:50:21.701] [INFO] [analyze] [1/2] ✓ body=H形 | skin=暖黄调 | face=鹅蛋脸
```

**强制走 Mock**：在 API 请求 body 加 `"forceMock": true` 即可。

**查看模型原始输出**：解析失败时会在日志中打印原始内容前 500 字符。

**切换文本模型**：修改 `.env.local` 的 `LLM_TEXT_MODEL_ID`，可改为 `glm-4-air`（更快更便宜）或 `glm-5v-turbo`（用同一个多模态）。

## 📝 已知限制

- 推理耗时较长（30-60s），生产环境需考虑流式输出
- 不支持持久化（刷新页面状态丢失）
- 不支持登录/历史记录
- 不支持电商购买跳转
- 单品仅文字描述，无配图

## 🛣️ Roadmap（依据 PRD）

- [x] 接入 GLM 真实多模态模型
- [ ] 流式输出（SSE）减少等待焦虑
- [ ] 搭建穿搭规则知识库 + RAG
- [ ] 自建单品示意图图库
- [ ] 用户账户与历史报告
- [ ] 分享卡片（小红书 / 朋友圈）
- [ ] 接入电商联盟分佣

