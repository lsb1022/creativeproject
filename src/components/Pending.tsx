"use client";

import { useFormStatus } from "react-dom";

/** 폼을 보내는 동안 화면을 덮고 무엇을 하는 중인지 알려준다. 폼 안에 둔다. */
export function Pending({ title, sub }: { title: string; sub?: string }) {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50" role="status">
      <div className="w-[400px] rounded-3xl bg-white p-8 text-center">
        <div className="mx-auto size-11 animate-spin rounded-full border-4 border-brand-weak border-t-brand" />
        <p className="mt-5 text-[22px] font-bold">{title}</p>
        {sub && <p className="mt-2 text-[15px] text-sub">{sub}</p>}
      </div>
    </div>
  );
}
