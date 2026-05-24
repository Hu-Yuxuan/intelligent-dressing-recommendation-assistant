"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight, ArrowLeft, Upload, RotateCcw, ShieldCheck, Camera } from "lucide-react";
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

  // 如果跳过基础信息直接来这里，回到第一步
  if (!profile.height && typeof window !== "undefined") {
    if (typeof router !== "undefined") router.replace("/flow/profile");
  }

  function handleFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      return setError("请上传图片格式的文件");
    }
    if (file.size > MAX_BYTES) {
      return setError("图片大小不能超过 8MB");
    }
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
    if (!photoDataUrl) {
      return setError("请先上传一张全身照");
    }
    router.push("/flow/scene");
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-stone-800">上传你的全身照</h2>
        <p className="text-sm text-stone-500 mt-2">用于分析体型、肤色与身材比例</p>
      </div>

      {/* 拍摄引导 */}
      <div className="card p-5 bg-brand-50/50 border border-brand-100">
        <div className="flex items-center gap-2 text-brand-700 font-medium mb-3">
          <Camera size={18} /> 拍摄建议
        </div>
        <ul className="text-sm text-stone-600 space-y-1.5 list-disc pl-5">
          <li>正面全身入镜，包含头部到脚部</li>
          <li>距离镜头 1.5–2 米，光线充足（白天靠窗最佳）</li>
          <li>纯色背景效果最好，避免复杂背景</li>
          <li>建议穿基础款服装（紧身衣或日常装均可）</li>
        </ul>
      </div>

      {/* 上传区 */}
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
            "card border-2 border-dashed cursor-pointer transition py-16 px-6 flex flex-col items-center text-center",
            dragOver ? "border-brand-500 bg-brand-50" : "border-stone-300 hover:border-brand-400"
          )}
        >
          <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center mb-4">
            <Upload size={20} />
          </div>
          <p className="font-medium text-stone-700">点击上传 或 拖拽图片到此</p>
          <p className="text-xs text-stone-400 mt-2">支持 JPG / PNG，单张不超过 8MB</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onInputChange}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card p-3 flex justify-center bg-stone-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoDataUrl}
              alt="上传的照片"
              className="max-h-[480px] rounded-xl object-contain"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setPhoto(null);
              if (fileRef.current) fileRef.current.value = "";
            }}
            className="text-sm text-stone-500 hover:text-brand-600 inline-flex items-center gap-1.5"
          >
            <RotateCcw size={14} /> 重新上传
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* 隐私提示 */}
      <div className="text-xs text-stone-500 inline-flex items-start gap-2 leading-5">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-500" />
        <span>
          照片仅在本次会话中暂存于浏览器内存，不会上传至服务器永久保留。
          Demo 模式下推荐结果由本地规则模拟生成。
        </span>
      </div>

      <div className="pt-4 flex items-center justify-between">
        <button onClick={() => router.push("/flow/profile")} className="btn-ghost">
          <ArrowLeft size={16} /> 上一步
        </button>
        <button onClick={handleNext} className="btn-primary">
          下一步 <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
