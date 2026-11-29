"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { adCorners, homography, matrix3d, type Pt } from "@/lib/geometry";
import { IconHand } from "./icons";

type Props = {
  photoUrl: string;
  photoW: number;
  photoH: number;
  /** 광고 구역 네 모서리 (사진 비율 좌표) */
  quad?: Pt[] | null;
  adUrl?: string;
  /** 구역 폭과 높이에 대한 광고 크기 비율 */
  fracW?: number;
  fracH?: number;
  posU?: number;
  posV?: number;
  showZone?: boolean;
  outline?: boolean;
  label?: string;
  /** 켜면 광고를 끌어 옮길 수 있고, posU posV 를 폼 값으로 낸다 */
  movable?: boolean;
  className?: string;
  children?: React.ReactNode;
};

const BASE = 600;

/** 벽 사진 위에 광고를 벽의 기울기대로 눕혀서, 벽에 칠한 것처럼 보여준다. */
export function WallPreview({ photoUrl, photoW, photoH, quad, adUrl, fracW = 1, fracH = 1, posU = 0.5, posV = 0.5, showZone, outline, label, movable, className, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [pos, setPos] = useState<[number, number]>([posU, posV]);
  const drag = useRef<{ x: number; y: number; u: number; v: number } | null>(null);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [w, h] = size;
  // 사진은 상자를 꽉 채우게(cover) 그리므로, 잘린 만큼 좌표도 같이 옮긴다
  const scale = Math.max(w / photoW, h / photoH);
  const ox = (w - photoW * scale) / 2;
  const oy = (h - photoH * scale) / 2;
  const zone = useMemo(() => (quad && w ? quad.map((p) => [p[0] * photoW * scale + ox, p[1] * photoH * scale + oy] as Pt) : null), [quad, w, photoW, photoH, scale, ox, oy]);
  const corners = useMemo(
    () => (quad && w ? adCorners(quad, fracW, fracH, pos[0], pos[1]).map((p) => [p[0] * photoW * scale + ox, p[1] * photoH * scale + oy] as Pt) : null),
    [quad, w, photoW, photoH, scale, ox, oy, fracW, fracH, pos],
  );
  const adH = corners ? BASE * (Math.hypot(corners[3][0] - corners[0][0], corners[3][1] - corners[0][1]) / Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1])) : BASE;
  const transform = corners ? matrix3d(homography([[0, 0], [BASE, 0], [BASE, adH], [0, adH]], corners)) : undefined;
  const pts = (q: Pt[]) => q.map((p) => p.join(",")).join(" ");

  const onDown = (e: React.PointerEvent) => {
    if (!movable) return;
    drag.current = { x: e.clientX, y: e.clientY, u: pos[0], v: pos[1] };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !zone) return;
    const zw = Math.hypot(zone[1][0] - zone[0][0], zone[1][1] - zone[0][1]) * Math.max(0.05, 1 - fracW);
    const zh = Math.hypot(zone[3][0] - zone[0][0], zone[3][1] - zone[0][1]) * Math.max(0.05, 1 - fracH);
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    setPos([clamp(drag.current.u + (e.clientX - drag.current.x) / zw), clamp(drag.current.v + (e.clientY - drag.current.y) / zh)]);
  };

  return (
    <div ref={box} className={`relative overflow-hidden bg-fill ${className ?? ""}`} style={{ aspectRatio: `${photoW} / ${photoH}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl} alt="" className="absolute inset-0 size-full select-none object-cover" draggable={false} />
      {adUrl && corners && (
        <div
          className={`absolute left-0 top-0 origin-top-left ${movable ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
          style={{ width: BASE, height: adH, transform }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
        >
          {/* 밑칠: 벽 색이 조금 비치게 한다 */}
          <div className="absolute inset-0 bg-[#f1ece3] opacity-[0.86]" />
          {/* 광고: 사진의 빛에 맞게 채도와 대비를 누르고, 사진만큼만 흐리게 한다 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={adUrl} alt="" className="absolute inset-0 size-full select-none mix-blend-multiply" style={{ filter: "saturate(0.82) contrast(0.9) brightness(1.02) blur(0.35px)" }} draggable={false} />
          {/* 위에서 아래로 살짝 어두워지는 빛, 가장자리의 얇은 그늘 */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.10) 100%)", boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.22), inset 0 0 18px rgba(0,0,0,0.10)" }} />
        </div>
      )}
      {/* 벽의 결(줄눈, 얼룩, 그림자)을 광고 위로 다시 올려서 벽에 칠한 것처럼 보이게 한다 */}
      {adUrl && corners && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt="" aria-hidden className="pointer-events-none absolute inset-0 size-full select-none object-cover mix-blend-soft-light" style={{ clipPath: `polygon(${corners.map((p) => `${p[0]}px ${p[1]}px`).join(",")})`, filter: "grayscale(1) contrast(1.7)", opacity: 0.75 }} draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt="" aria-hidden className="pointer-events-none absolute inset-0 size-full select-none object-cover mix-blend-multiply" style={{ clipPath: `polygon(${corners.map((p) => `${p[0]}px ${p[1]}px`).join(",")})`, filter: "grayscale(1) contrast(1.25) brightness(1.55)", opacity: 0.45 }} draggable={false} />
        </>
      )}
      {w > 0 && (
        <svg className="pointer-events-none absolute inset-0" width={w} height={h}>
          {showZone && zone && <polygon points={pts(zone)} fill="rgba(255,255,255,0.06)" stroke="#fff" strokeWidth="2" strokeDasharray="7 6" strokeLinejoin="round" />}
          {outline && corners && <polygon points={pts(corners)} fill="none" stroke="#3182f6" strokeWidth="2" strokeLinejoin="round" />}
        </svg>
      )}
      {label && corners && (
        <span className="pointer-events-none absolute -translate-x-full -translate-y-full whitespace-nowrap rounded-full bg-brand px-2.5 py-1.5 text-[13px] font-bold text-white shadow-[0_2px_8px_rgba(0,0,0,0.18)]" style={{ left: corners[1][0], top: Math.min(corners[0][1], corners[1][1]) - 8 }}>
          {label}
        </span>
      )}
      {movable && corners && (
        <span className="pointer-events-none absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink text-white shadow-[0_2px_8px_rgba(0,0,0,0.25)]" style={{ left: (corners[2][0] + corners[3][0]) / 2, top: (corners[2][1] + corners[3][1]) / 2 }}>
          <IconHand size={20} />
        </span>
      )}
      {children}
      {movable && (
        <>
          <input type="hidden" name="posU" value={pos[0].toFixed(3)} />
          <input type="hidden" name="posV" value={pos[1].toFixed(3)} />
        </>
      )}
    </div>
  );
}
