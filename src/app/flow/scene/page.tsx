"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import clsx from "clsx";
import { useFlowStore } from "@/lib/store";
import { SCENE_OPTIONS, STYLE_OPTIONS } from "@/lib/uiLabels";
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
    <div className="space-y-14 reveal-up">
      {/* Header */}
      <header className="grid grid-cols-12 gap-6 items-end">
        <div className="col-span-12 md:col-span-7">
          <span className="eyebrow">第三章</span>
          <h1 className="text-editorial-lg mt-3">
            场景与<span className="font-display-italic">心境。</span>
          </h1>
        </div>
        <div className="col-span-12 md:col-span-5 text-sm leading-6 text-ink-soft">
          告诉我们这次出场的舞台，以及你心仪的风格倾向。
          也可把眼光交给我们。
        </div>
      </header>

      <div className="rule" />

      {/* 场景 */}
      <section>
        <div className="flex items-baseline justify-between mb-5">
          <div className="flex items-baseline gap-3">
            <span className="serial-number text-sm">N°01</span>
            <span className="eyebrow">
              场景 <span className="text-brick">*</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-px bg-ink/15">
          {SCENE_OPTIONS.map((s, idx) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setLocalScene(s.value)}
              className={clsx(
                "p-5 text-left transition-colors",
                localScene === s.value
                  ? "bg-ink text-paper"
                  : "bg-paper hover:bg-paper-deep"
              )}
            >
              <div className="flex items-baseline justify-between mb-3">
                <span
                  className={clsx(
                    "serial-number text-sm",
                    localScene === s.value ? "text-paper/60" : ""
                  )}
                >
                  N°0{idx + 1}
                </span>
              </div>
              <div className="text-xl md:text-2xl font-display">{s.label}</div>
              <div
                className={clsx(
                  "eyebrow mt-2",
                  localScene === s.value ? "text-paper/70" : ""
                )}
              >
                {s.sub}
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="rule" />

      {/* 风格 */}
      <section>
        <div className="flex items-baseline justify-between mb-5">
          <div className="flex items-baseline gap-3">
            <span className="serial-number text-sm">N°02</span>
            <span className="eyebrow">风格倾向 · 可选</span>
          </div>
          <span className="eyebrow">{localStyles.length} / 3</span>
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
        <p className="text-xs text-ink-soft mt-4 leading-5 max-w-xl">
          留白或选择 <span className="font-display-italic">自由风格</span>，
          模型将自由挑选三种最契合你的经典风格。
        </p>
      </section>

      {submitError && (
        <div className="text-sm text-brick font-display italic">— {submitError}</div>
      )}

      <div className="rule" />

      <div className="flex items-center justify-between gap-6">
        <button onClick={() => router.push("/flow/photo")} className="btn-ghost" disabled={submitting}>
          <ArrowLeft size={16} strokeWidth={1.5} /> 上一步
        </button>
        <div className="flex items-center gap-6">
          <span className="eyebrow hidden sm:inline">
            {submitting ? "正在生成 …" : "开始生成 · 三套搭配"}
          </span>
          <button onClick={handleSubmit} className="btn-primary" disabled={submitting}>
            {submitting ? "生成中" : "开始生成"}
            <ArrowUpRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
