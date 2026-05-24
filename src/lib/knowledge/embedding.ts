import { log } from "../logger";

/**
 * 智谱 embedding-3 封装
 * - dim: 2048
 * - 支持 batch（一次最多 64 条文本）
 */

const getEnv = () => ({
  baseUrl: process.env.LLM_BASE_URL ?? "https://open.bigmodel.cn/api/paas/v4",
  apiKey: process.env.LLM_API_KEY ?? "",
  model: process.env.EMBEDDING_MODEL ?? "embedding-3",
});

export const EMBEDDING_DIM = 2048;

interface EmbeddingResponse {
  data: { embedding: number[]; index: number }[];
  model: string;
  usage?: { prompt_tokens?: number; total_tokens?: number };
}

/**
 * 嵌入一段文本，返回向量
 */
export async function embed(text: string): Promise<number[]> {
  const [vec] = await embedBatch([text]);
  return vec;
}

/**
 * 批量嵌入
 */
export async function embedBatch(texts: string[]): Promise<number[][]> {
  const env = getEnv();
  if (!env.apiKey) throw new Error("LLM_API_KEY 未配置");
  if (!texts.length) return [];

  const url = `${env.baseUrl}/embeddings`;
  const start = Date.now();

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: env.model,
      input: texts,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    log.error(`[embed] ${env.model} failed | HTTP ${res.status} | ${err.slice(0, 200)}`);
    throw new Error(`Embedding failed: ${err.slice(0, 300)}`);
  }

  const json = (await res.json()) as EmbeddingResponse;
  const cost = Date.now() - start;
  const tokens = json.usage?.total_tokens ?? "?";

  log.info(`[embed] ${env.model} | ${texts.length} texts | ${cost}ms | tokens=${tokens}`);

  return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

/**
 * 余弦相似度 (两个等长向量)
 */
export function cosineSim(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
