"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { IconPencil } from "./icons";

type Tier = { key: string; label: string; widthM: number; heightM: number };

/** 광고 크기 고르기. 소형, 중형, 대형 가운데 고르거나 가로와 세로를 직접 넣는다 (파일 비율은 그대로 지킨다). */
export function SizeDialog({ tiers, current, customWidthM, fileUrl, aspect, maxAreaM2 }: { tiers: Tier[]; current: string; customWidthM: number | null; fileUrl: string; aspect: number; maxAreaM2: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const start = tiers.find((t) => t.key === current) ?? tiers[1];
  const [tier, setTier] = useState<string | null>(customWidthM ? null : start.key);
  const [w, setW] = useState(String(customWidthM ?? start.widthM));
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const width = Number(w) || 0;
  const [h, setH] = useState(String(r1((customWidthM ?? start.widthM) / aspect)));
  const maxW = r1(Math.sqrt(maxAreaM2 * aspect));
  const ok = width >= 1 && width <= maxW;
  const pick = (t: Tier) => { setTier(t.key); setW(String(t.widthM)); setH(String(t.heightM)); };
  const onW = (v: string) => { setW(v); setTier(null); const n = Number(v); if (n > 0) setH(String(r1(n / aspect))); };
  const onH = (v: string) => { setH(v); setTier(null); const n = Number(v); if (n > 0) setW(String(r1(n * aspect))); };
  const save = () => {
    router.replace(tier ? `?size=${tier}` : `?w=${width}`, { scroll: false });
    ref.current?.close();
  };
  const maxH = Math.max(...tiers.map((t) => t.heightM));
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="flex h-11 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-[14px] font-bold text-body"><IconPencil size={16} />크기 바꾸기</button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(900px,calc(100vw-32px))] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[28px] p-7 max-sm:p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[26px] font-bold max-sm:text-[22px]">광고 크기</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-body hover:bg-line"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
        </div>
        <div className="flex gap-3 max-sm:flex-col">
          {tiers.map((t) => (
            <button type="button" key={t.key} onClick={() => pick(t)} aria-pressed={tier === t.key} className={`flex h-[200px] flex-1 flex-col items-center justify-end gap-2 rounded-2xl pb-5 max-sm:h-auto max-sm:flex-row max-sm:justify-start max-sm:gap-4 max-sm:p-4 ${tier === t.key ? "bg-brand-weak outline outline-2 -outline-offset-2 outline-[#b0c9f5]" : "bg-bg"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl} alt="" className="rounded-[3px] shadow-[0_3px_10px_rgba(0,0,0,0.2)]" style={{ height: Math.round(34 + 70 * (t.heightM / maxH)) }} />
              <span className="flex flex-col items-center max-sm:items-start">
                <span className={`text-[22px] font-bold ${tier === t.key ? "text-brand-strong" : ""}`}>{t.label}</span>
                <span className={`text-[14px] ${tier === t.key ? "text-[17px] font-bold text-body" : "text-body"}`}>{t.widthM} × {t.heightM}m</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mb-3 mt-6 text-[17px] font-bold">직접 입력</p>
        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 max-sm:gap-2">
          {[["가로", w, onW], ["세로", h, onH]].map(([label, v, on], i) => (
            <label key={String(label)} className={`flex h-16 min-w-0 items-center gap-3 rounded-2xl bg-white px-5 outline outline-2 -outline-offset-2 ${tier ? "outline-line" : "outline-[#b0c9f5]"}`}>
              <span className="text-[16px] font-medium text-body">{String(label)}</span>
              <input type="number" step="0.1" min={1} value={String(v)} onChange={(e) => (on as (s: string) => void)(e.target.value)} aria-label={`${label} (m)`} className="w-0 min-w-0 flex-1 bg-transparent text-right text-[26px] font-bold focus:outline-none" />
              <span className="border-l-2 border-brand pl-3 text-[16px] text-body">m</span>
              <IconPencil size={18} className="text-brand" />
              {i === 0 && <span className="sr-only">×</span>}
            </label>
          ))}
        </div>
        <p className={`mt-3 text-[14px] font-medium ${ok ? "text-brand-strong" : "text-danger"}`}>{ok ? "숫자를 눌러서 바꿀 수 있어요. 파일 비율에 맞춰 다른 쪽도 같이 바뀌어요" : `가로는 1m부터 ${maxW}m까지 넣을 수 있어요 (법으로 정한 최대 면적 ${maxAreaM2}㎡)`}</p>
        <button type="button" disabled={!ok} onClick={save} className="mt-5 h-[60px] w-full rounded-2xl bg-brand text-[18px] font-bold text-white hover:bg-brand-strong disabled:opacity-40">저장</button>
      </dialog>
    </>
  );
}
