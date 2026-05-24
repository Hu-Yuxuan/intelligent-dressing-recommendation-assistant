import { NextResponse } from "next/server";
import { isLLMConfigured } from "@/lib/config";
import { log } from "@/lib/logger";
import { buildMockRecommendation, generateRecommendation } from "@/lib/stylist";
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

function validate(body: AnalyzeRequest | null): { ok: true } | { ok: false; error: string } {
  if (!body) return { ok: false, error: "请求体解析失败" };
  if (!body.profile?.height || !body.profile?.weight || !body.profile?.gender) {
    return { ok: false, error: "缺少必要的个人信息" };
  }
  if (!body.scene) return { ok: false, error: "请选择场景" };
  return { ok: true };
}

export async function POST(req: Request) {
  let body: AnalyzeRequest | null = null;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    /* 下面统一校验 */
  }

  const validation = validate(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }
  const { profile, scene, styles = [], imageDataUrl, forceMock } = body!;

  const useReal = isLLMConfigured() && !forceMock && !!imageDataUrl;
  const start = Date.now();

  // Mock 兜底（无 key / 无图 / forceMock）
  if (!useReal) {
    const reason = !isLLMConfigured() ? "no-key" : !imageDataUrl ? "no-image" : "force";
    log.info(`[analyze] mode=mock | reason=${reason}`);
    await new Promise((r) => setTimeout(r, 1000 + Math.floor(Math.random() * 1500)));
    const result = buildMockRecommendation(profile, { scene, styles });
    return NextResponse.json({ ok: true, data: result, mode: "mock" });
  }

  try {
    const result = await generateRecommendation({
      profile,
      scene,
      styles,
      imageDataUrl: imageDataUrl!,
    });
    return NextResponse.json({
      ok: true,
      data: result,
      mode: "real",
      costMs: Date.now() - start,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error(`[analyze] real call failed: ${msg}`);
    return NextResponse.json({ error: `模型调用失败：${msg}` }, { status: 500 });
  }
}
