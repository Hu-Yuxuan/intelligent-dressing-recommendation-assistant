import type {
  AnalyzeResult,
  BodyReport,
  Outfit,
  Scene,
  StylePreference,
  UserProfile,
} from "./types";

const SHAPES = ["梨形", "苹果形", "沙漏形", "H 形", "倒三角"] as const;

function pick<T>(arr: readonly T[], seed: number): T {
  return arr[seed % arr.length];
}

function inferShape(profile: UserProfile, seed: number) {
  if (profile.bust && profile.waist && profile.hip) {
    const { bust, waist, hip } = profile;
    if (hip - bust >= 5) return "梨形";
    if (bust - hip >= 5) return "倒三角";
    if (bust - waist >= 23 && hip - waist >= 23) return "沙漏形";
    if (waist >= bust - 5 && waist >= hip - 5) return "苹果形";
    return "H 形";
  }
  return pick(SHAPES, seed);
}

function inferSkinTone(profile: UserProfile) {
  const map: Record<string, { tone: string; palette: string }> = {
    "cool-fair": { tone: "冷白调", palette: "冷夏型" },
    "warm-fair": { tone: "暖白调", palette: "暖春型" },
    wheat: { tone: "暖黄调", palette: "暖秋型" },
    deep: { tone: "深冷调", palette: "冷冬型" },
    unsure: { tone: "中性调", palette: "通用型" },
  };
  return map[profile.skinTone ?? "unsure"];
}

function buildReport(profile: UserProfile, seed: number): BodyReport {
  const shape = inferShape(profile, seed);
  const skin = inferSkinTone(profile);
  const bmi = profile.weight / Math.pow(profile.height / 100, 2);
  const bmiTag = bmi < 18.5 ? "偏瘦" : bmi < 24 ? "标准" : bmi < 28 ? "微丰" : "丰满";

  const shapeDesc: Record<string, string> = {
    梨形: "肩宽小于臀宽，下半身更丰满，腰臀差明显",
    苹果形: "上半身较丰满，腰部线条柔和，腿部纤细",
    沙漏形: "肩臀同宽，腰线明显，比例匀称",
    "H 形": "肩腰臀宽度接近，整体线条干净利落",
    倒三角: "肩宽于臀，上半身存在感强，腿部纤细",
  };

  const highlightsMap: Record<string, string[]> = {
    梨形: ["腰线明显", "上半身纤细"],
    苹果形: ["腿型修长", "锁骨好看"],
    沙漏形: ["比例匀称", "腰臀曲线明显"],
    "H 形": ["身形利落", "易穿出极简感"],
    倒三角: ["肩部撑衣架", "腿部线条流畅"],
  };

  const improvementsMap: Record<string, string[]> = {
    梨形: ["弱化臀部宽度", "增加上半身存在感（V 领、垫肩、亮色上衣）"],
    苹果形: ["突出锁骨与腰线", "选择 X 形或 A 字版型"],
    沙漏形: ["保持腰线，避免廓形过大", "贴身或微收腰版型最佳"],
    "H 形": ["营造腰线", "用配饰或腰带制造曲线"],
    倒三角: ["弱化肩部线条", "下半身用 A 字裙、阔腿裤增加平衡"],
  };

  return {
    bodyType: {
      shape,
      description: `${shapeDesc[shape]}（参考身材 ${bmiTag}）`,
      confidence: 0.78 + ((seed % 15) / 100),
    },
    proportion: {
      headBodyRatio: profile.height >= 170 ? "1:7.2" : "1:6.8",
      legTorsoRatio: `腿长占比约 ${50 + (seed % 5)}%`,
      comment: profile.height >= 170 ? "整体比例修长" : "比例匀称，可通过高腰穿搭进一步拉长腿部",
    },
    skinTone: { tone: skin.tone, seasonPalette: skin.palette },
    faceShape: pick(["鹅蛋脸", "圆脸", "方脸", "心形脸", "长脸"], seed + 1),
    highlights: highlightsMap[shape],
    improvements: improvementsMap[shape],
  };
}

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

const SCENE_LABEL: Record<Scene, string> = {
  commute: "通勤",
  date: "约会",
  casual: "休闲",
  vacation: "度假",
  formal: "正式",
};

interface OutfitTemplate {
  emoji: string;
  title: (scene: Scene) => string;
  items: Outfit["items"];
  reasoning: string;
  palette: string[];
}

