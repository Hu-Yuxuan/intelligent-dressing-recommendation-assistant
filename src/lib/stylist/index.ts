/**
 * stylist —— 搭配生成深模块
 *
 * 业务侧唯一入口：generateRecommendation
 *
 * 内部流水线（藏在 module 内部，不对外暴露）：
 *   ① analyzeBody（视觉模型解析 BodyReport）
 *   ② RuleRetriever.retrieve（RAG 召回 OutfitRule）
 *   ③ generateOutfits（文本模型生成 3 套 Outfit）
 *
 * Mock 路径：buildMockRecommendation（无 LLM 时使用）
 */

import { getModelGateway, type ModelGateway } from "../modelGateway";
import { log } from "../logger";
import type { AnalyzeResult, Scene, StylePreference, UserProfile } from "../types";
import { analyzeBody } from "./vision";
import { generateOutfits } from "./outfitGen";
import { defaultRuleRetriever, type RuleRetriever } from "./rag";
import { buildMockRecommendation } from "./mockResult";

export { buildMockRecommendation };
export type { RuleRetriever } from "./rag";

export interface GenerateRecommendationInput {
  profile: UserProfile;
  scene: Scene;
  styles: StylePreference[];
  imageDataUrl: string;
}

/**
 * 可选依赖注入：测试可替换 gateway / retriever。生产默认实现。
 */
export interface GenerateRecommendationDeps {
  gateway?: ModelGateway;
  retriever?: RuleRetriever;
}

export async function generateRecommendation(
  input: GenerateRecommendationInput,
  deps: GenerateRecommendationDeps = {}
): Promise<AnalyzeResult> {
  const gateway = deps.gateway ?? getModelGateway();
  const retriever = deps.retriever ?? defaultRuleRetriever;
  const seed = Date.now();
  const t0 = seed;

  log.info(
    `\n[stylist] ▶ start | scene=${input.scene} | styles=[${input.styles.join(",")}] | profile=${input.profile.gender}/${input.profile.height}cm/${input.profile.weight}kg/${input.profile.ageRange} | image=${Math.round(input.imageDataUrl.length / 1024)}KB`
  );

  // ① 视觉分析
  log.info(`[stylist] [1/2] vision analysis with ${gateway.modelIds().vision}...`);
  const report = await analyzeBody({
    gateway,
    profile: input.profile,
    imageDataUrl: input.imageDataUrl,
  });

  // ② RAG 召回（失败安全，不阻断）
  const knowledge = await retriever.retrieve({
    report,
    profile: input.profile,
    scene: input.scene,
    styles: input.styles,
  });

  // ③ 生成搭配
  log.info(`[stylist] [2/2] outfit generation with ${gateway.modelIds().text}...`);
  const outfits = await generateOutfits({
    gateway,
    report,
    profile: input.profile,
    scene: input.scene,
    styles: input.styles,
    knowledge,
    seed,
  });

  const totalCost = Date.now() - t0;
  log.info(
    `[stylist] ✓ done | total=${totalCost}ms | outfits=[${outfits.map((o) => o.style).join(", ")}]\n`
  );

  return {
    report,
    outfits,
    knowledge: knowledge.slice(0, 6),
    generatedAt: new Date().toISOString(),
  };
}
