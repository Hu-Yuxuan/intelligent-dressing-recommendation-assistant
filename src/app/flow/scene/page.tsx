"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import clsx from "clsx";
import { useFlowStore } from "@/lib/store";
import { SCENE_OPTIONS, STYLE_OPTIONS } from "@/lib/mock";
import type { Scene, StylePreference, UserProfile } from "@/lib/types";

export default function ScenePage() {
  const router = useRouter();
  const { scene, styles, setScene, setStyles, setLoading, setError, setResult, setMeta, profile, photoDataUrl } = useFlowStore();
  const [localScene, setLocalScene] = useState<Scene | null>(scene);
  const [localStyles, setLocalStyles] = useState<StylePreference[]>(styles);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function toggleStyle(s: StylePreference) {
    if (s === "any") {
      setLocalStyles(localStyles.includes("any") ? [] : ["any"]);
      return;
    }
    const next = localStyles.filter((x) => x !== "any");
    if (next.includes(s)) {
      setLocalStyles(next.filter((x) => x !== s));
    } else {
      if (next.length >= 3) return;
      setLocalStyles([...next, s]);
    }
  }

  async function handleSubmit() {
    if (!localScene) return setSubmitError("请选择一个场景");
    setScene(localScene);
    setStyles(localStyles);

    setSubmitError(null);
    setSubmitting(true);
    setLoading(true);
    setError(null);

    router.push("/flow/loading");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: profile as UserProfile,
          scene: localScene,
          styles: localStyles,
          hasPhoto: !!photoDataUrl,
          imageDataUrl: photoDataUrl ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? "分析失败");
      }
      setResult(json.data);
      setMeta({ mode: json.mode ?? null, costMs: json.costMs ?? null });
      setLoading(false);
      router.replace("/flow/result");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "未知错误";
      setError(msg);
      setLoading(false);
      router.replace("/flow/scene");
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-stone-800">这次想要什么样的搭配？</h2>
        <p className="text-sm text-stone-500 mt-2">选择场景与风格倾向，我们将为你生成 3 套穿搭</p>
      </div>

      {/* 场景 */}
      <section>
        <h3 className="font-semibold text-stone-700 mb-3">穿搭场景 *</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {SCENE_OPTIONS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setLocalScene(s.value)}
              className={clsx(
                "card p-4 text-left transition",
                localScene === s.value
                  ? "ring-2 ring-brand-500 bg-brand-50"
                  : "hover:ring-1 hover:ring-brand-300"
              )}
            >
              <div className="font-medium text-stone-800">{s.label}</div>
              <div className="text-xs text-stone-500 mt-1">{s.sub}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 风格 */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-stone-700">风格倾向（可选 0–3 个）</h3>
          <span className="text-xs text-stone-400">
            {localStyles.length}/3 已选
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {STYLE_OPTIONS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => toggleStyle(s.value)}
              className={clsx("chip", localStyles.includes(s.value) && "chip-active")}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-stone-400 mt-3">
          不选或选择"自由风格"，AI 将自由发挥推荐最经典的 3 种风格
        </p>
      </section>

      {submitError && <p className="text-sm text-red-500">{submitError}</p>}

      <div className="pt-4 flex items-center justify-between">
        <button onClick={() => router.push("/flow/photo")} className="btn-ghost" disabled={submitting}>
          <ArrowLeft size={16} /> 上一步
        </button>
        <button onClick={handleSubmit} className="btn-primary" disabled={submitting}>
          {submitting ? "生成中..." : "开始 AI 分析"}
          <Sparkles size={16} />
        </button>
      </div>
    </div>
  );
}
