"use client";

import { usePathname } from "next/navigation";
import clsx from "clsx";

const STEPS = [
  { path: "/flow/profile", label: "基础信息" },
  { path: "/flow/photo", label: "上传照片" },
  { path: "/flow/scene", label: "场景与风格" },
];

export default function StepBar() {
  const pathname = usePathname();
  const currentIdx = STEPS.findIndex((s) => pathname?.startsWith(s.path));
  const activeIdx = currentIdx === -1 ? 0 : currentIdx;

  return (
    <div className="max-w-2xl mx-auto px-6 pt-2 pb-8">
      <div className="flex items-center justify-between">
        {STEPS.map((step, idx) => (
          <div key={step.path} className="flex-1 flex items-center">
            <div className="flex flex-col items-center flex-1">
              <div
                className={clsx(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition",
                  idx <= activeIdx
                    ? "bg-brand-500 text-white"
                    : "bg-stone-200 text-stone-500"
                )}
              >
                {idx + 1}
              </div>
              <span
                className={clsx(
                  "text-xs mt-2",
                  idx === activeIdx ? "text-brand-700 font-medium" : "text-stone-400"
                )}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={clsx(
                  "h-px flex-1 -mt-5 transition",
                  idx < activeIdx ? "bg-brand-400" : "bg-stone-200"
                )}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