const TEMPLATES: Record<StylePreference, OutfitTemplate> = {
  french: {
    emoji: "🥐",
    title: (s) => `法式${SCENE_LABEL[s]} Look`,
    items: [
      { category: "top", description: "白色泡泡袖衬衫", color: "白色", material: "棉质" },
      { category: "bottom", description: "高腰直筒蓝色牛仔裤", color: "中蓝", material: "牛仔" },
      { category: "shoes", description: "尖头玛丽珍鞋", color: "黑色" },
      { category: "bag", description: "藤编手提包", color: "原木色" },
      { category: "accessory", description: "金色细链项链 + 复古丝巾" },
    ],
    reasoning:
      "高腰直筒裤拉长腿部线条，弱化下半身宽度；泡泡袖增加肩部存在感平衡梨形身材；玛丽珍鞋呼应法式复古调性；藤编包带来春夏度假气息。",
    palette: ["#FFFFFF", "#4A6FA5", "#8B4513", "#D4AF37"],
  },
  minimal: {
    emoji: "🤍",
    title: (s) => `极简${SCENE_LABEL[s]}方案`,
    items: [
      { category: "top", description: "燕麦色丝光针织背心", color: "燕麦", material: "丝光棉" },
      { category: "outerwear", description: "黑色西装外套（落肩款）", color: "黑色", material: "羊毛混纺" },
      { category: "bottom", description: "微喇黑色西装裤", color: "黑色" },
      { category: "shoes", description: "方头乐福鞋", color: "黑色" },
      { category: "bag", description: "中号软皮托特包", color: "燕麦色" },
    ],
    reasoning:
      "同色系叠搭让整体显高显瘦；落肩西装外套柔化肩线；微喇裤型修饰腿型；乐福鞋兼顾职业感与舒适度。三件套结构在通勤、商务都通用。",
    palette: ["#E6DCC4", "#1A1A1A", "#8B7355"],
  },
  street: {
    emoji: "🧢",
    title: (s) => `街头${SCENE_LABEL[s]} Outfit`,
    items: [
      { category: "top", description: "Oversize 复古印花卫衣", color: "灰白", material: "重磅棉" },
      { category: "bottom", description: "水洗工装阔腿裤", color: "卡其" },
      { category: "shoes", description: "厚底运动鞋", color: "白色" },
      { category: "bag", description: "尼龙单肩斜挎包", color: "黑色" },
      { category: "accessory", description: "棒球帽 + 银色粗链项链" },
    ],
    reasoning:
      "上宽下宽的廓形遮住身材小瑕疵；厚底鞋增加视觉身高；卫衣的复古印花是潮流锚点；阔腿工装显腿细。整体有松弛感不显胖。",
    palette: ["#D8D2C4", "#8C7B5E", "#FFFFFF", "#000000"],
  },
  japanese: {
    emoji: "🌸",
    title: (s) => `日系${SCENE_LABEL[s]}穿搭`,
    items: [
      { category: "dress", description: "碎花茶歇连衣裙（V 领）", color: "奶油底碎花" },
      { category: "outerwear", description: "短款米色针织开衫", color: "米色" },
      { category: "shoes", description: "白色帆布玛丽珍", color: "白色" },
      { category: "bag", description: "藤编小斜挎包", color: "原木色" },
      { category: "accessory", description: "细发带 + 珍珠耳钉" },
    ],
    reasoning:
      "V 领在锁骨留白显瘦；茶歇裙腰线高，下摆 A 字裙摆遮胯；短开衫呼应裙身比例；整体甜而不腻，适合日常约会与拍照。",
    palette: ["#FFF4E6", "#E8C39E", "#FFFFFF"],
  },
  vintage: {
    emoji: "🎞️",
    title: (s) => `复古${SCENE_LABEL[s]}造型`,
    items: [
      { category: "top", description: "棕色 polo 领毛衣", color: "焦糖" },
      { category: "bottom", description: "格纹 A 字半身裙", color: "棕白格" },
      { category: "shoes", description: "切尔西短靴", color: "深棕色" },
      { category: "bag", description: "复古链条包", color: "深棕色" },
      { category: "accessory", description: "金色腕表 + 珍珠耳坠" },
    ],
    reasoning:
      "暖棕色调贴合暖肤色；A 字裙修饰胯部曲线；polo 领提升精致度；短靴拉长腿部比例。复古配色让整体有故事感。",
    palette: ["#8B5A2B", "#D2A679", "#3E2A14"],
  },
  korean: {
    emoji: "📚",
    title: (s) => `韩系${SCENE_LABEL[s]} Look`,
    items: [
      { category: "top", description: "宽松条纹长袖 T", color: "海军蓝白条纹" },
      { category: "bottom", description: "百褶短裙（A 字）", color: "深灰" },
      { category: "shoes", description: "经典小白鞋", color: "白色" },
      { category: "bag", description: "学院风双肩包", color: "黑色" },
      { category: "accessory", description: "细金属框眼镜 + 棉袜" },
    ],
    reasoning:
      "学院条纹元素带来青春感；百褶 A 字裙遮胯显腿细；上松下短的搭配比例显高；适合校园、咖啡馆、看展等休闲场景。",
    palette: ["#1F3A5F", "#FFFFFF", "#3A3A3A"],
  },
  neutral: {
    emoji: "🖤",
    title: (s) => `中性${SCENE_LABEL[s]}穿搭`,
    items: [
      { category: "top", description: "白色基础 T", color: "白色" },
      { category: "outerwear", description: "工装风衬衫外套", color: "军绿" },
      { category: "bottom", description: "宽松直筒牛仔裤", color: "浅蓝" },
      { category: "shoes", description: "马丁靴", color: "黑色" },
      { category: "accessory", description: "皮带 + 简约银戒" },
    ],
    reasoning:
      "宽松版型营造帅气感，弱化曲线；工装外套增加层次；马丁靴增加力量感；适合不喜欢甜美风的女生。",
    palette: ["#FFFFFF", "#5C6B4F", "#2B2B2B"],
  },
  any: {
    emoji: "✨",
    title: (s) => `${SCENE_LABEL[s]}百搭方案`,
    items: [
      { category: "top", description: "象牙白真丝衬衫", color: "象牙白", material: "真丝" },
      { category: "bottom", description: "卡其色直筒西装裤", color: "卡其" },
      { category: "shoes", description: "尖头平底鞋", color: "驼色" },
      { category: "bag", description: "结构感手提包", color: "驼色" },
      { category: "accessory", description: "细金属手镯" },
    ],
    reasoning:
      "中性莫兰迪色显气质；真丝衬衫优雅但不挑场合；西装裤显高显瘦；整体配色高级耐看，适合多种场景。",
    palette: ["#F5EFE0", "#B89A6C", "#3D3D3D"],
  },
};

