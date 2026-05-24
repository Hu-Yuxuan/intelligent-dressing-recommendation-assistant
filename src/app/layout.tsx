import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DressUp · AI 穿搭顾问",
  description: "上传一张全身照，获取专属于你的穿搭推荐",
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
          <header className="px-6 py-4 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2 font-semibold text-brand-700">
              <span className="text-2xl">👗</span>
              <span>DressUp</span>
              <span className="text-xs text-stone-400 font-normal">Demo · v0.1</span>
            </a>
            <span className="text-xs text-emerald-600 inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              已接入 GLM 多模态模型
            </span>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="px-6 py-6 text-center text-xs text-stone-400">
            DressUp Recommand · MVP Demo · For Internal Test Only
          </footer>
        </div>
      </body>
    </html>
  );
}
