import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="px-6 md:px-12">
      {/* === HERO 封面 === */}
      <section className="grid grid-cols-12 gap-6 pt-8 md:pt-12 pb-20">
        <div className="col-span-12 md:col-span-3 flex flex-col gap-6 reveal-up" style={{ animationDelay: "0.05s" }}>
          <div className="flex flex-col gap-1.5">
            <span className="eyebrow">第 001 卷</span>
            <span className="eyebrow">由 AI 编辑</span>
          </div>
          <div className="text-xs leading-6 text-ink-soft max-w-[240px] hidden md:block">
            一份关于个人风格的编辑式研究 ——
            让多模态智能与穿搭这件讲究的小事相遇。
          </div>
        </div>

        <div className="col-span-12 md:col-span-9">
          <div className="reveal-blur">
            <h1 className="text-editorial-xl">
              你的
              <span className="font-display-italic text-caramel-deep">个人穿搭</span>
              <br />
              <span className="font-display-italic text-caramel-deep">图谱，</span>
              <br />
              由 AI 撰写。
            </h1>
          </div>

          <div className="mt-12 grid grid-cols-12 gap-6 items-end">
            <p className="col-span-12 md:col-span-7 text-base md:text-lg leading-7 text-ink-soft reveal-up" style={{ animationDelay: "0.6s" }}>
              上传一张全身照，留下你的身材数据 —— 多模态模型将
              <span className="font-display-italic text-ink"> 阅读你的体型、辨识你的肤色 </span>，
              再为你撰写三套量身定制的穿搭篇章。
            </p>
            <div className="col-span-12 md:col-span-5 flex flex-col items-start md:items-end gap-3 reveal-up" style={{ animationDelay: "0.8s" }}>
              <Link href="/flow/profile" className="btn-primary">
                开始撰写
                <ArrowUpRight size={16} strokeWidth={1.5} />
              </Link>
              <span className="eyebrow">约 30 秒 · 无需注册</span>
            </div>
          </div>
        </div>
      </section>

      <div className="rule-thick draw-line" />

      {/* === 三步流程 === */}
      <section id="how" className="py-16 md:py-24 grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-3 reveal-up" style={{ animationDelay: "0.2s" }}>
          <span className="eyebrow">流程</span>
          <h2 className="text-editorial-md mt-3">
            <span className="font-display-italic">三个</span>
            <br />
            章节。
          </h2>
          <p className="text-sm text-ink-soft leading-6 mt-4 max-w-[220px]">
            一段简短却讲究的过程，从信息到肖像，再到三套答案。
          </p>
        </div>

        <div className="col-span-12 md:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-px bg-ink/15">
          {STEPS.map((step, idx) => (
            <article
              key={step.title}
              className="bg-paper p-7 md:p-9 reveal-up flex flex-col"
              style={{ animationDelay: `${0.4 + idx * 0.15}s` }}
            >
              <span className="serial-number text-4xl md:text-5xl">N°{String(idx + 1).padStart(2, "0")}</span>
              <div className="rule mt-6 mb-6" />
              <h3 className="text-2xl font-display mb-3">{step.title}</h3>
              <p className="text-sm text-ink-soft leading-6">{step.desc}</p>
              <div className="mt-auto pt-8 eyebrow">{step.tag}</div>
            </article>
          ))}
        </div>
      </section>

      <div className="rule" />

      {/* === 模型 / 隐私 / 数据 === */}
      <section className="py-16 md:py-20 grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-5 reveal-up">
          <span className="eyebrow">本期看点</span>
          <h2 className="text-editorial-md mt-3">
            多模态智能，
            <br />
            <span className="font-display-italic">却带着编辑的礼貌。</span>
          </h2>
        </div>
        <div className="col-span-12 md:col-span-7 grid grid-cols-2 gap-x-8 gap-y-10 mt-2">
          {FACTS.map((f) => (
            <div key={f.label} className="reveal-up" style={{ animationDelay: f.delay }}>
              <div className="text-5xl md:text-6xl font-display leading-none">{f.value}</div>
              <div className="rule mt-3 mb-3" />
              <div className="eyebrow">{f.label}</div>
              <div className="text-xs leading-6 text-ink-soft mt-2 max-w-[260px]">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="rule" />

      {/* === Closing CTA === */}
      <section className="py-24 md:py-32 text-center">
        <span className="eyebrow reveal-up">尾记</span>
        <h2 className="text-editorial-lg mt-4 max-w-3xl mx-auto reveal-up" style={{ animationDelay: "0.1s" }}>
          风格，是一个
          <span className="font-display-italic text-brick">用心</span>
          的问题。
          <br />
          让我们替你认真。
        </h2>
        <div className="mt-10 reveal-up" style={{ animationDelay: "0.3s" }}>
          <Link href="/flow/profile" className="btn-primary">
            开始撰写
            <ArrowUpRight size={16} strokeWidth={1.5} />
          </Link>
        </div>
        <div className="mt-6 eyebrow reveal-up" style={{ animationDelay: "0.5s" }}>
          照片仅在内存中处理 · 不留存
        </div>
      </section>
    </div>
  );
}

const STEPS = [
  {
    title: "关于你",
    desc: "留下身高、体重、年龄段。若愿意，可补充三围与肤色，让肖像更完整。",
    tag: "约 30 秒",
  },
  {
    title: "一张全身照",
    desc: "上传一张正面全身照，光线柔和、背景安静。我们仅在本次会话中处理它。",
    tag: "隐私优先",
  },
  {
    title: "场景与心境",
    desc: "选择场景，挑选你心仪的风格倾向。或者，把这一切交给我们的眼光。",
    tag: "三套精选",
  },
];

const FACTS = [
  {
    value: "5V",
    label: "视觉模型 · GLM-5V-Turbo",
    desc: "智谱多模态视觉模型，阅读体型、比例、肤色与脸型。",
    delay: "0.1s",
  },
  {
    value: "4+",
    label: "文本模型 · GLM-4-Plus",
    desc: "基于个人形象报告，撰写三套搭配方案与推荐理由。",
    delay: "0.2s",
  },
  {
    value: "30s",
    label: "端到端耗时",
    desc: "从上传到出稿，约 30 秒，体面而克制。",
    delay: "0.3s",
  },
  {
    value: "00",
    label: "存储的照片",
    desc: "你的照片仅在内存中流转，分析完成不留底。",
    delay: "0.4s",
  },
];
