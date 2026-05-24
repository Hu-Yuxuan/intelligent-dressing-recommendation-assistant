"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, ArrowLeft, RotateCcw } from "lucide-react";
import clsx from "clsx";
import { useFlowStore } from "@/lib/store";
import { compressImage } from "@/lib/image";

const MAX_BYTES = 8 * 1024 * 1024;

export default function PhotoPage() {
  const router = useRouter();
  const { photoDataUrl, setPhoto, profile } = useFlowStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  if (!profile.height && typeof window !== "undefined") {
    if (typeof router !== "undefined") router.replace("/flow/profile");
  }

  function handleFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("请上传图片格式的文件");
    if (file.size > MAX_BYTES) return setError("图片大小不能超过 8 MB");
    compressImage(file, { maxEdge: 1024, quality: 0.85 })
      .then((dataUrl) => setPhoto(dataUrl))
      .catch((e) => setError(e?.message ?? "处理图片失败"));
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  }

  function handleNext() {
    if (!photoDataUrl) return setError("请先上传一张全身照");
    router.push("/flow/scene");
  }

  return (
    <div className="space-y-14 reveal-up">
      {/* Header */}
      <header className="grid grid-cols-12 gap-6 items-end">
        <div className="col-span-12 md:col-span-7">
          <span className="eyebrow">第二章</span>
          <h1 className="text-editorial-lg mt-3">
            一张<span className="font-display-italic">全身照。</span>
          </h1>
        </div>
        <div className="col-span-12 md:col-span-5 text-sm leading-6 text-ink-soft">
          一张正面、安静、光线柔和的全身照即可。
          它只在本次会话的浏览器内存中流转，不会留下任何副本。
        </div>
      </header>

      <div className="rule" />

      {/* 拍摄建议 */}
      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-3">
          <span className="eyebrow">拍摄建议</span>
          <div className="font-display text-2xl mt-2">
            如何<span className="font-display-italic">入镜。</span>
          </div>
        </div>
        <div className="col-span-12 md:col-span-9 grid grid-cols-2 gap-px bg-ink/15">
          {TIPS.map((tip, idx) => (
            <div key={tip.title} className="bg-paper p-5">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="serial-number text-sm">N°0{idx + 1}</span>
                <span className={clsx("eyebrow", tip.tag === "避免" && "text-brick")}>
                  {tip.tag}
                </span>
              </div>
              <div className="font-display text-base">{tip.title}</div>
              <div className="text-xs text-ink-soft mt-1 leading-5">{tip.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="rule" />

      {/* 上传区 */}
      <section>
        <div className="flex items-baseline justify-between mb-5">
          <div className="flex items-baseline gap-3">
            <span className="serial-number text-sm">N°01</span>
            <span className="eyebrow">上传图像</span>
          </div>
          {photoDataUrl && (
            <button
              type="button"
              onClick={() => {
                setPhoto(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="eyebrow inline-flex items-center gap-1.5 hover:text-brick transition-colors"
            >
              <RotateCcw size={12} /> 重新上传
            </button>
          )}
        </div>

        {!photoDataUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            className={clsx(
              "border cursor-pointer transition-all py-20 px-6 flex flex-col items-center text-center bg-paper-deep/40",
              dragOver ? "border-ink bg-paper-deep" : "border-ink/30 hover:border-ink"
            )}
          >
            <div className="text-7xl md:text-8xl font-display text-ink/15 mb-4 leading-none">+</div>
            <div className="font-display text-xl text-ink mb-2">
              <span className="font-display-italic">拖拽</span>或点击上传
            </div>
            <div className="eyebrow">JPG / PNG · 单张不超过 8 MB</div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onInputChange}
            />
          </div>
        ) : (
          <div className="bg-paper-deep/40 border border-ink/15 p-4 md:p-8 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoDataUrl}
              alt="上传的照片"
              className="max-h-[520px] object-contain shadow-[0_6px_24px_rgba(26,22,18,0.18)]"
            />
          </div>
        )}
      </section>

      {error && (
        <div className="text-sm text-brick font-display italic">— {error}</div>
      )}

      <div className="text-xs eyebrow text-ink-soft">
        照片仅在内存中处理 · 不留存于服务器
      </div>

      <div className="rule" />

      <div className="flex items-center justify-between gap-6">
        <button onClick={() => router.push("/flow/profile")} className="btn-ghost">
          <ArrowLeft size={16} strokeWidth={1.5} /> 上一步
        </button>
        <div className="flex items-center gap-6">
          <span className="eyebrow hidden sm:inline">下一步 · 场景</span>
          <button onClick={handleNext} className="btn-primary">
            继续
            <ArrowUpRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}

const TIPS = [
  { tag: "推荐", title: "正面全身入镜", desc: "包含头部到脚部，姿态自然。" },
  { tag: "推荐", title: "柔和的自然光", desc: "白天靠窗，避免强烈阴影。" },
  { tag: "推荐", title: "干净的背景", desc: "纯色或简单背景效果最佳。" },
  { tag: "避免", title: "半身、侧面、暗光", desc: "避免缺脚、侧脸或夜间室内灯光。" },
];
