"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { useFlowStore } from "@/lib/store";
import type { AgeRange, Gender, SkinTone } from "@/lib/types";

const GENDERS: { value: Gender; label: string; emoji: string }[] = [
  { value: "female", label: "女", emoji: "👗" },
  { value: "male", label: "男", emoji: "👔" },
  { value: "other", label: "其他", emoji: "🧑" },
];

const AGES: { value: AgeRange; label: string }[] = [
  { value: "18-25", label: "18-25" },
  { value: "26-30", label: "26-30" },
  { value: "31-40", label: "31-40" },
  { value: "40+", label: "40+" },
];

const SKINS: { value: SkinTone; label: string }[] = [
  { value: "cool-fair", label: "冷白" },
  { value: "warm-fair", label: "暖白" },
  { value: "wheat", label: "小麦" },
  { value: "deep", label: "深色" },
  { value: "unsure", label: "不确定" },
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
    if (!h || h < 100 || h > 220) return setError("身高需在 100-220 cm 之间");
    if (!w || w < 30 || w > 150) return setError("体重需在 30-150 kg 之间");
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
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-stone-800">告诉我们一些基础信息</h2>
        <p className="text-sm text-stone-500 mt-2">这些数据将用于个性化的体型分析</p>
      </div>

      {/* 性别 */}
      <Field label="性别 *">
        <div className="flex gap-3">
          {GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => setGender(g.value)}
              className={clsx("chip flex-1", gender === g.value && "chip-active")}
            >
              <span className="mr-1">{g.emoji}</span>
              {g.label}
            </button>
          ))}
        </div>
      </Field>

      {/* 身高 + 体重 */}
      <div className="grid grid-cols-2 gap-4">
        <Field label="身高（cm）*">
          <input
            className="input"
            type="number"
            placeholder="如 165"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </Field>
        <Field label="体重（kg）*">
          <input
            className="input"
            type="number"
            placeholder="如 55"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </Field>
      </div>

      {/* 年龄段 */}
      <Field label="年龄段 *">
        <div className="grid grid-cols-4 gap-2">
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
      <div className="border-t border-stone-200 pt-6">
        <button
          type="button"
          onClick={() => setShowOptional(!showOptional)}
          className="text-sm text-brand-600 hover:text-brand-700"
        >
          {showOptional ? "− 收起选填项" : "+ 添加更详细的数据（推荐准确度更高）"}
        </button>

        {showOptional && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-3 gap-3">
              <Field label="胸围（cm）">
                <input className="input" type="number" value={bust} onChange={(e) => setBust(e.target.value)} />
              </Field>
              <Field label="腰围（cm）">
                <input className="input" type="number" value={waist} onChange={(e) => setWaist(e.target.value)} />
              </Field>
              <Field label="臀围（cm）">
                <input className="input" type="number" value={hip} onChange={(e) => setHip(e.target.value)} />
              </Field>
            </div>
            <Field label="肤色">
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

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="pt-4 flex justify-end">
        <button onClick={handleNext} className="btn-primary">
          下一步 <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-2">{label}</label>
      {children}
    </div>
  );
}
