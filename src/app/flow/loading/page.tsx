"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFlowStore } from "@/lib/store";

const STEPS = [
  "正在阅读体型与身材比例",
  "正在感知肤色与色彩季型",
  "正在撰写个人形象报告",
  "正在翻阅穿搭知识库",
  "正在生成三套搭配方案",
  "正在校对单品与配色",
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
    if (!loading && result) router.replace("/flow/result");
    if (error) router.replace("/flow/scene");
  }, [loading, result, error, router]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 md:px-12 max-w-3xl mx-auto py-12">
      {/* 大字 N 旋转 */}
      <div className="relative w-44 h-44 mb-12">
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="text-[10rem] font-display italic leading-none spin-slow select-none"
            style={{ color: "rgb(var(--ink) / 0.08)" }}
          >
            N
          </span>
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-brick pulse-soft" />
        </div>
      </div>

      <span className="eyebrow mb-3">正在为你撰写</span>
      <h2 className="text-editorial-md text-center">
        阅读你的<span className="font-display-italic">图像，</span>
        <br />
        撰写你的<span className="font-display-italic">穿搭。</span>
      </h2>

      <div className="mt-4 eyebrow text-ink-soft">
        约 60 – 120 秒
      </div>

      {/* 步骤清单 */}
      <div className="mt-16 w-full max-w-md space-y-3">
        {STEPS.map((s, idx) => {
          const done = idx < stepIdx;
          const active = idx === stepIdx;
          return (
            <div
              key={s}
              className="grid grid-cols-12 gap-3 items-baseline transition-opacity duration-500"
              style={{ opacity: idx <= stepIdx ? 1 : 0.25 }}
            >
              <span className="col-span-1 serial-number text-xs">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <div className="col-span-9">
                <div className="font-display text-base">
                  {active ? (
                    <span className="font-display-italic">{s} …</span>
                  ) : (
                    s
                  )}
                </div>
              </div>
              <div className="col-span-2 text-right">
                <span className="eyebrow">
                  {done ? "已完成" : active ? "·" : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
