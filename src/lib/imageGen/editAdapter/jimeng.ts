import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getConfig } from "../../config";
import { log } from "../../logger";
import type { ImageEditAdapter, ImageEditInput, ImageOutput } from "../types";

/**
 * 即梦 (Dreamina) ImageEditAdapter —— 调本地 `dreamina` CLI
 *
 * 流程：
 *   1) 把 personImageDataUrl 写到临时文件
 *   2) `dreamina image2image --images=<tmp> --prompt=... --poll=120`
 *   3) 解析 stdout 的 submit_id / gen_status / 图片 URL
 *   4) 必要时 `dreamina query_result --download_dir=<tmp>` 兜底
 *   5) 读图片 → Buffer
 *
 * 前置条件：
 *   - dreamina CLI 已安装并 `dreamina login` 完成
 *   - 账户具备 maestro VIP 权限（standard 不可用）
 *   - 账户有积分
 *
 * 配置：DREAMINA_BIN / DREAMINA_RATIO / DREAMINA_RESOLUTION / DREAMINA_MODEL_VERSION
 */

const execFileAsync = promisify(execFile);

interface ParsedDreaminaOutput {
  submitId?: string;
  status?: string;
  imageUrls: string[];
  failReason?: string;
}

async function dataUrlToTmpFile(dataUrl: string): Promise<{ filepath: string; cleanup: () => Promise<void> }> {
  const m = dataUrl.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m) throw new Error("invalid dataURL");
  const ext = m[1].includes("png") ? "png" : "jpg";
  const buf = Buffer.from(m[2], "base64");
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "dreamina-"));
  const filepath = path.join(tmpDir, `input.${ext}`);
  await fs.writeFile(filepath, buf);
  return {
    filepath,
    cleanup: async () => {
      try {
        await fs.rm(tmpDir, { recursive: true, force: true });
      } catch {
        /* swallow */
      }
    },
  };
}

function parseStdout(stdout: string): ParsedDreaminaOutput {
  // 优先尝试 JSON
  try {
    const obj = JSON.parse(stdout.trim());
    return {
      submitId: obj.submit_id ?? obj.submitId,
      status: obj.gen_status ?? obj.status,
      imageUrls: extractUrls(obj),
      failReason: obj.fail_reason ?? obj.failReason,
    };
  } catch {
    /* fallthrough */
  }

  // 行扫描
  const result: ParsedDreaminaOutput = { imageUrls: [] };
  for (const line of stdout.split("\n")) {
    const sm = line.match(/submit_id["\s:=]+([0-9a-f-]{8,})/i);
    if (sm && !result.submitId) result.submitId = sm[1];
    const st = line.match(/gen_status["\s:=]+(\w+)/i) ?? line.match(/\bstatus["\s:=]+(\w+)/i);
    if (st && !result.status) result.status = st[1];
    const u = line.match(/(https?:\/\/[^\s"]+\.(?:png|jpe?g|webp))/i);
    if (u) result.imageUrls.push(u[1]);
    const fr = line.match(/fail_reason["\s:=]+(.+)$/i);
    if (fr) result.failReason = fr[1].trim();
  }
  return result;
}

function extractUrls(obj: unknown): string[] {
  const urls: string[] = [];
  const visit = (v: unknown) => {
    if (typeof v === "string" && /^https?:\/\/.+\.(png|jpe?g|webp)/i.test(v)) {
      urls.push(v);
    } else if (Array.isArray(v)) {
      v.forEach(visit);
    } else if (v && typeof v === "object") {
      Object.values(v as Record<string, unknown>).forEach(visit);
    }
  };
  visit(obj);
  return urls;
}

async function fetchImageAsBuffer(url: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status}`);
  const mimeType = res.headers.get("content-type") ?? "image/png";
  const arrayBuf = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuf), mimeType };
}

async function findFirstImageInDir(dir: string): Promise<string | null> {
  try {
    const entries = await fs.readdir(dir);
    for (const e of entries) {
      if (/\.(png|jpe?g|webp)$/i.test(e)) return path.join(dir, e);
    }
  } catch {
    /* ignore */
  }
  return null;
}

export const jimengEditAdapter: ImageEditAdapter = {
  name: "jimeng",
  async edit(input: ImageEditInput): Promise<ImageOutput> {
    const cfg = getConfig().jimeng;

    const { filepath: inputPath, cleanup: cleanupInput } = await dataUrlToTmpFile(input.personImageDataUrl);
    const dlDir = await fs.mkdtemp(path.join(os.tmpdir(), "dreamina-dl-"));
    const cleanup = async () => {
      await cleanupInput();
      try {
        await fs.rm(dlDir, { recursive: true, force: true });
      } catch {
        /* swallow */
      }
    };

    try {
      const start = Date.now();
      const args = [
        "image2image",
        `--images=${inputPath}`,
        `--prompt=${input.prompt}`,
        `--ratio=${cfg.ratio}`,
        `--resolution_type=${cfg.resolution}`,
        "--poll=120",
      ];
      if (cfg.modelVersion) args.push(`--model_version=${cfg.modelVersion}`);

      log.info(`[jimeng] image2image | ratio=${cfg.ratio} | res=${cfg.resolution} | promptLen=${input.prompt.length}`);

      const { stdout, stderr } = await execFileAsync(cfg.bin, args, {
        timeout: 180_000,
        maxBuffer: 16 * 1024 * 1024,
      });
      if (stderr) log.warn(`[jimeng] stderr: ${stderr.slice(0, 500)}`);

      const parsed = parseStdout(stdout);
      log.info(
        `[jimeng] submit done | submit_id=${parsed.submitId ?? "-"} | status=${parsed.status ?? "-"} | urls=${parsed.imageUrls.length}`
      );

      let imageUrl = parsed.imageUrls[0];

      if (!imageUrl && parsed.submitId && parsed.status !== "success" && parsed.status !== "succeed") {
        log.info(`[jimeng] still ${parsed.status}, polling query_result...`);
        for (let i = 0; i < 8; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          const { stdout: qStdout } = await execFileAsync(
            cfg.bin,
            ["query_result", `--submit_id=${parsed.submitId}`, `--download_dir=${dlDir}`],
            { timeout: 30_000, maxBuffer: 16 * 1024 * 1024 }
          );
          const q = parseStdout(qStdout);
          if (q.imageUrls[0]) {
            imageUrl = q.imageUrls[0];
            break;
          }
          if (q.status === "fail") throw new Error(`Jimeng failed: ${q.failReason ?? "unknown"}`);
        }
      }

      let imageBuffer: Buffer;
      let mimeType: string;
      if (imageUrl) {
        const r = await fetchImageAsBuffer(imageUrl);
        imageBuffer = r.buffer;
        mimeType = r.mimeType;
      } else {
        const localFile = await findFirstImageInDir(dlDir);
        if (!localFile) {
          throw new Error(
            `Jimeng generation completed but no image found.\nstdout(first 500): ${stdout.slice(0, 500)}`
          );
        }
        imageBuffer = await fs.readFile(localFile);
        mimeType = localFile.endsWith(".png") ? "image/png" : "image/jpeg";
      }

      const totalMs = Date.now() - start;
      log.info(`[jimeng] ✓ done | totalMs=${totalMs} | bytes=${imageBuffer.length}`);

      return {
        imageBuffer,
        mimeType,
        costMs: totalMs,
        modelId: `dreamina-image2image${cfg.modelVersion ? "-" + cfg.modelVersion : ""}`,
      };
    } finally {
      await cleanup();
    }
  },
};
