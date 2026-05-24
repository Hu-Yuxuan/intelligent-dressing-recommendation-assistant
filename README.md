# 智能穿搭推荐助手 · Intelligent Dressing Recommendation Assistant

> 一款基于多模态大模型的个人 AI 穿搭顾问 Web 应用。
> 上传一张全身照 + 填写身材数据，即可获得 3 套针对你体型与肤色的个性化搭配方案。

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

---

## 📖 目录

- [产品介绍](#-产品介绍)
- [功能特性](#-功能特性)
- [系统架构](#-系统架构)
- [快速开始](#-快速开始)
- [部署指南](#-部署指南)
- [使用流程](#-使用流程)
- [项目结构](#-项目结构)
- [开发与调试](#-开发与调试)
- [已知限制与 Roadmap](#-已知限制)
- [贡献](#-贡献)
- [License](#-license)

---

## 🎯 产品介绍

**解决的问题**：很多人面对衣柜或电商海量 SKU 时，知道单品好看但不会搭配；不了解自己体型/肤色适合什么风格；私人造型师又门槛太高。

**我们的方案**：让多模态大模型扮演"个人造型师"，基于全身照 + 身材数据，输出体型分析 + 3 套结构化搭配方案。

**目标用户**：20–35 岁、对穿搭有兴趣但不专业、希望降低搭配决策成本的人群。

**完整产品 PRD**：见 [`docs/MVP_PRD.md`](./docs/MVP_PRD.md)

---

## ✨ 功能特性

### 用户侧
- ✅ **三步极简流程**：基础信息（身高/体重/年龄）→ 上传全身照（含拍摄引导）→ 选择场景与风格
- ✅ **个人形象报告**：体型分类（梨形/苹果形/沙漏形等）、比例评估、肤色色彩季型、脸型、优势与改进点
- ✅ **3 套个性化搭配**：每套包含完整单品清单、推荐理由、配色卡、风格标签
- ✅ **多场景覆盖**：通勤 / 约会 / 休闲 / 度假 / 正式
- ✅ **7 种风格倾向**：法式优雅 / 极简通勤 / 街头潮流 / 日系甜美 / 美式复古 / 韩系学院 / 中性帅气
- ✅ **用户反馈**：单套评分 + 整体满意度评分
- ✅ **隐私优先**：图片仅在内存处理，分析完成不持久化

### 技术侧
- ✅ **真实多模态模型**：智谱 GLM-5V-Turbo（视觉）+ GLM-4-Plus（文本）
- ✅ **Mock 兜底机制**：未配置 API Key 时自动降级到规则推荐，保证流程可演示
- ✅ **结构化输出**：使用 `response_format=json_object` 强约束模型 JSON 格式
- ✅ **客户端图片压缩**：上传时自动压缩到 1024px 长边，降低 API 成本
- ✅ **详细日志**：服务端日志写入 `logs/dev.log`，记录每次调用的耗时、token、模型 ID
- ✅ **响应式 UI**：PC + H5 自适应

---

## 🏗️ 系统架构

### 整体技术栈

| 层 | 技术 |
|---|---|
| 前端框架 | Next.js 14 (App Router) + TypeScript |
| UI | Tailwind CSS + lucide-react 图标 |
| 状态管理 | Zustand |
| 后端 | Next.js Route Handler (Node.js Runtime) |
| AI 视觉模型 | 智谱 GLM-5V-Turbo |
| AI 文本模型 | 智谱 GLM-4-Plus |

### AI 推理流程：两次串行调用

```
┌──────────────────────────────────────────────────────────────┐
│  用户输入                                                     │
│  ├─ 全身照（base64, 压缩到 1024px）                          │
│  └─ 基础数据（性别/身高/体重/年龄/三围/肤色）                  │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
       ┌─────────────────────────────────────────┐
       │  Step 1: GLM-5V-Turbo（视觉理解）       │
       │  · temperature=0.3（追求稳定）          │
       │  · 输出：BodyReport JSON                │
       └────────────────┬────────────────────────┘
                        │
                        ▼
       ┌─────────────────────────────────────────┐
       │  个人形象报告                            │
       │  { 体型 / 比例 / 肤色 / 脸型 /          │
       │    优势 / 穿搭改进建议 }                │
       └────────────────┬────────────────────────┘
                        │  + 场景 + 风格偏好
                        ▼
       ┌─────────────────────────────────────────┐
       │  Step 2: GLM-4-Plus（搭配生成）         │
       │  · temperature=0.85（追求多样性）       │
       │  · response_format=json_object          │
       │  · 输出：Outfit[] JSON                  │
       └────────────────┬────────────────────────┘
                        │
                        ▼
       ┌─────────────────────────────────────────┐
       │  3 套搭配方案                            │
       │  · 风格 / 标题 / 单品清单 / 配色卡       │
       │  · 体型适配理由                          │
       └─────────────────────────────────────────┘
```

**为什么用两次调用而不是一次？**
- 单次多模态调用要求模型同时理解图片 + 生成长 JSON，输出不稳定
- 拆成两步后：视觉只负责"看图输出报告"，文本模型只负责"基于报告生成搭配"，每一步职责单一、可独立调优
- 视觉模型与文本模型可独立替换（如换成 Qwen-VL + GPT-4o-mini）

**实测性能**：
- 端到端总耗时：**20–40 秒**
- VLM 调用：约 15–25 秒
- 文本模型调用：约 5–15 秒
- 单次成本：约 **¥0.10–0.15**

---

## 🚀 快速开始

### 环境要求

| 项目 | 版本 |
|---|---|
| Node.js | ≥ 18.17（推荐 20+） |
| npm | ≥ 9 |
| 智谱 API Key | 必填，[去申请](https://bigmodel.cn/console/) |

### 5 分钟启动

```bash
# 1. 克隆仓库
git clone https://github.com/Hu-Yuxuan/intelligent-dressing-recommendation-assistant.git
cd intelligent-dressing-recommendation-assistant

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.local.example .env.local
# 编辑 .env.local，填入你的智谱 API Key（详见下方"获取 API Key"）

# 4. 启动开发服务器
npm run dev

# 5. 浏览器打开
open http://localhost:3000
```

### 获取智谱 API Key

1. 访问 [智谱开放平台 bigmodel.cn](https://bigmodel.cn/)
2. 注册并登录账号
3. 进入「控制台」→「API Keys」→「添加新的 API Key」
4. 新用户有免费额度，足够完成几十次测试
5. 把生成的 Key 填入 `.env.local`：

```bash
LLM_MODEL_ID="glm-5v-turbo"
LLM_API_KEY="你的-key.xxxxxx"
LLM_BASE_URL="https://open.bigmodel.cn/api/paas/v4"
LLM_TEXT_MODEL_ID="glm-4-plus"
```

> 💡 **不配置 API Key 也能跑**：项目会自动降级到 Mock 模式，用规则生成结果，适合纯前端 UI 演示。

---

## 🌐 部署指南

### 方式 1：本地开发（推荐用于开发调试）

```bash
npm run dev      # 启动开发服务器（含热重载）
# 访问 http://localhost:3000
```

### 方式 2：本地生产构建

```bash
npm run build    # 构建生产产物
npm run start    # 启动生产服务器
# 默认监听 3000 端口
```

### 方式 3：部署到 Vercel（推荐用于在线 Demo）

最简单的部署方式：

1. Fork 本仓库到你自己的 GitHub
2. 访问 [vercel.com](https://vercel.com) 用 GitHub 账号登录
3. 点击 **"New Project"** → 导入你 fork 的仓库
4. 在 **"Environment Variables"** 添加：
   ```
   LLM_MODEL_ID         = glm-5v-turbo
   LLM_API_KEY          = 你的智谱-key
   LLM_BASE_URL         = https://open.bigmodel.cn/api/paas/v4
   LLM_TEXT_MODEL_ID    = glm-4-plus
   ```
5. 点击 **"Deploy"**，约 2 分钟后获得公网访问链接

> ⚠️ Vercel 免费版函数超时 10 秒，本项目单次推理 20–40 秒。**部署生产时需要升级到 Vercel Pro 版**（函数超时支持 60 秒）或自行托管。

### 方式 4：Docker 部署（自托管）

项目可方便地 Docker 化，参考根目录添加 `Dockerfile`：

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
EXPOSE 3000
CMD ["npm", "start"]
```

构建并运行：

```bash
docker build -t dressing-assistant .
docker run -p 3000:3000 --env-file .env.local dressing-assistant
```

---

## 🧪 使用流程

### 用户视角（4 步出结果）

#### Step 1: 填写基础信息
- **必填**：性别、身高、体重、年龄段
- **可选**：三围、肤色（不填则由 AI 视觉判断）

#### Step 2: 上传全身照
图片质量直接影响识别准确度，**请遵循以下建议**：

| ✅ 推荐 | ❌ 避免 |
|---|---|
| 白天靠窗，光线充足 | 暗光、夜间室内灯 |
| 纯色或简单背景 | 杂乱、多人背景 |
| 正面全身，头到脚完整 | 半身、侧身、缺脚 |
| 距离镜头 1.5–2 米 | 太近导致畸变 |
| 穿基础款服装 | 厚重外套挡住身形 |

> 🔒 **隐私说明**：图片仅在本次会话的浏览器内存中处理，发送给模型后服务端不持久化，请放心使用。

#### Step 3: 选择场景与风格
- **场景**（必选 1 个）：通勤 / 约会 / 休闲 / 度假 / 正式
- **风格倾向**（可选 0–3 个）：法式 / 极简 / 街头 / 日系 / 复古 / 韩系 / 中性 / 自由

#### Step 4: 等待 20–40 秒，查看结果
结果页包含：
1. **个人形象报告**：体型、比例、肤色、脸型、优势、改进点
2. **3 套搭配方案**：每套展示完整单品（上衣/下装/鞋/包/配饰）+ 推荐理由 + 配色卡
3. **反馈入口**：单套打星 + 整体评分
4. **重新生成**：点击「换一批」用同样参数再生成

### 调用方式（API）

如果你想集成到其他应用，可直接调用 `/api/analyze`：

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H 'Content-Type: application/json' \
  -d '{
    "profile": {
      "gender": "female",
      "height": 165,
      "weight": 55,
      "ageRange": "26-30",
      "skinTone": "warm-fair"
    },
    "scene": "commute",
    "styles": ["minimal", "french"],
    "hasPhoto": true,
    "imageDataUrl": "data:image/jpeg;base64,..."
  }'
```

**响应示例**：

```json
{
  "ok": true,
  "mode": "real",
  "costMs": 32275,
  "data": {
    "report": {
      "bodyType": { "shape": "沙漏形", "description": "...", "confidence": 0.88 },
      "skinTone": { "tone": "冷白皮", "seasonPalette": "冷夏型" },
      "highlights": ["..."],
      "improvements": ["..."]
    },
    "outfits": [
      {
        "id": "outfit-xxx-0",
        "style": "极简通勤",
        "title": "现代极简风",
        "emoji": "💼",
        "items": [...],
        "reasoning": "...",
        "colorPalette": ["#FFF", "#000"]
      }
    ]
  }
}
```

---

## 📁 项目结构

```
intelligent-dressing-recommendation-assistant/
├── docs/
│   └── MVP_PRD.md              # 产品需求文档（包含市场分析、功能规划、Roadmap）
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx            # 落地页
│   │   ├── layout.tsx          # 全局布局（含 Header / Footer）
│   │   ├── globals.css         # Tailwind 全局样式与主题
│   │   ├── api/
│   │   │   └── analyze/route.ts # 核心 API：/api/analyze
│   │   └── flow/               # 三步流程
│   │       ├── layout.tsx      # 步骤进度条容器
│   │       ├── profile/page.tsx # Step 1: 基础信息表单
│   │       ├── photo/page.tsx   # Step 2: 上传 + 客户端压缩
│   │       ├── scene/page.tsx   # Step 3: 场景与风格
│   │       ├── loading/page.tsx # 分析中动效页
│   │       └── result/page.tsx  # 结果展示页
│   ├── components/
│   │   └── StepBar.tsx         # 通用三步进度条组件
│   └── lib/                    # 业务逻辑层
│       ├── types.ts            # 全局类型定义
│       ├── store.ts            # Zustand 全局状态
│       ├── mock.ts             # Mock 兜底逻辑（7 种风格模板）
│       ├── llm.ts              # GLM API 客户端封装（统一调用入口）
│       ├── prompts.ts          # 视觉/文本 Prompt 模板
│       ├── analyze.ts          # 真实分析 pipeline（两步串联）
│       ├── image.ts            # 浏览器端图片压缩工具
│       └── logger.ts           # 服务端日志（同时写文件 + stdout）
├── logs/                       # 服务端日志输出（gitignored）
│   └── dev.log
├── .env.local.example          # 环境变量模板
├── .env.local                  # 真实 Key（gitignored）
├── .gitignore
├── LICENSE                     # MIT
├── README.md                   # 本文档
├── next.config.js
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── tsconfig.json
```

---

## 🔧 开发与调试

### 查看运行日志

服务端日志会自动写入 `logs/dev.log`，包含每次模型调用的耗时、token 消耗、生成内容长度等。

```bash
# 实时查看
tail -f logs/dev.log

# 看最近 50 行
tail -50 logs/dev.log

# 只看错误
grep ERROR logs/dev.log

# 看每次调用的耗时统计
grep "✓ done" logs/dev.log
```

日志格式示例：

```
========== Server started at 2026-05-24T06:48:02.378Z ==========
[INFO] [analyze] ▶ start | scene=casual | styles=[korean] | profile=female/168cm/52kg/26-30 | image=167KB
[INFO] [analyze] [1/2] vision analysis with glm-5v-turbo...
[INFO] [LLM] → glm-5v-turbo | text(799) + image(base64,~167KB) | temp=0.3
[INFO] [LLM] ← glm-5v-turbo | 16742ms | finish=stop | tokens=1061+1650=2711 | output=560 chars
[INFO] [analyze] [1/2] ✓ body=沙漏形 | skin=冷白皮 | face=鹅蛋脸
[INFO] [analyze] [2/2] outfit generation with glm-4-plus...
[INFO] [LLM] ← glm-4-plus | 15532ms | finish=stop | tokens=905+877=1782 | output=1740 chars
[INFO] [analyze] ✓ done | total=32275ms | outfits=[韩系学院, 复古文艺, 简约都市]
```

### 调试技巧

**强制走 Mock**：在 API 请求 body 加 `"forceMock": true` 即可绕过真实模型，秒级返回，便于调试 UI。

**切换文本模型**：修改 `.env.local` 的 `LLM_TEXT_MODEL_ID`：
- `glm-4-plus`（默认，质量最好）
- `glm-4-air`（更快、更便宜）
- `glm-5v-turbo`（统一用多模态）

**查看 JSON 解析失败原因**：若模型输出格式异常，日志会打印原始内容前 500 字符。

**类型检查**：
```bash
npx tsc --noEmit
```

**生产构建测试**：
```bash
npm run build
```

### 常见问题排查

| 现象 | 可能原因 | 解决方法 |
|---|---|---|
| 结果页显示「🧪 Mock 模式」 | 没配 API Key 或没传图 | 检查 `.env.local`，确认 `LLM_API_KEY` 已填 |
| 30 秒后 500 错误 | API Key 无效 / 余额不足 | 去智谱控制台查看 |
| 视觉模型解析失败 | 图片质量太差 / Prompt 异常 | 换张清晰的全身照重试 |
| 推理总耗时 > 60s | 网络问题 / 模型负载高 | 重试，或换 `glm-4-air` 提速 |
| 浏览器 413 错误 | 图片过大 | 客户端已压缩到 1024px，正常应 < 500KB |

---

## 📝 已知限制

- ⏱ 推理耗时较长（20–40s），生产环境建议接入流式输出（SSE）
- 💾 无持久化（刷新页面状态会丢失），未做账户系统
- 🛒 不支持电商购买跳转（PRD 中标记为 Phase 2 功能）
- 🖼 单品仅文字描述，暂无配图
- 🌍 仅支持中文界面

## 🛣️ Roadmap

- [x] 接入 GLM 真实多模态模型
- [x] 服务端日志体系
- [x] 客户端图片压缩
- [ ] 流式输出（SSE）减少用户等待焦虑
- [ ] 搭建穿搭规则知识库 + RAG 检索
- [ ] 自建标准化单品示意图库
- [ ] 手机号 / 微信扫码登录 + 历史报告
- [ ] 分享卡片（小红书 / 朋友圈）
- [ ] 接入电商联盟（淘宝联盟 / 京东联盟）分佣
- [ ] 虚拟换装（OOTDiffusion / IDM-VTON）
- [ ] 国际化（英文 + 日文）

---

## 🤝 贡献

欢迎提 Issue 与 PR！开发流程建议：

```bash
# 1. Fork & clone
git clone https://github.com/<your-username>/intelligent-dressing-recommendation-assistant.git

# 2. 新建分支
git checkout -b feat/your-feature

# 3. 开发并提交
git commit -m "feat: 你的特性描述"

# 4. 推送并发起 PR
git push origin feat/your-feature
```

提交规范建议遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/v1.0.0/)：
- `feat:` 新功能
- `fix:` 修复 bug
- `docs:` 文档更新
- `refactor:` 重构
- `chore:` 构建/工具变动

---

## 📄 License

[MIT](./LICENSE) © 2026 Hu-Yuxuan

---

## 🙏 致谢

- 智谱 AI [GLM 系列模型](https://bigmodel.cn/) 提供视觉与文本能力
- [Next.js](https://nextjs.org/) / [Tailwind CSS](https://tailwindcss.com/) / [Zustand](https://github.com/pmndrs/zustand) 等开源生态
