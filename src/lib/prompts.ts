import type { Scene, StylePreference, UserProfile } from "./types";
import type { OutfitRule } from "./knowledge/types";

const SCENE_LABEL: Record<Scene, string> = {
  commute: "通勤",
  date: "约会",
  casual: "休闲",
  vacation: "度假",
  formal: "正式场合",
};

const STYLE_LABEL: Record<StylePreference, string> = {
  french: "法式优雅",
  minimal: "极简通勤",
  street: "街头潮流",
  japanese: "日系甜美",
  vintage: "美式复古",
  korean: "韩系学院",
  neutral: "中性帅气",
  any: "自由风格",
};

const GENDER_LABEL: Record<string, string> = {
  female: "女",
  male: "男",
  other: "其他",
};

const SKIN_LABEL: Record<string, string> = {
  "cool-fair": "冷白调",
  "warm-fair": "暖白调",
  wheat: "小麦",
  deep: "深色",
  unsure: "不确定",
};

/**
 * Step 1：体型与个人形象分析
 * 输入：图片 + 用户基础数据
 * 输出：BodyReport JSON
 */
export function buildVisionPrompt(profile: UserProfile): string {
  const lines: string[] = [];
  lines.push(`性别：${GENDER_LABEL[profile.gender] ?? profile.gender}`);
  lines.push(`身高：${profile.height} cm`);
  lines.push(`体重：${profile.weight} kg`);
  lines.push(`年龄段：${profile.ageRange}`);
  if (profile.bust) lines.push(`胸围：${profile.bust} cm`);
  if (profile.waist) lines.push(`腰围：${profile.waist} cm`);
  if (profile.hip) lines.push(`臀围：${profile.hip} cm`);
  if (profile.skinTone && profile.skinTone !== "unsure") {
    lines.push(`用户自述肤色：${SKIN_LABEL[profile.skinTone]}`);
  }

  return `你是一位资深时尚造型师。请基于用户上传的全身照与基础数据，输出一份"个人形象报告"。

【用户数据】
${lines.join("\n")}

【任务要求】
1. 仔细观察图片中的人物：体型轮廓（肩、腰、臀比例）、整体身形、肤色冷暖、脸型；
2. 结合用户数据综合判断（图像信息优先，数据辅助校准）；
3. 用专业但易懂的中文回答；
4. 体型分类只能是以下五种之一：梨形、苹果形、沙漏形、H 形、倒三角；
5. 色彩季型只能是以下之一：冷夏型、暖春型、暖秋型、冷冬型、通用型；
6. highlights（优势）和 improvements（穿搭建议）每项都要给 2-3 条；
7. 若图片不清晰或无法识别人物，仍可基于身材数据给出最佳推断，confidence 适当降低。

【输出格式】
请严格输出 JSON（不要任何 markdown 围栏、不要解释），结构如下：
{
  "bodyType": {
    "shape": "梨形",
    "description": "对体型特征的中文描述（30字内）",
    "confidence": 0.85
  },
  "proportion": {
    "headBodyRatio": "1:7.0",
    "legTorsoRatio": "腿长占比约 52%",
    "comment": "对比例的简短点评（25字内）"
  },
  "skinTone": {
    "tone": "暖黄调",
    "seasonPalette": "暖秋型"
  },
  "faceShape": "鹅蛋脸",
  "highlights": ["优势1", "优势2", "优势3"],
  "improvements": ["穿搭建议1", "穿搭建议2", "穿搭建议3"]
}`;
}

/**
 * Step 2：基于形象报告生成 3 套搭配
 * 输入：BodyReport + 场景 + 风格倾向
 * 输出：Outfit[] JSON
 */
export function buildOutfitPrompt(args: {
  reportJSON: string;
  profile: UserProfile;
  scene: Scene;
  styles: StylePreference[];
  knowledge?: OutfitRule[];
}): string {
  const { reportJSON, profile, scene, styles, knowledge } = args;

  const styleHint =
    !styles.length || styles.includes("any")
      ? "请你自由选择 3 种最适合用户的经典风格"
      : `用户偏好风格：${styles.map((s) => STYLE_LABEL[s]).join("、")}。请基于这些偏好生成 3 套，若数量不足可补充其他风格`;

  // 把检索到的知识库规则注入 prompt
  const knowledgeBlock = knowledge && knowledge.length > 0
    ? `

【穿搭知识库 · 已为你匹配以下经验法则】
${knowledge
  .map((r, idx) => {
    const items = r.itemSuggestions?.slice(0, 4).join(" / ") ?? "";
    const anti = r.antiPatterns?.slice(0, 2).join(" / ") ?? "";
    return `[${idx + 1}] ${r.rule}
    · 原理：${r.reasoning}${items ? `
    · 推荐：${items}` : ""}${anti ? `
    · 避免：${anti}` : ""}`;
  })
  .join("\n")}

请把上述经验法则融入到你的搭配设计中，但不要机械引用，要内化为推荐理由。
`
    : "";

  return `你是一位专业的造型师。基于下面的"个人形象报告"与"场景需求"，为用户生成 3 套不同风格的完整穿搭方案。

【个人形象报告】
${reportJSON}

【穿搭场景】
${SCENE_LABEL[scene]}（${scene}）

【风格指引】
${styleHint}

【用户性别与年龄】
${GENDER_LABEL[profile.gender]} · ${profile.ageRange}
${knowledgeBlock}
【任务要求】
1. 输出 3 套搭配，3 套的风格必须不同；
2. 每套必须能解决用户的体型问题（参考报告中的 improvements）；
3. 每套至少包含：上衣/下装/鞋；可视情况增加：外套、连衣裙、包、配饰；
4. 每件单品必须给出：具体描述（含版型、廓形）、颜色、材质（可选）；
5. reasoning 必须解释为什么这样穿能修饰用户体型/比例/肤色，不少于 60 字${knowledge?.length ? "；可适当融入知识库中提到的原理" : ""}；
6. colorPalette 给 3-5 个十六进制色值，表达整体配色；
7. emoji 选一个最能代表风格的；
8. style 字段的中文风格名（如"法式优雅"、"极简通勤"等）。

【输出格式】
请严格输出 JSON 数组（不要 markdown 围栏，不要解释），结构如下：
[
  {
    "style": "法式优雅",
    "title": "周末咖啡馆 Look",
    "emoji": "🥐",
    "items": [
      {"category": "top", "description": "白色泡泡袖法式衬衫", "color": "白色", "material": "棉质"},
      {"category": "bottom", "description": "高腰直筒中蓝色牛仔裤", "color": "中蓝", "material": "牛仔"},
      {"category": "shoes", "description": "尖头玛丽珍鞋", "color": "黑色"},
      {"category": "bag", "description": "藤编手提包", "color": "原木色"},
      {"category": "accessory", "description": "金色细链项链 + 复古丝巾"}
    ],
    "reasoning": "高腰直筒裤拉长腿部线条...",
    "colorPalette": ["#FFFFFF", "#4A6FA5", "#8B4513", "#D4AF37"]
  }
]

category 必须是以下之一：top（上衣）、bottom（下装）、shoes（鞋）、bag（包）、accessory（配饰）、outerwear（外套）、dress（连衣裙）。`;
}
