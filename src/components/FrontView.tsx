"use client";

import { useEffect, useRef, useState } from "react";
import { homography, matrix3d, type Pt } from "@/lib/geometry";

type Props = { photoUrl: string; photoW: number; photoH: number; quad: Pt[]; zoneWidthM: number; zoneHeightM: number; adUrl?: string; fracW?: number; fracH?: number; posU?: number; posV?: number; movable?: boolean; onChange?: (pos: [number, number]) => void; className?: string; children?: React.ReactNode };

/** 벽을 정면에서 본 것처럼 편다. 광고 구역의 네 모서리가 네모가 되도록 사진 전체를 투영 변환한다. */
export function FrontView({ photoUrl, photoW, photoH, quad, zoneWidthM, zoneHeightM, adUrl, fracW = 1, fracH = 1, posU = 0.5, posV = 0.5, movable, onChange, className, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [[w, h], setSize] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // 구역이 화면 높이의 55%를 차지하게 놓는다
  const zh = h * 0.55, zw = zh * (zoneWidthM / zoneHeightM);
  const zx = (w - zw) / 2, zy = h * 0.12;
  const rect: Pt[] = [[zx, zy], [zx + zw, zy], [zx + zw, zy + zh], [zx, zy + zh]];
  const t = w ? matrix3d(homography(quad.map((p) => [p[0] * photoW, p[1] * photoH] as Pt), rect)) : undefined;
  const aw = zw * fracW, ah = zh * fracH;
  const drag = useRef<{ x: number; y: number; u: number; v: number } | null>(null);
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !onChange) return;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const z = parseFloat(document.documentElement.style.zoom) || 1;
    onChange([clamp(drag.current.u + (e.clientX - drag.current.x) / (Math.max(8, zw - aw) * z)), clamp(drag.current.v + (e.clientY - drag.current.y) / (Math.max(8, zh - ah) * z))]);
  };
  return (
    <div ref={box} className={`relative overflow-hidden bg-[#dfe3e8] ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {t && <img src={photoUrl} alt="" className="absolute left-0 top-0 max-w-none origin-top-left select-none" style={{ width: photoW, height: photoH, transform: t }} draggable={false} />}
      {w > 0 && (
        <>
          {adUrl && (
            <div
              className={`absolute ${movable ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
              style={{ left: zx + (zw - aw) * posU, top: zy + (zh - ah) * posV, width: aw, height: ah }}
              onPointerDown={(e) => { if (!movable) return; drag.current = { x: e.clientX, y: e.clientY, u: posU, v: posV }; (e.target as Element).setPointerCapture(e.pointerId); }}
              onPointerMove={onMove}
              onPointerUp={() => (drag.current = null)}
            >
              <div className="absolute inset-0 bg-[#ede6db] opacity-80" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={adUrl} alt="" className="absolute inset-0 size-full select-none mix-blend-multiply outline outline-[3px] outline-brand" draggable={false} />
            </div>
          )}
          <div className="pointer-events-none absolute border-2 border-dashed border-white" style={{ left: zx, top: zy, width: zw, height: zh }} />
          <span className="absolute -translate-x-1/2 rounded-full bg-white px-3 py-1.5 text-[14px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.12)]" style={{ left: zx + zw / 2, top: zy + zh + 10 }}>폭 {zoneWidthM}m</span>
          <span className="absolute -translate-x-full -translate-y-1/2 rounded-full bg-white px-3 py-1.5 text-[14px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.12)]" style={{ left: zx - 10, top: zy + zh / 2 }}>높이 {zoneHeightM}m</span>
        </>
      )}
      {children}
    </div>
  );
}
