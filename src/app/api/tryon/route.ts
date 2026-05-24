import { NextResponse } from "next/server";
import { generateTryOn } from "@/lib/tryon";
import { log } from "@/lib/logger";
import type { Outfit } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

interface TryOnRequest {
  outfitId: string;
  outfit: Outfit;
  imageDataUrl: string;
}

export async function POST(req: Request) {
  let body: TryOnRequest;
  try {
    body = (await req.json()) as TryOnRequest;
  } catch {
    return NextResponse.json({ ok: false, error: "请求体解析失败" }, { status: 400 });
  }

  if (!body?.outfit?.items?.length) {
    return NextResponse.json({ ok: false, error: "缺少 outfit 数据" }, { status: 400 });
  }
  if (!body.imageDataUrl || !body.imageDataUrl.startsWith("data:image/")) {
    return NextResponse.json({ ok: false, error: "缺少有效的人物照片" }, { status: 400 });
  }

  try {
    const result = await generateTryOn({
      personImageDataUrl: body.imageDataUrl,
      outfit: body.outfit,
    });
    return NextResponse.json({
      ok: true,
      url: result.url,
      cached: result.cached,
      costMs: result.costMs,
      provider: result.provider,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error(`[tryon] failed | outfit=${body.outfit?.id} | ${msg}`);
    return NextResponse.json(
      { ok: false, error: `试穿生成失败：${msg}` },
      { status: 500 }
    );
  }
}
