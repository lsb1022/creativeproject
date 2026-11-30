"use client";

import { useRef, type ReactNode } from "react";
import { IconInfo } from "./icons";

/** 평소에는 물음 한 줄만 보이고, 누르면 설명이 창으로 뜬다 */
export function InfoDialog({ label, title, children, className }: { label: string; title: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={className ?? "flex items-center gap-1.5 text-[14px] font-medium text-sub hover:text-ink"}><IconInfo size={16} />{label}</button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(440px,calc(100vw-32px))] rounded-[24px] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-bold">{title}</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-body hover:bg-line"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
        </div>
        {children}
      </dialog>
    </>
  );
}
