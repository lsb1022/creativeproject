"use client";

import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";

/** QR 코드. 가운데에 파란 WALLIT 글자를 넣는다 (오류 복원 수준을 높게 잡아 가운데가 가려져도 읽힌다). */
function Qr({ text }: { text: string }) {
  const cells = useMemo(() => {
    try {
      const q = qrcode(0, "H");
      q.addData(text);
      q.make();
      const n = q.getModuleCount();
      return { n, on: Array.from({ length: n * n }, (_, i) => q.isDark(Math.floor(i / n), i % n)) };
    } catch {
      return null;
    }
  }, [text]);
  if (!cells) return null;
  const { n, on } = cells;
  const mid = n / 2, bw = n * 0.46, bh = n * 0.2;
  return (
    <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className="h-full" style={{ aspectRatio: "1" }} shapeRendering="crispEdges" role="img" aria-label="QR 코드">
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      {on.map((d, i) => (d ? <rect key={i} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill="#191f28" /> : null))}
      <rect x={mid - bw / 2} y={mid - bh / 2} width={bw} height={bh} fill="#fff" />
      <text x={mid} y={mid} textAnchor="middle" dominantBaseline="central" fontSize={n * 0.13} fontWeight={800} fill="#3182f6" style={{ fontFamily: "Pretendard, system-ui, sans-serif" }} shapeRendering="auto">WALLIT</text>
    </svg>
  );
}

/**
 * 광고 미리보기. 같은 폼의 "위치 문구"와 "QR 주소" 칸에 적는 대로, 광고 아래쪽 띠에 바로 넣어 보여준다.
 */
export function LiveAdPreview({ src, initialLine, initialUrl, className }: { src: string; initialLine: string; initialUrl: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState(initialLine);
  const [url, setUrl] = useState(initialUrl.replace(/^https?:\/\//, ""));
  useEffect(() => {
    const form = box.current?.closest("form");
    if (!form) return;
    const read = () => {
      setLine(((form.elements.namedItem("locationLine") as HTMLInputElement | null)?.value ?? "").trim());
      setUrl(((form.elements.namedItem("qrUrl") as HTMLInputElement | null)?.value ?? "").trim().replace(/^https?:\/\//, ""));
    };
    read();
    form.addEventListener("input", read);
    return () => form.removeEventListener("input", read);
  }, []);
  // 글자 크기를 그림 폭에 맞춘다
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const show = Boolean(line || url) && w > 0;
  return (
    <div ref={box} className="relative inline-block overflow-hidden rounded shadow-[0_6px_20px_rgba(0,0,0,0.18)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className={`block ${className ?? ""}`} />
      {show && (
        <div className="absolute inset-x-0 bottom-0 flex items-center bg-[#1b1d21]/92 text-white" style={{ height: "15%", padding: `0 ${w * 0.045}px`, gap: w * 0.03 }}>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold" style={{ fontSize: w * 0.043, lineHeight: 1.25 }}>{line || "가게 위치 문구"}</p>
            <p className="truncate opacity-70" style={{ fontSize: w * 0.026, lineHeight: 1.4 }}>이 건물에는 매장이 없어요. QR로 길 찾기</p>
          </div>
          {url && <div className="shrink-0" style={{ height: "76%" }}><Qr text={`https://${url}`} /></div>}
        </div>
      )}
    </div>
  );
}
