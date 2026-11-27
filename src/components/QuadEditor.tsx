"use client";

import { useRef, useState } from "react";
import type { Pt } from "@/lib/geometry";

/** 사진에서 광고 구역의 네 모서리를 찍는다. 왼쪽 위부터 시계 방향. */
export function QuadEditor({ photoUrl, photoW, photoH, initial }: { photoUrl: string; photoW: number; photoH: number; initial?: Pt[] | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [pts, setPts] = useState<Pt[]>(initial ?? []);
  const dragging = useRef<number | null>(null);

  const at = (e: React.PointerEvent): Pt => {
    const r = box.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const NAMES = ["왼쪽 위", "오른쪽 위", "오른쪽 아래", "왼쪽 아래"];

  return (
    <div>
      <div
        ref={box}
        className="relative cursor-crosshair overflow-hidden rounded-ctl bg-fill"
        style={{ aspectRatio: `${photoW} / ${photoH}` }}
        onPointerDown={(e) => {
          if (dragging.current === null && pts.length < 4) setPts([...pts, at(e)]);
        }}
        onPointerMove={(e) => {
          if (dragging.current !== null) setPts(pts.map((p, i) => (i === dragging.current ? at(e) : p)));
        }}
        onPointerUp={() => (dragging.current = null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt="" className="absolute inset-0 size-full select-none object-cover" draggable={false} />
        <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 1 1" preserveAspectRatio="none">
          {pts.length > 1 && <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="rgba(49,130,246,0.18)" stroke="#3182f6" strokeWidth="0.004" vectorEffect="non-scaling-stroke" />}
        </svg>
        {pts.map((p, i) => (
          <button
            key={i}
            type="button"
            aria-label={NAMES[i]}
            className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full border-2 border-white bg-brand text-xs font-bold text-white shadow"
            style={{ left: `${p[0] * 100}%`, top: `${p[1] * 100}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              dragging.current = i;
              box.current!.setPointerCapture(e.pointerId);
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-sub">
        <span>{pts.length < 4 ? `${NAMES[pts.length]} 모서리를 찍어주세요 (${pts.length}/4)` : "점을 끌어서 고칠 수 있어요"}</span>
        <button type="button" className="font-medium text-brand" onClick={() => setPts([])}>다시 찍기</button>
      </div>
      <input type="hidden" name="quad" value={pts.length === 4 ? JSON.stringify(pts.map((p) => [Number(p[0].toFixed(4)), Number(p[1].toFixed(4))])) : ""} />
    </div>
  );
}
