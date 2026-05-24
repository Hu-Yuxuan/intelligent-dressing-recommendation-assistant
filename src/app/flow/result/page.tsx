"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RefreshCw, Share2, ArrowLeft, ArrowUpRight } from "lucide-react";
import clsx from "clsx";
import { useFlowStore, type TryOnState } from "@/lib/store";
import { ITEM_CATEGORY_LABEL } from "@/lib/uiLabels";
import type { Outfit, UserProfile } from "@/lib/types";

export default function ResultPage() {
  const router = useRouter();
  const {
    result,
    profile,
    scene,
    styles,
    setResult,
    setLoading,
    setMeta,
    photoDataUrl,
    mode,
    costMs,
    tryOnImages,
    setTryOn,
    resetTryOn,
  } = useFlowStore();
  const [activeIdx, setActiveIdx] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [overall, setOverall] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!result) router.replace("/flow/profile");
  }, [result, router]);

  // 自动并发触发 3 套搭配的虚拟试穿生成
  useEffect(() => {
    if (!result?.outfits || !photoDataUrl) return;
    result.outfits.forEach((outfit) => {
      // 已经在生成中或已完成，跳过
      const existing = tryOnImages[outfit.id];
      if (existing && existing.status !== "error") return;

      setTryOn(outfit.id, { status: "loading" });
      fetch("/api/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outfitId: outfit.id,
          outfit,
          imageDataUrl: photoDataUrl,
        }),
      })
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok || !j.ok) throw new Error(j.error ?? "试穿生成失败");
          setTryOn(outfit.id, { status: "done", url: j.url });
        })
        .catch((e: Error) => {
          setTryOn(outfit.id, { status: "error", error: e.message });
        });
    });
    // 仅依赖 result.generatedAt 与 photo 防止 setTryOn 引发循环
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.generatedAt, photoDataUrl]);

  function retryTryOn(outfit: Outfit) {
    if (!photoDataUrl) return;
    setTryOn(outfit.id, { status: "loading" });
    fetch("/api/tryon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        outfitId: outfit.id,
        outfit,
        imageDataUrl: photoDataUrl,
      }),
    })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok || !j.ok) throw new Error(j.error ?? "试穿生成失败");
        setTryOn(outfit.id, { status: "done", url: j.url });
      })
      .catch((e: Error) => {
        setTryOn(outfit.id, { status: "error", error: e.message });
      });
  }

  if (!result) return null;

  async function regenerate() {
    if (!scene || !profile.height) return;
    setRefreshing(true);
    setLoading(true);
    resetTryOn();
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: profile as UserProfile,
          scene,
          styles,
          hasPhoto: !!photoDataUrl,
          imageDataUrl: photoDataUrl ?? undefined,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setResult(json.data);
        setMeta({ mode: json.mode ?? null, costMs: json.costMs ?? null });
        setActiveIdx(0);
      }
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }

  const r = result.report;
  const active = result.outfits[activeIdx];

  return (
    <div className="px-6 md:px-12 max-w-6xl mx-auto reveal-up">
      {/* === Issue 报头 === */}
      <div className="rule-thick draw-line mb-6" />
      <div className="flex items-end justify-between mb-12 md:mb-20">
        <div>
          <div className="eyebrow mb-2">本期 · 你的个人图谱</div>
          <h1 className="text-editorial-lg">
            <span className="font-display-italic">阅读</span>过的肖像。
          </h1>
        </div>
        <div className="hidden md:flex flex-col items-end gap-1">
          <span className="eyebrow">{mode === "real" ? "由 GLM 撰写" : "Mock 模拟撰写"}</span>
          {costMs && (
            <span className="serial-number text-2xl">
              {(costMs / 1000).toFixed(1)} 秒
            </span>
          )}
        </div>
      </div>

      {/* === 个人形象报告（杂志封面式开场）=== */}
      <section className="grid grid-cols-12 gap-6 md:gap-10 pb-20">
        {/* 左侧：体型大字 */}
        <div className="col-span-12 md:col-span-5">
          <span className="eyebrow">体型阅读</span>
          <div className="text-[5rem] md:text-[7rem] font-display leading-none mt-3 mb-4">
            <span className="font-display-italic">{r.bodyType.shape}</span>
          </div>
          <p className="text-sm text-ink-soft leading-6 max-w-sm">{r.bodyType.description}</p>
          <div className="mt-6 flex items-center gap-3">
            <div className="h-1 w-24 bg-ink/15 relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-ink"
                style={{ width: `${r.bodyType.confidence * 100}%` }}
              />
            </div>
            <span className="eyebrow">
              置信度 {(r.bodyType.confidence * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        {/* 右侧：四个字段 */}
        <div className="col-span-12 md:col-span-7 grid grid-cols-2 gap-px bg-ink/15">
          <ReportCell index="01" label="比例" value={r.proportion.legTorsoRatio} sub={r.proportion.comment} />
          <ReportCell index="02" label="头身比" value={r.proportion.headBodyRatio} sub="头身比例参考" />
          <ReportCell index="03" label="肤色色彩" value={r.skinTone.tone} sub={`色彩季型：${r.skinTone.seasonPalette}`} />
          <ReportCell index="04" label="脸型" value={r.faceShape} sub="基于上传照片识别" />
        </div>
      </section>

      {/* === 优势 + 改进点（两栏书页式）=== */}
      <div className="rule mb-12" />
      <section className="grid grid-cols-12 gap-6 md:gap-10 pb-20">
        <div className="col-span-12 md:col-span-3">
          <span className="eyebrow">解读</span>
          <h2 className="text-editorial-md mt-3">
            优势所在，
            <br />
            <span className="font-display-italic">可待打磨。</span>
          </h2>
        </div>
        <div className="col-span-12 md:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-px bg-ink/15">
          <div className="bg-paper p-6 md:p-8">
            <div className="flex items-baseline gap-3 mb-5">
              <span className="serial-number text-sm">N°01</span>
              <span className="eyebrow">你的优势</span>
            </div>
            <ul className="space-y-3">
              {r.highlights.map((h, idx) => (
                <li key={h} className="flex gap-4 text-sm leading-6">
                  <span className="serial-number text-sm shrink-0">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="text-ink">{h}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-paper p-6 md:p-8">
            <div className="flex items-baseline gap-3 mb-5">
              <span className="serial-number text-sm">N°02</span>
              <span className="eyebrow text-brick">穿搭重点</span>
            </div>
            <ul className="space-y-3">
              {r.improvements.map((h, idx) => (
                <li key={h} className="flex gap-4 text-sm leading-6">
                  <span className="serial-number text-sm shrink-0">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="text-ink">{h}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="rule-thick mb-12" />

      {/* === Looks 标题 + 切换 === */}
      <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <span className="eyebrow">三套搭配 · 为这次场景</span>
          <h2 className="text-editorial-lg mt-3">
            三种<span className="font-display-italic">提议。</span>
          </h2>
        </div>
        <button
          onClick={regenerate}
          disabled={refreshing}
          className="btn-ghost self-start md:self-auto"
        >
          <RefreshCw size={14} strokeWidth={1.5} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "生成中" : "换一批"}
        </button>
      </section>

      {/* Tab 切换 */}
      <div className="grid grid-cols-3 gap-px bg-ink/15 mb-10">
        {result.outfits.map((o, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={o.id}
              onClick={() => setActiveIdx(idx)}
              className={clsx(
                "p-4 md:p-6 text-left transition-colors",
                active ? "bg-ink text-paper" : "bg-paper hover:bg-paper-deep"
              )}
            >
              <div className="flex items-baseline justify-between mb-3">
                <span className={clsx("serial-number text-sm", active && "text-paper/60")}>
                  搭配 N°0{idx + 1}
                </span>
                <span className={clsx("text-xl", active && "opacity-70")}>{o.emoji}</span>
              </div>
              <div className={clsx("font-display text-base md:text-lg leading-tight", active && "text-paper")}>
                {o.style}
              </div>
            </button>
          );
        })}
      </div>

      {/* === Active Outfit ：杂志大版式 === */}
      <OutfitSpread
        outfit={active}
        photoUrl={photoDataUrl}
        rating={ratings[active.id] ?? 0}
        onRate={(v) => setRatings({ ...ratings, [active.id]: v })}
        tryOn={tryOnImages[active.id]}
        onRetryTryOn={() => retryTryOn(active)}
      />

      <div className="rule-thick mt-20 mb-12" />

      {/* === 参考的穿搭法则（来自知识库）=== */}
      {result.knowledge && result.knowledge.length > 0 && (
        <>
          <section className="grid grid-cols-12 gap-6 md:gap-10 pb-16">
            <div className="col-span-12 md:col-span-3">
              <span className="eyebrow">本期所引</span>
              <h2 className="text-editorial-md mt-3">
                参考的<span className="font-display-italic">穿搭法则。</span>
              </h2>
              <p className="text-xs text-ink-soft mt-3 leading-5">
                以下规则源自知识库，
                <br />
                由 AI 阅读你的肖像后挑选。
              </p>
            </div>
            <div className="col-span-12 md:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-px bg-ink/15">
              {result.knowledge.map((k, idx) => (
                <article key={k.id} className="bg-paper p-5 md:p-6">
                  <div className="flex items-baseline justify-between gap-3 mb-3">
                    <span className="serial-number text-sm">N°{String(idx + 1).padStart(2, "0")}</span>
                    <span className="eyebrow text-[0.65rem]">{categoryLabel(k.category)}</span>
                  </div>
                  <div className="font-display text-base md:text-lg leading-snug mb-2">
                    {k.rule}
                  </div>
                  <div className="text-xs text-ink-soft leading-5">{k.reasoning}</div>
                </article>
              ))}
            </div>
          </section>
          <div className="rule-thick mb-12" />
        </>
      )}

      {/* === 整体满意度 === */}
      <section className="grid grid-cols-12 gap-6 pb-16">
        <div className="col-span-12 md:col-span-5">
          <span className="eyebrow">你的反馈</span>
          <h2 className="text-editorial-md mt-3">
            这一期，
            <br />
            <span className="font-display-italic">合你意吗？</span>
          </h2>
        </div>
        <div className="col-span-12 md:col-span-7">
          <p className="text-sm text-ink-soft leading-6 mb-6 max-w-md">
            你的反馈是我们的下一份初稿。它将塑造之后所有推荐的眼光。
          </p>
          <RuleRating value={overall} onChange={setOverall} />
          {overall > 0 && (
            <div className="mt-4 font-display italic text-base">
              {overall >= 4 ? "感谢你 — 我们将继续。" : "已收到 — 我们会继续打磨。"}
            </div>
          )}
        </div>
      </section>

      <div className="rule mb-8" />

      {/* === 操作 === */}
      <section className="flex flex-wrap items-center justify-between gap-4 pb-12">
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="btn-ghost">
            <ArrowLeft size={14} strokeWidth={1.5} /> 回到首页
          </Link>
          <button
            className="btn-ghost"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              alert("链接已复制（Demo · 暂不持久化）");
            }}
          >
            <Share2 size={14} strokeWidth={1.5} /> 分享
          </button>
        </div>
        <Link href="/flow/scene" className="btn-primary">
          换个场景
          <ArrowUpRight size={16} strokeWidth={1.5} />
        </Link>
      </section>
    </div>
  );
}

/* ---------------- 子组件 ---------------- */

function categoryLabel(c: string): string {
  const map: Record<string, string> = {
    body: "体型适配",
    color: "配色法则",
    scene: "场景适配",
    combo: "组合规则",
    "anti-pattern": "穿搭禁忌",
    proportion: "比例规则",
    material: "材质规则",
  };
  return map[c] ?? c;
}

function ReportCell({
  index,
  label,
  value,
  sub,
}: {
  index: string;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="bg-paper p-5 md:p-7">
      <div className="flex items-baseline gap-3 mb-3">
        <span className="serial-number text-sm">N°{index}</span>
        <span className="eyebrow">{label}</span>
      </div>
      <div className="font-display text-2xl md:text-3xl leading-tight mb-2">
        <span className="font-display-italic">{value}</span>
      </div>
      <div className="text-xs text-ink-soft leading-5">{sub}</div>
    </div>
  );
}

function OutfitSpread({
  outfit,
  photoUrl,
  rating,
  onRate,
  tryOn,
  onRetryTryOn,
}: {
  outfit: Outfit;
  photoUrl: string | null;
  rating: number;
  onRate: (v: number) => void;
  tryOn?: TryOnState;
  onRetryTryOn?: () => void;
}) {
  const tryOnStatus = tryOn?.status ?? "idle";
  return (
    <article className="grid grid-cols-12 gap-6 md:gap-10">
      {/* 左：原照缩略 + 试穿大图 + 配色 */}
      <div className="col-span-12 md:col-span-5">
        {photoUrl ? (
          <div className="bg-paper-deep border border-ink/15 p-3">
            {/* 原照缩略图 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl}
              alt="Reference"
              className="w-full max-h-[140px] object-contain opacity-90"
            />
            <div className="mt-2 mb-3 eyebrow text-center">参考肖像 · 原图</div>

            {/* 分隔线 */}
            <div className="h-px bg-ink/15 mb-3" />

            {/* 试穿生成区 */}
            <div className="relative bg-paper border border-ink/10 aspect-[3/4] flex items-center justify-center overflow-hidden">
              {tryOnStatus === "done" && tryOn?.url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tryOn.url}
                    alt="AI Try-On"
                    className="w-full h-full object-contain shadow-[0_6px_24px_rgba(26,22,18,0.18)] animate-fade-in"
                  />
                </>
              ) : tryOnStatus === "error" ? (
                <div className="text-center px-6">
                  <div className="eyebrow text-brick mb-3">生成失败</div>
                  <div className="text-xs text-ink-soft leading-5 mb-4">
                    {tryOn?.error ?? "试穿图未能生成"}
                  </div>
                  <button onClick={onRetryTryOn} className="btn-ghost text-xs">
                    <RefreshCw size={12} strokeWidth={1.5} /> 重试
                  </button>
                </div>
              ) : (
                <div className="text-center px-6 animate-pulse">
                  <div className="serial-number text-3xl mb-4 opacity-40">N°{outfit.emoji}</div>
                  <div className="eyebrow mb-2">AI 试穿生成中</div>
                  <div className="text-[0.7rem] text-ink-soft leading-5">
                    正以你的肖像与本套搭配
                    <br />
                    合成试穿效果，请稍候…
                  </div>
                </div>
              )}
            </div>
            <div className="mt-3 eyebrow text-center">
              {tryOnStatus === "done" ? "AI 试穿 · 仅供参考" : "AI 试穿"}
            </div>
          </div>
        ) : (
          <div className="bg-paper-deep border border-ink/15 aspect-[3/4] flex items-center justify-center">
            <span className="text-9xl font-display font-display-italic opacity-15">A</span>
          </div>
        )}

        <div className="mt-8">
          <span className="eyebrow">配色</span>
          <div className="flex gap-px mt-3 h-12 bg-ink/15">
            {outfit.colorPalette.map((c, idx) => (
              <div
                key={idx}
                className="flex-1 transition-transform hover:scale-y-110 origin-bottom"
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 右：内容 */}
      <div className="col-span-12 md:col-span-7">
        <div className="flex items-baseline gap-3 mb-3">
          <span className="serial-number text-sm">{outfit.emoji}</span>
          <span className="eyebrow">{outfit.style}</span>
        </div>
        <h3 className="text-editorial-lg mb-8">
          <span className="font-display-italic">「{outfit.title}」</span>
        </h3>

        {/* 单品清单 */}
        <div className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <span className="serial-number text-sm">N°01</span>
            <span className="eyebrow">单品清单</span>
          </div>
          <div className="border-t border-ink/20">
            {outfit.items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-3 py-4 border-b border-ink/12 items-baseline"
              >
                <span className="col-span-3 md:col-span-2 eyebrow">
                  {ITEM_CATEGORY_LABEL[item.category] ?? item.category}
                </span>
                <span className="col-span-6 md:col-span-7 font-display text-base md:text-lg leading-tight">
                  {item.description}
                </span>
                <span className="col-span-3 text-xs text-ink-soft text-right">
                  {item.color}
                  {item.material && <span className="block opacity-60">{item.material}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 推荐理由 */}
        <div>
          <div className="flex items-baseline gap-3 mb-4">
            <span className="serial-number text-sm">N°02</span>
            <span className="eyebrow">推荐理由</span>
          </div>
          <p className="font-display text-lg md:text-xl leading-relaxed text-ink">
            <span className="float-left text-6xl md:text-7xl font-display-italic leading-none mr-3 -mt-1 text-brick">
              {outfit.reasoning.charAt(0)}
            </span>
            {outfit.reasoning.slice(1)}
          </p>
        </div>

        {/* 评分 */}
        <div className="mt-12 pt-6 border-t border-ink/15 flex items-center justify-between">
          <span className="eyebrow">为这套搭配打分</span>
          <RuleRating value={rating} onChange={onRate} small />
        </div>
      </div>
    </article>
  );
}

function RuleRating({
  value,
  onChange,
  small,
}: {
  value: number;
  onChange: (v: number) => void;
  small?: boolean;
}) {
  return (
    <div className={clsx("flex items-center", small ? "gap-1.5" : "gap-2")}>
      {[1, 2, 3, 4, 5].map((i) => {
        const active = i <= value;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i)}
            className={clsx(
              "transition-all duration-200 group",
              small ? "px-1.5" : "px-2"
            )}
            aria-label={`${i} 分`}
          >
            <div
              className={clsx(
                "transition-all",
                small ? "h-px w-7" : "h-px w-12",
                active ? "bg-brick" : "bg-ink/20 group-hover:bg-ink/50"
              )}
              style={active ? { height: small ? "2px" : "3px" } : undefined}
            />
            <div
              className={clsx(
                "text-center mt-1 font-display",
                small ? "text-xs" : "text-sm",
                active ? "text-brick" : "text-ink/40"
              )}
            >
              {i}
            </div>
          </button>
        );
      })}
    </div>
  );
}
