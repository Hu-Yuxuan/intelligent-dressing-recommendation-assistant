import { extractJSON, type ModelGateway } from "../modelGateway";
import { log } from "../logger";
import { buildVisionPrompt } from "./prompts";
import type { BodyReport, UserProfile } from "../types";

/**
 * 视觉分析子步骤：调 ModelGateway.vision，把图 + Profile 解析为 BodyReport。
 *
 * 失败模式：JSON 解析失败时抛出含原始输出片段的错误。
 */
export async function analyzeBody(args: {
  gateway: ModelGateway;
  profile: UserProfile;
  imageDataUrl: string;
}): Promise<BodyReport> {
  const { gateway, profile, imageDataUrl } = args;

  const prompt = buildVisionPrompt(profile);
  const raw = await gateway.vision({
    prompt,
    imageDataUrl,
    temperature: 0.3,
    timeoutMs: 120_000,
  });

  let report: BodyReport;
  try {
    report = extractJSON<BodyReport>(raw);
  } catch (e) {
    log.error(`[stylist] vision JSON parse failed: ${(e as Error).message}`);
    throw new Error(`视觉模型输出解析失败：${(e as Error).message}\n原始输出：${raw.slice(0, 500)}`);
  }

  log.info(
    `[stylist] body=${report.bodyType?.shape} | skin=${report.skinTone?.tone} | face=${report.faceShape}`
  );
  return report;
}
