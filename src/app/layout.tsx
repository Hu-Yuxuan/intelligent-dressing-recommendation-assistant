import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "DressUp · 个人穿搭图谱",
  description: "上传一张全身照，获取属于你的个人穿搭图谱",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="min-h-screen flex flex-col">
          {/* Masthead 报头 */}
          <header className="px-6 md:px-12 pt-6 pb-5">
            <div className="rule mb-5" />
            <div className="flex items-end justify-between gap-6">
              <div className="flex items-baseline gap-4">
                <Link href="/" className="text-2xl md:text-3xl font-display tracking-tight">
                  <span className="font-display-italic">Dress</span>
                  <span className="font-medium">Up</span>
                </Link>
                <span className="hidden md:inline eyebrow">个人穿搭图谱</span>
              </div>

              <div className="flex items-center gap-6 text-xs">
                <span className="eyebrow hidden sm:inline">第 001 期</span>
                <span className="eyebrow hidden md:inline">2026 · 春</span>
                <span className="flex items-center gap-2 eyebrow text-caramel-deep">
                  <span className="w-1.5 h-1.5 rounded-full bg-brick pulse-soft" />
                  GLM 已就绪
                </span>
              </div>
            </div>
            <div className="rule mt-5" />
          </header>

          <main className="flex-1">{children}</main>

          {/* Colophon 版权页 */}
          <footer className="px-6 md:px-12 pt-12 pb-8 mt-20">
            <div className="rule mb-6" />
            <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 text-xs eyebrow">
              <div>
                <div className="font-display text-base text-ink normal-case tracking-tight mb-1">
                  <span className="font-display-italic">DressUp</span> · 第 001 期
                </div>
                <div>由 AI 编辑与策划 · 写于 2026 年春</div>
              </div>
              <div className="flex flex-col md:items-end gap-1">
                <span>视觉与文本能力 · 智谱 GLM</span>
                <span>构建于 Next.js 与 Tailwind CSS</span>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
