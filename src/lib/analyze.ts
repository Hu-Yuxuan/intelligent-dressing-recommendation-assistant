import { callChat, extractJSON, getModels } from "./llm";
import { log } from "./logger";
import { buildOutfitPrompt, buildVisionPrompt } from "./prompts";
import type {
  AnalyzeResult,
  BodyReport,
  Outfit,
  Scene,
  StylePreference,
  UserProfile,
} from "./types";

interface RawOutfit {
  style: string;
  title: string;
  emoji?: string;
  items: { category: string; description: string; color?: string; material?: string }[];
  reasoning: string;
  colorPalette?: string[];
}

const VALID_CATEGORIES = new Set([
  "top",
  "bottom",
  "shoes",
  "bag",
  "accessory",
  "outerwear",
  "dress",
]);

function normalizeOutfit(raw: RawOutfit, idx: number, seed: number): Outfit {
  return {
    id: `outfit-${seed}-${idx}`,
    style: raw.style ?? "推荐风格",
    title: raw.title ?? "搭配方案",
    emoji: raw.emoji ?? "✨",
    items: (raw.items ?? [])
      .filter((it) => VALID_CATEGORIES.has(it.category))
      .map((it) => ({
        category: it.category as Outfit["items"][number]["category"],
        description: it.description,
        color: it.color,
        material: it.material,
      })),
    reasoning: raw.reasoning ?? "",
    colorPalette: (raw.colorPalette ?? []).slice(0, 5),
  };
}

export async function runRealAnalyze(args: {
  profile: UserProfile;
  scene: Scene;
  styles: StylePreference[];
  imageDataUrl: string;
}): Promise<AnalyzeResult> {
  const { profile, scene, styles, imageDataUrl } = args;
  const { vlModel, textModel } = getModels();
  const seed = Date.now();

  log.info(
    `\n[analyze] ▶ start | scene=${scene} | styles=[${styles.join(",")}] | profile=${profile.gender}/${profile.height}cm/${profile.weight}kg/${profile.ageRange} | image=${Math.round(imageDataUrl.length / 1024)}KB`
  );
  const t0 = Date.now();

  // ---------- Step 1: VLM 分析体型与肤色 ----------
  log.info(`[analyze] [1/2] vision analysis with ${vlModel}...`);
  const visionPrompt = buildVisionPrompt(profile);
  const visionRaw = await callChat({
    model: vlModel,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: visionPrompt },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
    temperature: 0.3,
    timeoutMs: 120_000,
  });

  let report: BodyReport;
  try {
    report = extractJSON<BodyReport>(visionRaw);
    log.info(
      `[analyze] [1/2] ✓ body=${report.bodyType?.shape} | skin=${report.skinTone?.tone} | face=${report.faceShape}`
    );
  } catch (e) {
    log.error(`[analyze] [1/2] ✗ JSON parse failed:`, (e as Error).message);
    throw new Error(
      `视觉模型输出解析失败：${(e as Error).message}\n原始输出：${visionRaw.slice(0, 500)}`
    );
  }

  // ---------- Step 2: 文本模型生成 3 套搭配 ----------
  log.info(`[analyze] [2/2] outfit generation with ${textModel}...`);
  const outfitPrompt = buildOutfitPrompt({
    reportJSON: JSON.stringify(report, null, 2),
    profile,
    scene,
    styles,
  });

  const outfitRaw = await callChat({
    model: textModel,
    messages: [
      {
        role: "system",
        content: "你是一位资深造型师，输出严格遵循 JSON 格式，不输出多余内容。直接输出 JSON，无需思考过程。",
      },
      { role: "user", content: outfitPrompt },
    ],
    temperature: 0.85,
    timeoutMs: 180_000,
    responseFormat: "json_object",
  });

  let rawOutfits: RawOutfit[];
  try {
    const parsed = extractJSON<RawOutfit[] | { outfits: RawOutfit[] }>(outfitRaw);
    rawOutfits = Array.isArray(parsed) ? parsed : parsed.outfits ?? [];
  } catch (e) {
    log.error(`[analyze] [2/2] ✗ JSON parse failed:`, (e as Error).message);
    throw new Error(
      `搭配生成解析失败：${(e as Error).message}\n原始输出：${outfitRaw.slice(0, 500)}`
    );
  }

  if (!rawOutfits.length) {
    throw new Error("模型未生成任何搭配");
  }

  const outfits: Outfit[] = rawOutfits
    .slice(0, 3)
    .map((r, idx) => normalizeOutfit(r, idx, seed));

  const totalCost = Date.now() - t0;
  log.info(
    `[analyze] ✓ done | total=${totalCost}ms | outfits=[${outfits.map((o) => o.style).join(", ")}]\n`
  );

  return {
    report,
    outfits,
    generatedAt: new Date().toISOString(),
  };
}
