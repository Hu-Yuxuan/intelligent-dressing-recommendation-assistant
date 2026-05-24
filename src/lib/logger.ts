import fs from "node:fs";
import path from "node:path";

/**
 * Server-side logger：日志同时输出到 stdout 与项目目录下的 logs/dev.log
 *
 * 仅在 Node.js runtime 下使用（API Route 中）。
 */

const LOG_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "dev.log");

let stream: fs.WriteStream | null = null;
let initialized = false;

function ensureStream() {
  if (initialized) return stream;
  initialized = true;
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    stream = fs.createWriteStream(LOG_FILE, { flags: "a" });
    stream.on("error", (e) => {
      // 写文件失败时降级，不影响主流程
      console.error("[logger] write stream error:", e);
      stream = null;
    });
    // 启动标记
    stream.write(`\n========== Server started at ${ts()} ==========\n`);
  } catch (e) {
    console.error("[logger] init failed:", e);
    stream = null;
  }
  return stream;
}

function ts() {
  // 北京时间 (UTC+8)，格式：YYYY-MM-DD HH:mm:ss.SSS
  const d = new Date();
  const bj = new Date(d.getTime() + 8 * 60 * 60 * 1000);
  const iso = bj.toISOString(); // 2026-05-24T10:32:33.012Z
  return iso.slice(0, 10) + " " + iso.slice(11, 23);
}

function format(level: string, args: unknown[]): string {
  const parts = args.map((a) => {
    if (typeof a === "string") return a;
    try {
      return JSON.stringify(a);
    } catch {
      return String(a);
    }
  });
  return `[${ts()}] [${level}] ${parts.join(" ")}`;
}

function write(line: string) {
  const s = ensureStream();
  if (s) {
    s.write(line + "\n");
  }
}

export const log = {
  info(...args: unknown[]) {
    const line = format("INFO", args);
    console.log(line);
    write(line);
  },
  warn(...args: unknown[]) {
    const line = format("WARN", args);
    console.warn(line);
    write(line);
  },
  error(...args: unknown[]) {
    const line = format("ERROR", args);
    console.error(line);
    write(line);
  },
};

export const LOG_FILE_PATH = LOG_FILE;
