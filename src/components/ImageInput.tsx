"use client";

import { useState } from "react";

export function ImageInput({ name, hint, tall, className }: { name: string; hint: string; tall?: boolean; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  return (
    <label className={`relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-card border-2 border-dashed border-line bg-bg text-center hover:border-brand ${className ?? (tall ? "min-h-[420px]" : "min-h-64")}`}>
      <input
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          setUrl(f ? URL.createObjectURL(f) : null);
          setFileName(f?.name ?? "");
        }}
      />
      {url ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="absolute inset-0 size-full object-contain p-4" />
          <span className="absolute bottom-3 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-medium text-white">{fileName}</span>
        </>
      ) : (
        <>
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none"><rect x="5" y="8" width="30" height="24" rx="4" stroke="#b0b8c1" strokeWidth="2" /><circle cx="14" cy="16" r="3" stroke="#b0b8c1" strokeWidth="2" /><path d="m7 28 9-8 7 6 4-3 6 5" stroke="#b0b8c1" strokeWidth="2" strokeLinejoin="round" /></svg>
          <span className="mt-3 text-[15px] font-semibold text-body">눌러서 파일 고르기</span>
          <span className="mt-1 text-sm text-mute">{hint}</span>
        </>
      )}
    </label>
  );
}
