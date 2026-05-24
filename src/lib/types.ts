import type { OutfitRule } from "./knowledge/types";

export type Gender = "female" | "male" | "other";
export type AgeRange = "18-25" | "26-30" | "31-40" | "40+";
export type SkinTone = "cool-fair" | "warm-fair" | "wheat" | "deep" | "unsure";
export type Budget = "economy" | "mid" | "premium";

export type Scene =
  | "commute"
  | "date"
  | "casual"
  | "vacation"
  | "formal";

export type StylePreference =
  | "french"
  | "minimal"
  | "street"
  | "japanese"
  | "vintage"
  | "korean"
  | "neutral"
  | "any";

export interface UserProfile {
  gender: Gender;
  height: number;
  weight: number;
  ageRange: AgeRange;
  bust?: number;
  waist?: number;
  hip?: number;
  skinTone?: SkinTone;
  stylePreferences?: StylePreference[];
  budget?: Budget;
}

export interface SceneSelection {
  scene: Scene;
  styles: StylePreference[];
}

export interface BodyReport {
  bodyType: { shape: string; description: string; confidence: number };
  proportion: { headBodyRatio: string; legTorsoRatio: string; comment: string };
  skinTone: { tone: string; seasonPalette: string };
  faceShape: string;
  highlights: string[];
  improvements: string[];
}

export interface OutfitItem {
  category: "top" | "bottom" | "shoes" | "bag" | "accessory" | "outerwear" | "dress";
  description: string;
  color?: string;
  material?: string;
}

export interface Outfit {
  id: string;
  style: string;
  title: string;
  items: OutfitItem[];
  reasoning: string;
  colorPalette: string[];
  emoji: string;
}

export interface AnalyzeResult {
  report: BodyReport;
  outfits: Outfit[];
  knowledge?: OutfitRule[];
  generatedAt: string;
}
