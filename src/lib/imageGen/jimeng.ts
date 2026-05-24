import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { log } from "../logger";
import type { ImageGenInput, ImageGenOutput, ImageGenProvider } from "./types";

/**
 * 即梦 (Dreamina) Provider —— 调本地 `dreamina` CLI
 *
 * 工作流：
 *   1) 把 personImageDataUrl 落临时 jpg
 *   2) `dreamina image2image --images=<tmp> --prompt="..." --ratio=3:4 --resolution_type=2k --poll=60`
 *   3) 解析 stdout 拿 submit_id + 状态：
 *        - 若 success：通常 stdout 中已含 image url，或直接下载到默认目录
 *        - 若 querying：循环 `dreamina query_result --submit_id=<id> --download_dir=<tmp>`
 *   4) 读下载的图 → Buffer
 *
 * 前置条件：
 *   - 已安装 dreamina CLI（curl -s https://jimeng.jianying.com/cli | bash）
 *   - 已 `dreamina login` 完成扫码登录
 *   - 账户有积分
 *
 * 配置 env：
 *   DREAMINA_BIN：dreamina 可执行路径（默认在 ~/.local/bin/dreamina）
 *   DREAMINA_RATIO：默认 3:4
 *   DREAMINA_RESOLUTION：默认 2k
 *   DREAMINA_MODEL_VERSION：可选 4.0/4.1/4.5/4.6/5.0，缺省走默认模型
 */

const execFileAsync = promisify(execFile);

interface JimengEnv {
  bin: string;
  ratio: string;
  resolution: string;
  modelVersion: string;
}

function getEnv(): JimengEnv {
  const home = os.homedir();
  return {
    bin: process.env.DREAMINA_BIN ?? path.join(home, ".local", "bin", "dreamina"),
    ratio: process.env.DREAMINA_RATIO ?? "3:4",
    resolution: process.env.DREAMINA_RESOLUTION ?? "2k",
    modelVersion: process.env.DREAMINA_MODEL_VERSION ?? "",
  };
}

/**
 * 把 dataURL 写入临时 jpg 文件
 */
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
        // 清理失败不影响主流程
      }
    },
  };
}

/**
 * 解析 dreamina CLI 的 stdout：
 *  - 优先尝试 JSON.parse 整段（dreamina 0.x 输出 JSON）
 *  - 否则按行扫描，提取 submit_id / gen_status / image url
 */
function parseStdout(stdout: string): {
  submitId?: string;
  status?: string;
  imageUrls: string[];
  failReason?: string;
} {
  // 先尝试直接 parse
  try {
    const obj = JSON.parse(stdout.trim());
    return {
      submitId: obj.submit_id ?? obj.submitId,
      status: obj.gen_status ?? obj.status,
      imageUrls: extractUrls(obj),
      failReason: obj.fail_reason ?? obj.failReason,
    };
  } catch {
    // fallthrough
  }

  // 按行扫描（兼容人类可读输出）
  const result = {
    submitId: undefined as string | undefined,
    status: undefined as string | undefined,
    imageUrls: [] as string[],
    failReason: undefined as string | undefined,
  };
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
      if (/\.(png|jpe?g|webp)$/i.test(e)) {
        return path.join(dir, e);
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export const jimengProvider: ImageGenProvider = {
  name: "jimeng",
  async edit(input: ImageGenInput) {
    const env = getEnv();

    // 1) dataURL → 临时 jpg
    const { filepath: inputPath, cleanup: cleanupInput } = await dataUrlToTmpFile(input.personImageDataUrl);

    // 下载结果用的临时目录
    const dlDir = await fs.mkdtemp(path.join(os.tmpdir(), "dreamina-dl-"));

    const cleanup = async () => {
      await cleanupInput();
      try {
        await fs.rm(dlDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    };

    try {
      const start = Date.now();

      // 2) 调 image2image
      const args = [
        "image2image",
        `--images=${inputPath}`,
        `--prompt=${input.prompt}`,
        `--ratio=${env.ratio}`,
        `--resolution_type=${env.resolution}`,
        "--poll=120", // 提交后阻塞最多 120s 等结果
      ];
      if (env.modelVersion) args.push(`--model_version=${env.modelVersion}`);

      log.info(`[jimeng] image2image | ratio=${env.ratio} | res=${env.resolution} | promptLen=${input.prompt.length}`);

      const { stdout, stderr } = await execFileAsync(env.bin, args, {
        timeout: 180_000,
        maxBuffer: 16 * 1024 * 1024,
      });

      if (stderr) log.warn(`[jimeng] stderr: ${stderr.slice(0, 500)}`);

      const parsed = parseStdout(stdout);
      log.info(
        `[jimeng] submit done | submit_id=${parsed.submitId ?? "-"} | status=${parsed.status ?? "-"} | urls=${parsed.imageUrls.length}`
      );

      // 3) 拿到结果
      let imageUrl = parsed.imageUrls[0];

      // 若 status 仍是 querying / processing，主动 query_result 一次（带 download_dir）
      if (!imageUrl && parsed.submitId && parsed.status !== "success" && parsed.status !== "succeed") {
        log.info(`[jimeng] still ${parsed.status}, polling query_result...`);
        // 简单轮询 8 次每次 5s
        for (let i = 0; i < 8; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          const { stdout: qStdout } = await execFileAsync(
            env.bin,
            ["query_result", `--submit_id=${parsed.submitId}`, `--download_dir=${dlDir}`],
            { timeout: 30_000, maxBuffer: 16 * 1024 * 1024 }
          );
          const q = parseStdout(qStdout);
          if (q.imageUrls[0]) {
            imageUrl = q.imageUrls[0];
            break;
          }
          if (q.status === "fail") throw new Error(`Jimeng failed: ${q.failReason ?? "unknown"}`);
          // 否则继续
        }
      }

      // 4) 拿到 buffer
      let imageBuffer: Buffer;
      let mimeType: string;
      if (imageUrl) {
        const r = await fetchImageAsBuffer(imageUrl);
        imageBuffer = r.buffer;
        mimeType = r.mimeType;
      } else {
        // 退到下载目录里找文件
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
        modelId: `dreamina-image2image${env.modelVersion ? "-" + env.modelVersion : ""}`,
      } satisfies ImageGenOutput;
    } finally {
      await cleanup();
    }
  },
};
