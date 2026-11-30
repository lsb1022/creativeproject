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
  /** 미리 만들어 둔 '광고가 걸린 사진'. 있으면 겹쳐 그리지 않고 이 사진을 쓴다 */
  renderUrl?: string | null;
  /** 자리를 바깥에서 쥐고 있을 때 (사진과 정면 보기가 같은 자리를 쓰게) */
  value?: [number, number];
  onChange?: (pos: [number, number]) => void;
  className?: string;
  children?: React.ReactNode;
};

const BASE = 600;

/**
 * 벽 사진 위에 광고를 벽의 기울기대로 눕혀서 보여준다.
 * 벽화처럼 녹이지 않고, 틀이 있고 벽에서 살짝 뜬 광고판으로 그린다.
 * 건물에 어울리되 건물의 간판이 아니라 따로 건 광고 매체로 보여야 하기 때문이다.
 * renderUrl 이 있으면 미리 만들어 둔 사진을 그대로 보여준다.
 */
export function WallPreview({ photoUrl, photoW, photoH, quad, adUrl, fracW = 1, fracH = 1, posU = 0.5, posV = 0.5, showZone, outline, label, movable, renderUrl, value, onChange, className, children }: Props) {
  if (renderUrl && !movable) {
    return (
      <div className={`relative overflow-hidden bg-fill ${className ?? ""}`} style={{ aspectRatio: `${photoW} / ${photoH}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={renderUrl} alt="" className="absolute inset-0 size-full select-none object-cover" draggable={false} />
        {children}
      </div>
    );
  }
  return <Live {...{ photoUrl, photoW, photoH, quad, adUrl, fracW, fracH, posU, posV, showZone, outline, label, movable, value, onChange, className, children }} />;
}

function Live({ photoUrl, photoW, photoH, quad, adUrl, fracW = 1, fracH = 1, posU = 0.5, posV = 0.5, showZone, outline, label, movable, value, onChange, className, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [inner, setInner] = useState<[number, number]>([posU, posV]);
  const pos = value ?? inner;
  const setPos = onChange ?? setInner;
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
    // 화면 전체를 창에 맞춰 키우거나 줄였을 때도 손가락을 그대로 따라가게 한다
    const z = parseFloat(document.documentElement.style.zoom) || 1;
    setPos([clamp(drag.current.u + (e.clientX - drag.current.x) / (zw * z)), clamp(drag.current.v + (e.clientY - drag.current.y) / (zh * z))]);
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
          {/* 벽에서 살짝 떠 있는 광고판: 아래와 오른쪽으로 지는 그림자 */}
          <div className="absolute inset-0 translate-x-[5px] translate-y-[7px] bg-black/35 blur-[5px]" />
          {/* 인쇄면: 야외 인쇄물처럼 채도와 대비를 조금 누른다 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={adUrl} alt="" className="absolute inset-0 size-full select-none" style={{ filter: "saturate(0.86) contrast(0.93) brightness(0.97) blur(0.3px)" }} draggable={false} />
          {/* 얇은 어두운 금속 틀과, 위에서 아래로 살짝 어두워지는 빛 */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.08) 100%)", boxShadow: "inset 0 0 0 5px #2b2d31" }} />
        </div>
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
      {movable && !value && (
        <>
          <input type="hidden" name="posU" value={pos[0].toFixed(3)} />
          <input type="hidden" name="posV" value={pos[1].toFixed(3)} />
        </>
      )}
    </div>
  );
}