function pickStyles(selected: StylePreference[]): StylePreference[] {
  if (selected.length === 0 || selected.includes("any")) {
    return ["minimal", "french", "korean"];
  }
  const filled = [...selected];
  const pool: StylePreference[] = ["minimal", "french", "korean", "japanese", "street", "vintage", "neutral"];
  for (const s of pool) {
    if (filled.length >= 3) break;
    if (!filled.includes(s)) filled.push(s);
  }
  return filled.slice(0, 3);
}

export function buildMockResult(
  profile: UserProfile,
  selection: { scene: Scene; styles: StylePreference[] },
  seed: number = Math.floor(Math.random() * 1000)
): AnalyzeResult {
  const report = buildReport(profile, seed);
  const styles = pickStyles(selection.styles);

  const outfits: Outfit[] = styles.map((style, idx) => {
    const tpl = TEMPLATES[style];
    return {
      id: `outfit-${seed}-${idx}`,
      style: STYLE_LABEL[style],
      title: tpl.title(selection.scene),
      items: tpl.items,
      reasoning: tpl.reasoning,
      colorPalette: tpl.palette,
      emoji: tpl.emoji,
    };
  });

  return {
    report,
    outfits,
    generatedAt: new Date().toISOString(),
  };
}

export const STYLE_OPTIONS: { value: StylePreference; label: string }[] = (
  Object.keys(STYLE_LABEL) as StylePreference[]
).map((v) => ({ value: v, label: STYLE_LABEL[v] }));

export const SCENE_OPTIONS: { value: Scene; label: string; sub: string }[] = [
  { value: "commute", label: "通勤", sub: "上班 / 开会" },
  { value: "date", label: "约会", sub: "见面 / 纪念日" },
  { value: "casual", label: "休闲", sub: "周末 / 逛街" },
  { value: "vacation", label: "度假", sub: "旅行 / 海边" },
  { value: "formal", label: "正式", sub: "婚礼 / 面试" },
];

export const ITEM_CATEGORY_LABEL: Record<string, string> = {
  top: "上衣",
  bottom: "下装",
  shoes: "鞋履",
  bag: "包袋",
  accessory: "配饰",
  outerwear: "外套",
  dress: "连衣裙",
};
