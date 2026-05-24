import crypto from "node:crypto";
import { log } from "../logger";
import type { ImageGenInput, ImageGenOutput, ImageGenProvider } from "./types";

/**
 * 可灵 AI Virtual Try-On Provider
 *
 * 接口文档：POST /v1/images/kolors-virtual-try-on（异步）
 *           GET  /v1/images/kolors-virtual-try-on/{task_id}
 *
 * 鉴权：JWT (HS256)
 *   header  = { alg: "HS256", typ: "JWT" }
 *   payload = { iss: AccessKey, exp: now+1800, nbf: now-5 }
 *   sign    = HMAC-SHA256(`${b64url(header)}.${b64url(payload)}`, SecretKey)
 *
 * 与通用 ImageGenInput 接口的差异：
 *   可灵 API 必须有 cloth_image（服装图），无法仅用文字 prompt。
 *   因此本 provider 的 edit() 仅在 input.clothImageDataUrl 存在时可用，
 *   否则会抛出明确错误，业务层应回退到其他 provider 或要求用户上传。
 *
 * 配置 env：
 *   KLING_ACCESS_KEY, KLING_SECRET_KEY, KLING_API_BASE, KLING_MODEL
 */

interface KlingEnv {
  accessKey: string;
  secretKey: string;
  apiBase: string;
  model: string;
}

function getEnv(): KlingEnv {
  return {
    accessKey: process.env.KLING_ACCESS_KEY ?? "",
    secretKey: process.env.KLING_SECRET_KEY ?? "",
    apiBase: process.env.KLING_API_BASE ?? "https://api-beijing.klingai.com",
    model: process.env.KLING_MODEL ?? "kolors-virtual-try-on-v1-5",
  };
}

function generateJWT(accessKey: string, secretKey: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({ iss: accessKey, exp: now + 1800, nbf: now - 5 })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secretKey)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${signature}`;
}

/**
 * 把 dataURL 转成可灵接受的 base64（不带前缀）
 */
function stripDataUrlPrefix(s: string): string {
  const m = s.match(/^data:image\/[a-z]+;base64,(.+)$/);
  return m ? m[1] : s; // 已经是裸 base64 或 URL 时原样返回
}

interface CreateTaskResponse {
  code: number;
  message: string;
  request_id: string;
  data?: {
    task_id: string;
    task_status: "submitted" | "processing" | "succeed" | "failed";
    created_at: number;
    updated_at: number;
  };
}

interface QueryTaskResponse {
  code: number;
  message: string;
  request_id: string;
  data?: {
    task_id: string;
    task_status: "submitted" | "processing" | "succeed" | "failed";
    task_status_msg?: string;
    created_at: number;
    updated_at: number;
    task_result?: {
      images?: Array<{ index: number; url: string }>;
    };
  };
}

async function createTryOnTask(args: {
  env: KlingEnv;
  jwt: string;
  humanImage: string;
  clothImage: string;
}): Promise<string> {
  const { env, jwt, humanImage, clothImage } = args;
  const url = `${env.apiBase}/v1/images/kolors-virtual-try-on`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model_name: env.model,
      human_image: humanImage,
      cloth_image: clothImage,
    }),
  });

  const json = (await res.json()) as CreateTaskResponse;
  if (json.code !== 0 || !json.data?.task_id) {
    throw new Error(`Kling create task failed: code=${json.code} msg=${json.message} req=${json.request_id}`);
  }
  return json.data.task_id;
}

async function pollTaskUntilDone(args: {
  env: KlingEnv;
  jwt: string;
  taskId: string;
  timeoutMs: number;
  intervalMs: number;
}): Promise<string> {
  const { env, jwt, taskId, timeoutMs, intervalMs } = args;
  const url = `${env.apiBase}/v1/images/kolors-virtual-try-on/${taskId}`;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const res = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${jwt}` },
    });
    const json = (await res.json()) as QueryTaskResponse;

    if (json.code !== 0 || !json.data) {
      throw new Error(`Kling query failed: code=${json.code} msg=${json.message}`);
    }

    const status = json.data.task_status;
    if (status === "succeed") {
      const url0 = json.data.task_result?.images?.[0]?.url;
      if (!url0) throw new Error("Kling task succeed but no image url returned");
      return url0;
    }
    if (status === "failed") {
      throw new Error(`Kling task failed: ${json.data.task_status_msg ?? "unknown reason"}`);
    }
    // submitted / processing → 继续轮询
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  throw new Error(`Kling task ${taskId} timeout after ${timeoutMs}ms`);
}

async function fetchImageAsBuffer(url: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download result image failed: ${res.status} ${res.statusText}`);
  const mimeType = res.headers.get("content-type") ?? "image/png";
  const arrayBuf = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuf), mimeType };
}

/**
 * Kling Provider 实例
 *
 * 注意：通用接口 ImageGenInput 只有 personImageDataUrl + prompt。
 * 可灵需要 cloth_image，本实现期待业务层在 input 上扩展挂入 clothImageDataUrl。
 * 通过类型断言读取额外字段，避免污染通用接口。
 */
export const klingProvider: ImageGenProvider = {
  name: "kling",
  async edit(input: ImageGenInput) {
    const env = getEnv();
    if (!env.accessKey || !env.secretKey) {
      throw new Error("Kling provider 缺少 KLING_ACCESS_KEY / KLING_SECRET_KEY");
    }

    // 业务层可在 input 上挂 clothImageDataUrl（dataURL 或 https URL）
    const extra = input as ImageGenInput & { clothImageDataUrl?: string };
    if (!extra.clothImageDataUrl) {
      throw new Error(
        "Kling 试穿必须提供 clothImageDataUrl（服装图）。请用 mock/jimeng provider，或在请求中提供服装图。"
      );
    }

    const humanImage = stripDataUrlPrefix(input.personImageDataUrl);
    const clothImage = stripDataUrlPrefix(extra.clothImageDataUrl);

    const jwt = generateJWT(env.accessKey, env.secretKey);
    log.info(`[kling] create task | model=${env.model}`);
    const start = Date.now();

    const taskId = await createTryOnTask({ env, jwt, humanImage, clothImage });
    log.info(`[kling] task created | task_id=${taskId}`);

    // 轮询：可灵 try-on 通常 10-30s 完成，留 120s 超时
    const resultUrl = await pollTaskUntilDone({
      env,
      jwt,
      taskId,
      timeoutMs: 120_000,
      intervalMs: 2000,
    });
    log.info(`[kling] task succeed | task_id=${taskId} | url=${resultUrl}`);

    const { buffer, mimeType } = await fetchImageAsBuffer(resultUrl);
    const totalMs = Date.now() - start;

    return {
      imageBuffer: buffer,
      mimeType,
      costMs: totalMs,
      modelId: env.model,
    } satisfies ImageGenOutput;
  },
};
