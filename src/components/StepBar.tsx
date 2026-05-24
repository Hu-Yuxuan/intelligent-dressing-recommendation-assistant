"use client";

import { usePathname } from "next/navigation";
import clsx from "clsx";

const STEPS = [
  { path: "/flow/profile", label: "肖像", caption: "关于你" },
  { path: "/flow/photo", label: "图像", caption: "全身照" },
  { path: "/flow/scene", label: "场景", caption: "心境与风格" },
];

export default function StepBar() {
  const pathname = usePathname();
  const currentIdx = STEPS.findIndex((s) => pathname?.startsWith(s.path));
  const activeIdx = currentIdx === -1 ? 0 : currentIdx;

  return (
    <div className="max-w-4xl mx-auto px-6 md:px-12 pt-4 pb-12">
      <div className="grid grid-cols-3 gap-px bg-ink/15">
        {STEPS.map((step, idx) => {
          const active = idx === activeIdx;
          const done = idx < activeIdx;
          return (
            <div
              key={step.path}
              className={clsx(
                "bg-paper px-5 py-4 transition-colors",
                active && "bg-ink text-paper"
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={clsx(
                    "serial-number text-xl",
                    active ? "text-paper/70" : done ? "text-ink" : "text-muted"
                  )}
                >
                  N°0{idx + 1}
                </span>
                <span
                  className={clsx(
                    "eyebrow",
                    active ? "text-paper" : done ? "text-ink" : "text-muted"
                  )}
                >
                  {step.caption}
                </span>
              </div>
              <div
                className={clsx(
                  "mt-2 text-lg font-display",
                  active ? "text-paper" : "text-ink"
                )}
              >
                <span className={done && !active ? "line-through opacity-50" : ""}>{step.label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
