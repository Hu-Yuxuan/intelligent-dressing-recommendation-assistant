/**
 * 单点配置入口（深模块）
 *
 * 把所有 process.env 的读取与默认值集中在此。业务模块通过 getConfig() 一次拿到结构化配置，
 * 不再各自 process.env.XXX。
 *
 * 设计要点：
 * - 每次调用都重新读 env，与 Next.js dev hot reload 友好
 * - 不在此处校验"必填"——是否必填由调用方语义决定（例如 mock 不需要 LLM_API_KEY）
 * - 仅暴露派生的 isXxxConfigured() 帮助断言"功能可用性"
 */

export type ImageGenAdapterName = "mock" | "jimeng" | "kling";

export interface AppConfig {
  llm: {
    baseUrl: string;
    apiKey: string;
    visionModel: string;
    textModel: string;
    embeddingModel: string;
  };
  kling: {
    accessKey: string;
    secretKey: string;
    apiBase: string;
    tryOnModel: string;
  };
  imageGen: {
    provider: ImageGenAdapterName;
  };
  jimeng: {
    bin: string;
    ratio: string;
    resolution: string;
    modelVersion: string;
  };
}

export function getConfig(): AppConfig {
  return {
    llm: {
      baseUrl: process.env.LLM_BASE_URL ?? "https://open.bigmodel.cn/api/paas/v4",
      apiKey: process.env.LLM_API_KEY ?? "",
      visionModel: process.env.LLM_MODEL_ID ?? "glm-5v-turbo",
      textModel: process.env.LLM_TEXT_MODEL_ID ?? "glm-4.7",
      embeddingModel: process.env.EMBEDDING_MODEL_ID ?? "embedding-3",
    },
    kling: {
      accessKey: process.env.KLING_ACCESS_KEY ?? "",
      secretKey: process.env.KLING_SECRET_KEY ?? "",
      apiBase: process.env.KLING_API_BASE ?? "https://api-beijing.klingai.com",
      tryOnModel: process.env.KLING_MODEL ?? "kolors-virtual-try-on-v1-5",
    },
    imageGen: {
      provider: normalizeProvider(process.env.IMAGE_PROVIDER),
    },
    jimeng: {
      bin: process.env.DREAMINA_BIN ?? `${process.env.HOME ?? ""}/.local/bin/dreamina`,
      ratio: process.env.DREAMINA_RATIO ?? "3:4",
      resolution: process.env.DREAMINA_RESOLUTION ?? "2k",
      modelVersion: process.env.DREAMINA_MODEL_VERSION ?? "",
    },
  };
}

export function isLLMConfigured(): boolean {
  return !!getConfig().llm.apiKey;
}

export function isKlingConfigured(): boolean {
  const k = getConfig().kling;
  return !!(k.accessKey && k.secretKey);
}

function normalizeProvider(v: string | undefined): ImageGenAdapterName {
  const s = (v ?? "mock").toLowerCase();
  if (s === "mock" || s === "jimeng" || s === "kling") return s;
  return "mock";
}
