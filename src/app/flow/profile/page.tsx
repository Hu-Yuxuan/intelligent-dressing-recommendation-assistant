"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import clsx from "clsx";
import { useFlowStore } from "@/lib/store";
import type { AgeRange, Gender, SkinTone } from "@/lib/types";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "female", label: "女" },
  { value: "male", label: "男" },
  { value: "other", label: "其他" },
];

const AGES: { value: AgeRange; label: string }[] = [
  { value: "18-25", label: "18 – 25" },
  { value: "26-30", label: "26 – 30" },
  { value: "31-40", label: "31 – 40" },
  { value: "40+", label: "40 +" },
];

const SKINS: { value: SkinTone; label: string }[] = [
  { value: "cool-fair", label: "冷白" },
  { value: "warm-fair", label: "暖白" },
  { value: "wheat", label: "小麦" },
  { value: "deep", label: "深色" },
  { value: "unsure", label: "由 AI 判断" },
];

export default function ProfilePage() {
  const router = useRouter();
  const { profile, setProfile } = useFlowStore();

  const [gender, setGender] = useState<Gender | undefined>(profile.gender);
  const [height, setHeight] = useState<string>(profile.height?.toString() ?? "");
  const [weight, setWeight] = useState<string>(profile.weight?.toString() ?? "");
  const [ageRange, setAge] = useState<AgeRange | undefined>(profile.ageRange);
  const [showOptional, setShowOptional] = useState(false);
  const [bust, setBust] = useState<string>(profile.bust?.toString() ?? "");
  const [waist, setWaist] = useState<string>(profile.waist?.toString() ?? "");
  const [hip, setHip] = useState<string>(profile.hip?.toString() ?? "");
  const [skinTone, setSkin] = useState<SkinTone | undefined>(profile.skinTone);
  const [error, setError] = useState<string | null>(null);

  function handleNext() {
    if (!gender) return setError("请选择性别");
    const h = Number(height);
    const w = Number(weight);
    if (!h || h < 100 || h > 220) return setError("身高需在 100 – 220 cm 之间");
    if (!w || w < 30 || w > 150) return setError("体重需在 30 – 150 kg 之间");
    if (!ageRange) return setError("请选择年龄段");

    setProfile({
      gender,
      height: h,
      weight: w,
      ageRange,
      bust: bust ? Number(bust) : undefined,
      waist: waist ? Number(waist) : undefined,
      hip: hip ? Number(hip) : undefined,
      skinTone,
    });
    setError(null);
    router.push("/flow/photo");
  }

  return (
    <div className="space-y-14 reveal-up">
      {/* Header */}
      <header className="grid grid-cols-12 gap-6 items-end">
        <div className="col-span-12 md:col-span-7">
          <span className="eyebrow">第一章</span>
          <h1 className="text-editorial-lg mt-3">
            <span className="font-display-italic">关于</span>你。
          </h1>
        </div>
        <div className="col-span-12 md:col-span-5 text-sm leading-6 text-ink-soft">
          一份关于你的基础笔记。这些数据将成为模型阅读你的起点。
          标星栏目必填，其余可留白。
        </div>
      </header>

      <div className="rule" />

      {/* 性别 */}
      <Field index="01" label="性别" required>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => setGender(g.value)}
              className={clsx("chip", gender === g.value && "chip-active")}
            >
              {g.label}
            </button>
          ))}
        </div>
      </Field>

      {/* 身高 + 体重 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <Field index="02" label="身高" suffix="厘米" required>
          <input
            className="input"
            type="number"
            placeholder="165"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </Field>
        <Field index="03" label="体重" suffix="千克" required>
          <input
            className="input"
            type="number"
            placeholder="55"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </Field>
      </div>

      {/* 年龄段 */}
      <Field index="04" label="年龄段" required>
        <div className="flex flex-wrap gap-2">
          {AGES.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => setAge(a.value)}
              className={clsx("chip", ageRange === a.value && "chip-active")}
            >
              {a.label}
            </button>
          ))}
        </div>
      </Field>

      {/* 选填 */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowOptional(!showOptional)}
          className="eyebrow inline-flex items-center gap-2 text-ink hover:text-brick transition-colors"
        >
          <span className="font-display-italic text-base normal-case tracking-tight">
            {showOptional ? "收起" : "展开"}
          </span>
          <span>· 可选信息（推荐准确度更高） {showOptional ? "—" : "+"}</span>
        </button>

        {showOptional && (
          <div className="mt-10 space-y-12 reveal-up">
            <div className="grid grid-cols-3 gap-6">
              <Field index="05" label="胸围" suffix="cm">
                <input className="input" type="number" value={bust} onChange={(e) => setBust(e.target.value)} placeholder="—" />
              </Field>
              <Field index="06" label="腰围" suffix="cm">
                <input className="input" type="number" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="—" />
              </Field>
              <Field index="07" label="臀围" suffix="cm">
                <input className="input" type="number" value={hip} onChange={(e) => setHip(e.target.value)} placeholder="—" />
              </Field>
            </div>
            <Field index="08" label="肤色">
              <div className="flex flex-wrap gap-2">
                {SKINS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setSkin(s.value)}
                    className={clsx("chip", skinTone === s.value && "chip-active")}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        )}
      </div>

      {error && (
        <div className="text-sm text-brick font-display italic">— {error}</div>
      )}

      <div className="rule" />

      <div className="flex justify-end items-center gap-6">
        <span className="eyebrow">下一步 · 上传全身照</span>
        <button onClick={handleNext} className="btn-primary">
          继续
          <ArrowUpRight size={16} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}

function Field({
  index,
  label,
  required,
  suffix,
  children,
}: {
  index: string;
  label: string;
  required?: boolean;
  suffix?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-3">
        <div className="flex items-baseline gap-3">
          <span className="serial-number text-sm">N°{index}</span>
          <span className="eyebrow">
            {label}
            {required && <span className="text-brick"> *</span>}
          </span>
        </div>
        {suffix && <span className="eyebrow">{suffix}</span>}
      </div>
      {children}
    </div>
  );
}
