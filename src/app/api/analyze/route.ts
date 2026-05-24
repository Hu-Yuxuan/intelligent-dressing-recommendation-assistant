import { NextResponse } from "next/server";
import { runRealAnalyze } from "@/lib/analyze";
import { isLLMConfigured } from "@/lib/llm";
import { log } from "@/lib/logger";
import { buildMockResult } from "@/lib/mock";
import type { Scene, StylePreference, UserProfile } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

interface AnalyzeRequest {
  profile: UserProfile;
  scene: Scene;
  styles: StylePreference[];
  hasPhoto: boolean;
  imageDataUrl?: string;
  forceMock?: boolean;
}

export async function POST(req: Request) {
  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json({ error: "请求体解析失败" }, { status: 400 });
  }

  if (!body?.profile?.height || !body?.profile?.weight || !body?.profile?.gender) {
    return NextResponse.json({ error: "缺少必要的个人信息" }, { status: 400 });
  }
  if (!body.scene) {
    return NextResponse.json({ error: "请选择场景" }, { status: 400 });
  }

  const useReal = isLLMConfigured() && !body.forceMock && !!body.imageDataUrl;

  // Mock 兜底
  if (!useReal) {
    log.info(`[analyze] mode=mock | reason=${!isLLMConfigured() ? "no-key" : !body.imageDataUrl ? "no-image" : "force"}`);
    const delay = 1000 + Math.floor(Math.random() * 1500);
    await new Promise((r) => setTimeout(r, delay));
    const result = buildMockResult(body.profile, {
      scene: body.scene,
      styles: body.styles ?? [],
    });
    return NextResponse.json({ ok: true, data: result, mode: "mock" });
  }

  // 真实模型调用（出错直接抛出 500，便于排查）
  try {
    const start = Date.now();
    const result = await runRealAnalyze({
      profile: body.profile,
      scene: body.scene,
      styles: body.styles ?? [],
      imageDataUrl: body.imageDataUrl!,
    });
    const cost = Date.now() - start;
    return NextResponse.json({ ok: true, data: result, mode: "real", costMs: cost });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error(`[analyze] real call failed: ${msg}`);
    return NextResponse.json(
      { error: `模型调用失败：${msg}` },
      { status: 500 }
    );
  }
}
