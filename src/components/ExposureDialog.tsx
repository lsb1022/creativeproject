"use client";

import { useRef } from "react";

function Tile({ label, value, src, measured }: { label: string; value: string; src: string; measured?: boolean }) {
  return (
    <div className="flex-1 rounded-card bg-bg p-5 max-md:px-4 max-md:py-3.5">
      <div className="text-[15px] text-sub">{label}</div>
      <div className="mt-1 text-[28px] font-bold">{value}</div>
      <div className="mt-1 text-xs text-mute">{measured && <b className="mr-1.5 font-semibold text-[#008a50]">실측</b>}{src}</div>
    </div>
  );
}
const X = () => <span className="self-center text-2xl text-mute">×</span>;

export function ExposureDialog({ footfall, footfallSource, viewRatePct, viewRateSource, days, exposure }: { footfall: string; footfallSource: string; viewRatePct: number; viewRateSource: string; days: number; exposure: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex items-center gap-[5px] text-[14px] font-medium text-brand-strong">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" /><path d="M8 7.2v4M8 4.8v.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        노출은 어떻게 계산하나요?
      </button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(1100px,calc(100vw-48px))] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[28px] p-8 max-sm:w-[calc(100vw-24px)] max-sm:p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-bold max-sm:text-xl">노출은 이렇게 계산해요</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-body hover:bg-line"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
        </div>
        <div className="flex gap-3 max-md:flex-col max-md:gap-1.5">
          <Tile label="하루 보행량" value={`${footfall}명`} src={footfallSource} measured />
          <X />
          <Tile label="실제로 보는 비율" value={`${viewRatePct}%`} src={viewRateSource} measured />
          <X />
          <Tile label="기간" value={`${days}일`} src="신청한 기간" />
        </div>
        <p className="mt-4 text-sm text-sub">보행량은 양방향을 합친 수예요. 벽 앞에서 방향별로 직접 세면 그 값으로 바뀌고, 노출은 이보다 줄어들 수 있어요.</p>
        <div className="mt-4 flex items-center justify-between rounded-card bg-brand-weak px-7 py-6 text-brand-strong max-sm:px-5 max-sm:py-4">
          <span className="text-lg font-bold">= 기간 중 노출</span>
          <span className="text-[34px] font-bold max-sm:text-[24px]">{exposure}회</span>
        </div>
        <button type="button" onClick={() => ref.current?.close()} className="mt-4 h-14 w-full rounded-ctl bg-brand text-base font-semibold text-white">확인</button>
      </dialog>
    </>
  );
}
