"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { IconCheck } from "./icons";

function Steps({ steps }: { steps: string[] }) {
  // 실제 진행률은 알 수 없어서, 걸리는 시간에 맞춰 차례로 넘긴다. 마지막 단계는 끝날 때까지 돈다
  const [at, setAt] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setAt((v) => Math.min(steps.length - 1, v + 1)), 6000);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <ul className="mt-6 flex flex-col gap-3 text-left">
      {steps.map((s, i) => (
        <li key={s} className={`flex items-center gap-3 text-[16px] ${i <= at ? "font-bold text-ink" : "text-mute"}`}>
          {i < at ? (
            <span className="grid size-6 place-items-center rounded-full bg-brand text-white"><IconCheck size={14} strokeWidth={2.6} /></span>
          ) : i === at ? (
            <span className="size-6 animate-spin rounded-full border-[3px] border-brand-weak border-t-brand" />
          ) : (
            <span className="size-6 rounded-full bg-fill" />
          )}
          {s}
        </li>
      ))}
    </ul>
  );
}

/** 폼을 보내는 동안 화면을 덮고 무엇을 하는 중인지 알려준다. 폼 안에 둔다. */
export function Pending({ title, sub, steps }: { title: string; sub?: string; steps?: string[] }) {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 px-4" role="status">
      <div className="w-full max-w-[400px] rounded-3xl bg-white p-8 text-center">
        {!steps && <div className="mx-auto size-11 animate-spin rounded-full border-4 border-brand-weak border-t-brand" />}
        <p className={`text-[22px] font-bold ${steps ? "text-left" : "mt-5"}`}>{title}</p>
        {sub && <p className={`mt-2 text-[15px] text-sub ${steps ? "text-left" : ""}`}>{sub}</p>}
        {steps && <Steps steps={steps} />}
      </div>
    </div>
  );
}
