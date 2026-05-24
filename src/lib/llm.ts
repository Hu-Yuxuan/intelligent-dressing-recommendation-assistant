interface ChatTextContent {
  type: "text";
  text: string;
}

interface ChatImageContent {
  type: "image_url";
  image_url: { url: string };
}

import { log } from "./logger";

export type ChatContent = ChatTextContent | ChatImageContent;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ChatContent[];
}

interface ChatCompletionResponse {
  choices: { message: { content: string }; finish_reason: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  model?: string;
  id?: string;
}

interface CallOptions {
  model?: string;
  messages: ChatMessage[];
  temperature?: number;
  topP?: number;
  responseFormat?: "text" | "json_object";
  timeoutMs?: number;
}

const getEnv = () => ({
  baseUrl: process.env.LLM_BASE_URL ?? "https://open.bigmodel.cn/api/paas/v4",
  apiKey: process.env.LLM_API_KEY ?? "",
  vlModel: process.env.LLM_MODEL_ID ?? "glm-5v-turbo",
  textModel: process.env.LLM_TEXT_MODEL_ID ?? "glm-4.7",
});

export function isLLMConfigured(): boolean {
  return !!getEnv().apiKey;
}

export function getModels() {
  const e = getEnv();
  return { vlModel: e.vlModel, textModel: e.textModel };
}

export async function callChat(opts: CallOptions): Promise<string> {
  const env = getEnv();
  if (!env.apiKey) {
    throw new Error("LLM_API_KEY 未配置");
  }
  const url = `${env.baseUrl}/chat/completions`;
  const model = opts.model ?? env.textModel;

  const payload: Record<string, unknown> = {
    model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.7,
    top_p: opts.topP ?? 0.9,
  };
  if (opts.responseFormat === "json_object") {
    payload.response_format = { type: "json_object" };
  }

  // 计算输入摘要（不打印完整图片 base64）
  const lastMsg = opts.messages[opts.messages.length - 1];
  let inputSummary = "";
  if (typeof lastMsg?.content === "string") {
    inputSummary = `text(${lastMsg.content.length} chars)`;
  } else if (Array.isArray(lastMsg?.content)) {
    const parts = lastMsg.content.map((c) => {
      if (c.type === "text") return `text(${c.text.length})`;
      if (c.type === "image_url") {
        const url = c.image_url.url;
        const isBase64 = url.startsWith("data:");
        return isBase64 ? `image(base64,~${Math.round(url.length / 1024)}KB)` : `image(url)`;
      }
      return "?";
    });
    inputSummary = parts.join(" + ");
  }

  log.info(`[LLM] → ${model} | ${inputSummary} | temp=${payload.temperature}`);
  const start = Date.now();

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), opts.timeoutMs ?? 60_000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      const cost = Date.now() - start;
      log.error(`[LLM] ✗ ${model} | ${cost}ms | HTTP ${res.status} | ${text.slice(0, 200)}`);
      throw new Error(`LLM ${res.status}: ${text.slice(0, 500)}`);
    }

    const json = (await res.json()) as ChatCompletionResponse;
    const cost = Date.now() - start;
    const content = json.choices?.[0]?.message?.content;
    const finish = json.choices?.[0]?.finish_reason ?? "?";
    const usage = json.usage;
    const tokenInfo = usage
      ? `tokens=${usage.prompt_tokens ?? "?"}+${usage.completion_tokens ?? "?"}=${usage.total_tokens ?? "?"}`
      : "tokens=?";

    log.info(
      `[LLM] ← ${json.model ?? model} | ${cost}ms | finish=${finish} | ${tokenInfo} | output=${content?.length ?? 0} chars | id=${json.id ?? "-"}`
    );

    if (!content) {
      throw new Error("LLM 返回内容为空");
    }
    return content;
  } finally {
    clearTimeout(t);
  }
}

export function extractJSON<T = unknown>(raw: string): T {
  let s = raw.trim();
  // 去掉 markdown 围栏
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  }
  // 找首个 { 或 [
  const start = s.search(/[{[]/);
  if (start === -1) throw new Error(`无法解析 JSON：${raw.slice(0, 200)}`);
  const end = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (end === -1) throw new Error(`无法解析 JSON：${raw.slice(0, 200)}`);
  const fragment = s.slice(start, end + 1);
  try {
    return JSON.parse(fragment) as T;
  } catch (e) {
    throw new Error(`JSON 解析失败：${(e as Error).message}\n片段: ${fragment.slice(0, 300)}`);
  }
}
