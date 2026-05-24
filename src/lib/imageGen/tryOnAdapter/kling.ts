import crypto from "node:crypto";
import { getConfig } from "../../config";
import { log } from "../../logger";
import type {
  ImageOutput,
  VirtualTryOnAdapter,
  VirtualTryOnInput,
} from "../types";

/**
 * 可灵 AI Virtual Try-On Adapter
 *
 * Endpoints:
 *   POST /v1/images/kolors-virtual-try-on        创建任务
 *   GET  /v1/images/kolors-virtual-try-on/{id}   查询任务
 *
 * 鉴权：JWT (HS256)
 *   header  = { alg: "HS256", typ: "JWT" }
 *   payload = { iss: AccessKey, exp: now+1800, nbf: now-5 }
 *   sign    = HMAC-SHA256(`${b64url(header)}.${b64url(payload)}`, SecretKey)
 *
 * 配置：KLING_ACCESS_KEY / KLING_SECRET_KEY / KLING_API_BASE / KLING_MODEL
 */

interface KlingConfig {
  accessKey: string;
  secretKey: string;
  apiBase: string;
  tryOnModel: string;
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

function stripDataUrlPrefix(s: string): string {
  const m = s.match(/^data:image\/[a-z]+;base64,(.+)$/);
  return m ? m[1] : s;
}

async function createTask(args: {
  cfg: KlingConfig;
  jwt: string;
  humanImage: string;
  clothImage: string;
}): Promise<string> {
  const { cfg, jwt, humanImage, clothImage } = args;
  const url = `${cfg.apiBase}/v1/images/kolors-virtual-try-on`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model_name: cfg.tryOnModel,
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

async function pollUntilDone(args: {
  cfg: KlingConfig;
  jwt: string;
  taskId: string;
  timeoutMs: number;
  intervalMs: number;
}): Promise<string> {
  const { cfg, jwt, taskId, timeoutMs, intervalMs } = args;
  const url = `${cfg.apiBase}/v1/images/kolors-virtual-try-on/${taskId}`;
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
      const u = json.data.task_result?.images?.[0]?.url;
      if (!u) throw new Error("Kling task succeed but no image url returned");
      return u;
    }
    if (status === "failed") {
      throw new Error(`Kling task failed: ${json.data.task_status_msg ?? "unknown reason"}`);
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Kling task ${taskId} timeout after ${timeoutMs}ms`);
}

async function downloadImage(url: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download result image failed: ${res.status}`);
  const mimeType = res.headers.get("content-type") ?? "image/png";
  const arrayBuf = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuf), mimeType };
}

export const klingTryOnAdapter: VirtualTryOnAdapter = {
  name: "kling",
  async tryOn(input: VirtualTryOnInput): Promise<ImageOutput> {
    const cfg = getConfig().kling;
    if (!cfg.accessKey || !cfg.secretKey) {
      throw new Error("Kling adapter 缺少 KLING_ACCESS_KEY / KLING_SECRET_KEY");
    }

    const humanImage = stripDataUrlPrefix(input.personImageDataUrl);
    const clothImage = stripDataUrlPrefix(input.clothImageDataUrl);
    const jwt = generateJWT(cfg.accessKey, cfg.secretKey);

    const start = Date.now();
    log.info(`[kling] create task | model=${cfg.tryOnModel}`);
    const taskId = await createTask({ cfg, jwt, humanImage, clothImage });
    log.info(`[kling] task created | task_id=${taskId}`);

    const resultUrl = await pollUntilDone({
      cfg,
      jwt,
      taskId,
      timeoutMs: 120_000,
      intervalMs: 2000,
    });
    log.info(`[kling] task succeed | task_id=${taskId} | url=${resultUrl}`);

    const { buffer, mimeType } = await downloadImage(resultUrl);
    return {
      imageBuffer: buffer,
      mimeType,
      costMs: Date.now() - start,
      modelId: cfg.tryOnModel,
    };
  },
};
