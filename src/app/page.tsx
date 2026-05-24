import Link from "next/link";
import { Sparkles, Camera, Palette, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="px-6 pt-10 pb-20 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-100 text-brand-700 px-4 py-1.5 text-xs font-medium mb-6">
          <Sparkles size={14} /> AI 个人穿搭顾问 · MVP Demo
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-stone-900">
          一张全身照
          <br />
          <span className="text-brand-600">读懂你该怎么穿</span>
        </h1>
        <p className="mt-6 text-stone-600 max-w-xl mx-auto">
          上传你的全身照，告诉我们身高体重与心仪场景，
          DressUp 会基于体型、肤色、比例为你定制 3 套不同风格的搭配方案。
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/flow/profile" className="btn-primary">
            开始穿搭分析
            <Sparkles size={16} />
          </Link>
          <a href="#how" className="btn-ghost">
            了解工作原理
          </a>
        </div>
        <div className="mt-6 text-xs text-stone-400 inline-flex items-center gap-1.5">
          <ShieldCheck size={14} /> 照片仅用于本次分析，分析后不存储原图
        </div>
      </section>

      {/* How */}
      <section id="how" className="px-6 pb-20 max-w-5xl mx-auto">
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              icon: <Camera size={24} />,
              title: "1. 上传照片",
              desc: "正面全身照，光线充足，纯色背景效果最好",
            },
            {
              icon: <Sparkles size={24} />,
              title: "2. 填写信息",
              desc: "身高、体重、风格偏好与穿搭场景",
            },
            {
              icon: <Palette size={24} />,
              title: "3. 获得推荐",
              desc: "3 套不同风格搭配 + 个人形象报告",
            },
          ].map((item) => (
            <div key={item.title} className="card p-6">
              <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center mb-4">
                {item.icon}
              </div>
              <h3 className="font-semibold text-stone-800">{item.title}</h3>
              <p className="text-sm text-stone-500 mt-2">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Notice */}
      <section className="px-6 pb-16 max-w-3xl mx-auto">
        <div className="card p-5 bg-emerald-50/60 border border-emerald-100">
          <p className="text-sm text-stone-600 leading-6">
            <strong className="text-emerald-700">🤖 已接入真实多模态模型：</strong>
            当前由智谱 <code className="px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs">GLM-5V-Turbo</code> 识别全身照中的体型、肤色与比例，
            再由 <code className="px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs">GLM-4-Plus</code> 基于形象报告生成 3 套个性化搭配。
            完整推理约需 <strong>20-40 秒</strong>，请耐心等待。
          </p>
        </div>
      </section>
    </div>
  );
}
