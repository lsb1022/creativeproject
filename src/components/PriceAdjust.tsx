"use client";

import { useRef, useState } from "react";
import { setWallPrice } from "@/app/actions";

/** 추천 가격에서 조금 올리거나 내린다. base 는 추천 가격(받을 돈, 원), max 는 움직일 수 있는 비율. */
export function PriceAdjust({ wallId, base, adj, max, keepOk, primary }: { wallId: string; base: number; adj: number; max: number; keepOk?: boolean; primary?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const STEP = 100_000;
  const limit = Math.floor((base * max) / STEP) * STEP;
  const [delta, setDelta] = useState(Math.round((base * adj) / STEP) * STEP);
  const won = (n: number) => n.toLocaleString("ko-KR") + "원";
  const chips = [-2, -1, 0, 1, 2].map((k) => k * STEP).filter((v) => Math.abs(v) <= limit);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={`h-[52px] w-full rounded-xl text-[16px] font-medium ${primary ? "bg-brand text-white hover:bg-brand-strong" : "bg-fill text-ink hover:bg-line"}`}>{primary ? "가격 바꾸기" : "가격 조정"}</button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(524px,calc(100vw-32px))] rounded-[24px] p-6">
        <form action={setWallPrice}>
          <input type="hidden" name="wallId" value={wallId} />
          <input type="hidden" name="adj" value={base ? delta / base : 0} />
          {keepOk && <input type="hidden" name="ok" value="1" />}
          <div className="flex items-center justify-between">
            <h2 className="text-[22px] font-bold">{primary ? "가격 바꾸기" : "가격 조정"}</h2>
            <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-body hover:bg-line"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-[30px] font-bold">{won(base + delta)}</span>
            {delta !== 0 && <span className={`rounded-lg px-2 py-1 text-[13px] font-bold ${delta > 0 ? "bg-danger-weak text-danger" : "bg-brand-weak text-brand-strong"}`}>추천가보다 {delta > 0 ? "+" : "-"}{won(Math.abs(delta))}</span>}
          </div>
          <input type="range" min={-limit} max={limit} step={STEP} value={delta} onChange={(e) => setDelta(Number(e.target.value))} className="mt-5 w-full accent-brand" aria-label="가격" />
          <div className="mt-1 flex justify-between text-[13px] text-sub2">
            <span>-{limit / 10_000}만원</span>
            <span className="font-bold text-brand-strong">추천가 {base / 10_000}만원</span>
            <span>+{limit / 10_000}만원</span>
          </div>
          <div className="mt-4 flex gap-2">
            {chips.map((v) => (
              <button type="button" key={v} onClick={() => setDelta(v)} className={`h-10 flex-1 rounded-[10px] text-[14px] font-bold ${delta === v ? "bg-ink text-white" : "bg-fill text-body"}`}>
                {v === 0 ? "추천" : `${v > 0 ? "+" : "-"}${Math.abs(v) / 10_000}만원`}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-sub2">값을 올리면 광고주가 내는 돈도 같은 비율로 올라가요.</p>
          <button className="mt-4 h-[56px] w-full rounded-[14px] bg-brand text-[17px] font-bold text-white hover:bg-brand-strong">적용</button>
        </form>
      </dialog>
    </>
  );
}
