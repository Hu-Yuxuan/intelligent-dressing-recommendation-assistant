import { retrieveRules } from "../knowledge/store";
import { log } from "../logger";
import type { OutfitRule, RuleHit } from "../knowledge/types";
import type { Scene, StylePreference, UserProfile } from "../types";
import { normalizeBodyShape, normalizeSeason } from "./normalize";
import type { BodyReport } from "../types";

/**
 * RAG 检索子步骤：基于 BodyReport + Scene + Styles + Profile 召回 OutfitRule。
 *
 * **失败安全**：知识库未初始化（首次部署）时 retrieveRules 会抛错，
 * 此函数捕获并返回空数组，不阻断主流程。
 */
const STYLE_TAG_MAP: Record<string, string> = {
  french: "法式优雅",
  minimal: "极简通勤",
  street: "街头潮流",
  japanese: "日系甜美",
  vintage: "美式复古",
  korean: "韩系学院",
  neutral: "中性帅气",
};

export interface RuleRetriever {
  retrieve(args: {
    report: BodyReport;
    profile: UserProfile;
    scene: Scene;
    styles: StylePreference[];
  }): Promise<OutfitRule[]>;
}

/**
 * 默认 retriever：通过 lib/knowledge 中的 LanceDB 实现。
 */
export const defaultRuleRetriever: RuleRetriever = {
  async retrieve({ report, profile, scene, styles }) {
    try {
      const styleTags = styles.map((s) => STYLE_TAG_MAP[s]).filter(Boolean) as never[];
      const start = Date.now();
      const hits: RuleHit[] = await retrieveRules({
        bodyType: normalizeBodyShape(report.bodyType?.shape),
        season: normalizeSeason(report.skinTone?.seasonPalette),
        scene,
        styles: styleTags,
        gender: profile.gender,
        height: profile.height,
        topK: 12,
        minWeight: 4,
      });
      const cost = Date.now() - start;
      log.info(
        `[stylist] RAG ✓ ${hits.length} rules in ${cost}ms | top: ${hits
          .slice(0, 3)
          .map((h) => `${h.rule.id}(${h.score.toFixed(2)})`)
          .join(", ")}`
      );
      return hits.map((h) => h.rule);
    } catch (e) {
      log.warn(`[stylist] RAG skipped: ${(e as Error).message}`);
      return [];
    }
  },
};
