"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RefreshCw, Star, Home, Share2 } from "lucide-react";
import clsx from "clsx";
import { useFlowStore } from "@/lib/store";
import { ITEM_CATEGORY_LABEL } from "@/lib/mock";
import type { Outfit, UserProfile } from "@/lib/types";

export default function ResultPage() {
  const router = useRouter();
  const { result, profile, scene, styles, setResult, setLoading, setMeta, photoDataUrl, mode, costMs } =
    useFlowStore();
  const [activeIdx, setActiveIdx] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [overall, setOverall] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!result) {
      router.replace("/flow/profile");
    }
  }, [result, router]);

  if (!result) return null;

  async function regenerate() {
    if (!scene || !profile.height) return;
    setRefreshing(true);
    setLoading(true);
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
      }
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }

  const active = result.outfits[activeIdx];

  return (
    <div className="space-y-8">
      {mode && (
        <div className="flex items-center gap-2 text-xs">
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border",
              mode === "real"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-stone-100 text-stone-600 border-stone-200"
            )}
          >
            {mode === "real" ? "🤖 GLM 真实模型" : "🧪 Mock 模式"}
            {costMs ? ` · ${(costMs / 1000).toFixed(1)}s` : ""}
          </span>
        </div>
      )}

      {/* 形象报告 */}
      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-stone-800">个人形象报告</h2>
          <span className="text-xs text-stone-400">
            置信度 {(result.report.bodyType.confidence * 100).toFixed(0)}%
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <ReportCard label="体型分类" value={result.report.bodyType.shape} sub={result.report.bodyType.description} />
          <ReportCard label="比例评估" value={result.report.proportion.legTorsoRatio} sub={result.report.proportion.comment} />
          <ReportCard label="肤色色彩" value={result.report.skinTone.tone} sub={`色彩季型：${result.report.skinTone.seasonPalette}`} />
          <ReportCard label="脸型" value={result.report.faceShape} sub="（基于上传照片识别）" />
        </div>

        <div className="mt-5 grid sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-100">
            <div className="text-xs text-emerald-700 font-medium mb-2">✨ 你的优势</div>
            <ul className="text-sm text-emerald-900 space-y-1">
              {result.report.highlights.map((h) => (
                <li key={h}>· {h}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-amber-50 p-4 border border-amber-100">
            <div className="text-xs text-amber-700 font-medium mb-2">💡 穿搭重点</div>
            <ul className="text-sm text-amber-900 space-y-1">
              {result.report.improvements.map((h) => (
                <li key={h}>· {h}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 搭配 Tab */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-stone-800">为你定制的 3 套搭配</h2>
          <button
            onClick={regenerate}
            disabled={refreshing}
            className="text-sm text-brand-600 hover:text-brand-700 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "生成中..." : "换一批"}
          </button>
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {result.outfits.map((o, idx) => (
            <button
              key={o.id}
              onClick={() => setActiveIdx(idx)}
              className={clsx(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition",
                idx === activeIdx
                  ? "bg-brand-500 text-white shadow-sm"
                  : "bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-brand-300"
              )}
            >
              <span className="mr-1">{o.emoji}</span>
              {o.style}
            </button>
          ))}
        </div>

        <OutfitCard
          outfit={active}
          rating={ratings[active.id] ?? 0}
          onRate={(v) => setRatings({ ...ratings, [active.id]: v })}
        />
      </section>

      {/* 整体评价 */}
      <section className="card p-6">
        <h3 className="font-semibold text-stone-800 mb-3">整体满意度</h3>
        <p className="text-sm text-stone-500 mb-4">你的反馈将帮助我们优化推荐质量</p>
        <StarRating value={overall} onChange={setOverall} large />
        {overall > 0 && (
          <p className="mt-3 text-sm text-brand-600">
            感谢你的 {overall} 星反馈！{overall >= 4 ? "我们会继续努力 ✨" : "我们会持续改进算法"}
          </p>
        )}
      </section>

      {/* 操作 */}
      <section className="flex flex-wrap gap-3 pt-2">
        <Link href="/" className="btn-ghost">
          <Home size={16} /> 返回首页
        </Link>
        <button
          className="btn-ghost"
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href);
            alert("结果链接已复制（Demo 不支持持久化）");
          }}
        >
          <Share2 size={16} /> 分享
        </button>
        <Link href="/flow/scene" className="btn-primary ml-auto">
          换个场景重新生成
        </Link>
      </section>
    </div>
  );
}

function ReportCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-4 border border-stone-100">
      <div className="text-xs text-stone-500 mb-1">{label}</div>
      <div className="text-lg font-semibold text-stone-800">{value}</div>
      <div className="text-xs text-stone-500 mt-1">{sub}</div>
    </div>
  );
}

function OutfitCard({
  outfit,
  rating,
  onRate,
}: {
  outfit: Outfit;
  rating: number;
  onRate: (v: number) => void;
}) {
  return (
    <div className="card p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs text-brand-600 font-medium mb-1">
            {outfit.emoji} {outfit.style}
          </div>
          <h3 className="text-xl font-bold text-stone-800">{outfit.title}</h3>
        </div>
        <ColorPalette colors={outfit.colorPalette} />
      </div>

      <ul className="space-y-2.5">
        {outfit.items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-3 text-sm">
            <span className="shrink-0 w-14 text-xs text-stone-500 mt-0.5">
              {ITEM_CATEGORY_LABEL[item.category] ?? item.category}
            </span>
            <span className="text-stone-800">
              {item.description}
              {(item.color || item.material) && (
                <span className="ml-2 text-xs text-stone-400">
                  {item.color ? `· ${item.color}` : ""}
                  {item.material ? ` · ${item.material}` : ""}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="rounded-xl bg-brand-50/60 p-4 border border-brand-100">
        <div className="text-xs text-brand-700 font-medium mb-1.5">💭 推荐理由</div>
        <p className="text-sm text-stone-700 leading-6">{outfit.reasoning}</p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-stone-100">
        <span className="text-sm text-stone-500">这套搭配怎么样？</span>
        <StarRating value={rating} onChange={onRate} />
      </div>
    </div>
  );
}

function ColorPalette({ colors }: { colors: string[] }) {
  return (
    <div className="flex -space-x-1">
      {colors.map((c, idx) => (
        <div
          key={idx}
          className="w-7 h-7 rounded-full ring-2 ring-white shadow-sm"
          style={{ backgroundColor: c }}
          title={c}
        />
      ))}
    </div>
  );
}

function StarRating({
  value,
  onChange,
  large,
}: {
  value: number;
  onChange: (v: number) => void;
  large?: boolean;
}) {
  const size = large ? 24 : 18;
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          className="text-stone-300 hover:text-amber-400 transition"
        >
          <Star
            size={size}
            className={clsx(i <= value && "fill-amber-400 text-amber-400")}
          />
        </button>
      ))}
    </div>
  );
}
