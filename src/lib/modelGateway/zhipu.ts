/**
 * 智谱 (BigModel.cn) 适配器。OpenAI Chat Completions 兼容协议。
 *
 * 仅在此处出现 OpenAI/智谱协议细节：messages、role、image_url content。
 * 业务调用方只看 ModelGateway 接口。
 */

import { getConfig } from "../config";
import { log } from "../logger";
import type { ModelGateway, TextRequest, VisionRequest } from "./types";

interface ChatTextContent {
  type: "text";
  text: string;
}
interface ChatImageContent {
  type: "image_url";
  image_url: { url: string };
}
type ChatContent = ChatTextContent | ChatImageContent;

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ChatContent[];
}

interface ChatCompletionResponse {
  choices: { message: { content: string }; finish_reason: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  model?: string;
  id?: string;
}

async function callChat(args: {
  model: string;
  messages: ChatMessage[];
  temperature: number;
  jsonMode: boolean;
  timeoutMs: number;
}): Promise<string> {
  const cfg = getConfig().llm;
  if (!cfg.apiKey) throw new Error("LLM_API_KEY 未配置");

  const url = `${cfg.baseUrl}/chat/completions`;
  const payload: Record<string, unknown> = {
    model: args.model,
    messages: args.messages,
    temperature: args.temperature,
    top_p: 0.9,
  };
  if (args.jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  // 输入摘要（不打印 base64）
  const last = args.messages[args.messages.length - 1];
  let inputSummary = "";
  if (typeof last?.content === "string") {
    inputSummary = `text(${last.content.length})`;
  } else if (Array.isArray(last?.content)) {
    inputSummary = last.content
      .map((c) => {
        if (c.type === "text") return `text(${c.text.length})`;
        if (c.type === "image_url") {
          const u = c.image_url.url;
          return u.startsWith("data:") ? `image(b64,~${Math.round(u.length / 1024)}KB)` : "image(url)";
        }
        return "?";
      })
      .join(" + ");
  }

  log.info(`[modelGateway] → ${args.model} | ${inputSummary} | temp=${args.temperature}`);
  const start = Date.now();

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), args.timeoutMs);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      log.error(
        `[modelGateway] ✗ ${args.model} | ${Date.now() - start}ms | HTTP ${res.status} | ${text.slice(0, 200)}`
      );
      throw new Error(`LLM ${res.status}: ${text.slice(0, 500)}`);
    }

    const json = (await res.json()) as ChatCompletionResponse;
    const cost = Date.now() - start;
    const content = json.choices?.[0]?.message?.content;
    const finish = json.choices?.[0]?.finish_reason ?? "?";
    const usage = json.usage;
    const tokens = usage
      ? `tokens=${usage.prompt_tokens ?? "?"}+${usage.completion_tokens ?? "?"}=${usage.total_tokens ?? "?"}`
      : "tokens=?";

    log.info(
      `[modelGateway] ← ${json.model ?? args.model} | ${cost}ms | finish=${finish} | ${tokens} | output=${
        content?.length ?? 0
      } chars | id=${json.id ?? "-"}`
    );

    if (!content) throw new Error("LLM 返回内容为空");
    return content;
  } finally {
    clearTimeout(t);
  }
}

export class ZhipuGateway implements ModelGateway {
  modelIds() {
    const c = getConfig().llm;
    return { vision: c.visionModel, text: c.textModel };
  }

  async vision(req: VisionRequest): Promise<string> {
    const cfg = getConfig().llm;
    const messages: ChatMessage[] = [];
    if (req.systemPrompt) messages.push({ role: "system", content: req.systemPrompt });
    messages.push({
      role: "user",
      content: [
        { type: "text", text: req.prompt },
        { type: "image_url", image_url: { url: req.imageDataUrl } },
      ],
    });
    return callChat({
      model: cfg.visionModel,
      messages,
      temperature: req.temperature ?? 0.3,
      jsonMode: req.jsonMode ?? false,
      timeoutMs: req.timeoutMs ?? 120_000,
    });
  }

  async text(req: TextRequest): Promise<string> {
    const cfg = getConfig().llm;
    const messages: ChatMessage[] = [];
    if (req.systemPrompt) messages.push({ role: "system", content: req.systemPrompt });
    messages.push({ role: "user", content: req.prompt });
    return callChat({
      model: cfg.textModel,
      messages,
      temperature: req.temperature ?? 0.7,
      jsonMode: req.jsonMode ?? false,
      timeoutMs: req.timeoutMs ?? 60_000,
    });
  }
}
