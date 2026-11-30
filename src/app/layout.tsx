import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "WALLIT",
  description: "광고는 더 잘 보이게. 건물은 더 돋보이게.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full" suppressHydrationWarning>
      <head>
        {/* 한 화면(1440 x 972 기준)이 창에 꼭 맞게 전체를 같은 비율로 키우거나 줄인다. 휴대폰과 태블릿 폭에서는 그대로 둔다 */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){function f(){var w=window.innerWidth,h=window.innerHeight,z=1;if(w>=1024){z=Math.min(w/1440,h/972);z=Math.max(0.6,Math.min(2.5,z))}document.documentElement.style.zoom=z}f();window.addEventListener("resize",f)})()` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/gh/toss/tossface/dist/tossface.css" rel="stylesheet" />
      </head>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<div className="h-14 bg-white lg:h-20" />}>
          <Header />
        </Suspense>
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 pb-24 pt-6 md:px-10 lg:px-16 lg:pb-16 lg:pt-10">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white" />}>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
