"use client";

import { useRef, type ReactNode } from "react";
import { uploadAd } from "@/app/actions";
import { Pending } from "./Pending";

/** 누르면 바로 파일을 고르고, 고르면 곧바로 올린다. campaignId 가 있으면 그 광고의 파일을 바꾼다. */
export function UploadButton({ campaignId, className, children }: { campaignId?: string; className?: string; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <form action={uploadAd} className="contents">
      <Pending title="파일을 읽고 있어요" />
      {campaignId && <input type="hidden" name="campaignId" value={campaignId} />}
      <input ref={input} type="file" name="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => e.target.files?.length && e.target.form?.requestSubmit()} />
      <button type="button" onClick={() => input.current?.click()} className={className}>{children}</button>
    </form>
  );
}
