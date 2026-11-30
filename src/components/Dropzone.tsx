"use client";

import { useRef, useState } from "react";
import { IconImage } from "./icons";

/** 파일을 고르거나 끌어 놓으면 바로 올린다 */
export function Dropzone({ campaignId, className, title = "끌어오거나 눌러서 올리기", cta = "파일 선택" }: { campaignId?: string; className?: string; title?: string; cta?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const send = () => {
    setBusy(true);
    input.current?.form?.requestSubmit();
  };
  return (
    <div
      className={`flex flex-col max-sm:px-4 max-sm:text-center items-center justify-center gap-5 rounded-3xl border-2 border-dashed ${className ?? "h-[560px] bg-white max-lg:h-[380px]"} ${over ? "border-brand bg-brand-weak/40" : "border-[#b0c9f5]"}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length && input.current) {
          input.current.files = e.dataTransfer.files;
          send();
        }
      }}
    >
      {campaignId && <input type="hidden" name="campaignId" value={campaignId} />}
      <input ref={input} type="file" name="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.length && send()} />
      <span className="grid size-24 place-items-center rounded-full bg-brand-weak text-brand"><IconImage size={44} /></span>
      <p className="text-[22px] font-bold text-ink">{busy ? "올리는 중이에요" : title}</p>
      <p className="text-[15px] text-sub2">JPG&nbsp;&nbsp;PNG&nbsp;&nbsp;WEBP</p>
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="h-[52px] w-60 rounded-xl bg-brand text-[16px] font-medium text-white hover:bg-brand-strong disabled:opacity-50">{cta}</button>
    </div>
  );
}
