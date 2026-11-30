"use client";

import { useRef, type ReactNode } from "react";

/** 버튼을 누르면 작은 창을 띄운다. 창 안의 폼은 children 으로 받는다. */
export function AskDialog({ label, title, className, children }: { label: ReactNode; title: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={className}>{label}</button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(480px,calc(100vw-32px))] rounded-[24px] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[22px] font-bold">{title}</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-body hover:bg-line"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
        </div>
        {children}
      </dialog>
    </>
  );
}
