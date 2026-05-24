"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFlowStore } from "@/lib/store";

const STEPS = [
  "正在识别体型与身材比例...",
  "正在分析肤色与色彩季型...",
  "正在生成个人形象报告...",
  "正在匹配穿搭知识库...",
  "正在生成 3 套搭配方案...",
  "正在校对单品与配色...",
];

export default function LoadingPage() {
  const router = useRouter();
  const { loading, result, error } = useFlowStore();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setStepIdx((i) => (i < STEPS.length - 1 ? i + 1 : i));
    }, 6000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!loading && result) {
      router.replace("/flow/result");
    }
    if (error) {
      router.replace("/flow/scene");
    }
  }, [loading, result, error, router]);

  return (
    <div className="py-20 text-center max-w-md mx-auto">
      <div className="relative w-20 h-20 mx-auto mb-8">
        <div className="absolute inset-0 rounded-full border-4 border-brand-100" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-500 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center text-2xl">✨</div>
      </div>

      <h2 className="text-xl font-bold text-stone-800">AI 正在为你定制穿搭...</h2>
      <p className="text-sm text-stone-500 mt-3">{STEPS[stepIdx]}</p>
      <p className="text-xs text-stone-400 mt-2">真实模型分析约需 30-60 秒，请耐心等待</p>

      <div className="mt-8 space-y-2 text-left">
        {STEPS.map((s, idx) => (
          <div
            key={s}
            className={`text-xs flex items-center gap-2 transition ${
              idx <= stepIdx ? "text-stone-700" : "text-stone-300"
            }`}
          >
            <span>{idx < stepIdx ? "✓" : idx === stepIdx ? "•" : "○"}</span>
            <span>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
