"use client";

import { useState } from "react";

type Item = { key: string; label: string; hint: string };

/** 어울림 채점표. 다섯 항목을 5칸 막대로 매기고 합계와 통과 여부를 바로 보여준다. */
export function ScoreCard({ items, initial, initialRequired, initialNote, pass }: { items: readonly Item[]; initial: Record<string, number | undefined>; initialRequired: boolean; initialNote: string; pass: number }) {
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(items.map((i) => [i.key, initial[i.key] ?? 0])));
  const [required, setRequired] = useState(initialRequired);
  const done = items.every((i) => scores[i.key] > 0);
  const total = items.reduce((a, i) => a + scores[i.key], 0) * 4;
  const ok = done && total >= pass && required;
  return (
    <>
      <div className="flex flex-col gap-2">
        {items.map((i) => {
          const v = scores[i.key];
          const low = v > 0 && v <= 2;
          return (
            <div key={i.key} className="flex h-10 items-center gap-3 rounded-[10px] bg-bg px-3.5" title={i.hint}>
              <input type="hidden" name={i.key} value={v || ""} />
              <span className="flex-1 text-[15px] font-bold">{i.label}</span>
              <span className="flex gap-1" role="radiogroup" aria-label={i.label}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} role="radio" aria-checked={v === n} aria-label={`${n}점`} onClick={() => setScores({ ...scores, [i.key]: n })} className="grid h-8 w-[26px] place-items-center">
                    <span className={`h-2 w-[22px] rounded-full ${n <= v ? (low ? "bg-warn" : "bg-brand") : "bg-line"}`} />
                  </button>
                ))}
              </span>
              <span className={`w-9 text-right text-[15px] font-bold ${low ? "text-[#c96a00]" : ""}`}>{v || "–"} / 5</span>
            </div>
          );
        })}
        <label className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-[10px] px-3.5 py-2 ${required ? "bg-[#f0faf6] text-[#029359]" : "bg-bg text-body"}`}>
          <input type="checkbox" name="required" checked={required} onChange={(e) => setRequired(e.target.checked)} className="size-5 accent-[#03b26c]" />
          <span className="text-[15px] font-bold">필수 조건</span>
          <span className="ml-auto text-right text-[13px] font-medium">위치 문구, QR, 공통 틀, 간판과 분리</span>
        </label>
        <div className={`flex h-11 items-center justify-between rounded-[10px] px-3.5 text-[15px] ${!done ? "bg-bg text-sub" : ok ? "bg-brand-weak text-brand-strong" : "bg-danger-weak text-danger"}`}>
          <span>합계</span>
          <b>{done ? `${total}점, 기준 ${pass}점` : "다섯 항목을 모두 매겨주세요"}</b>
        </div>
      </div>
      <input name="note" defaultValue={initialNote} className="field" placeholder="광고주에게 남길 말 (선택)" aria-label="광고주에게 남길 말" />
      <button disabled={!done} className="h-[52px] w-full rounded-xl bg-brand text-[16px] font-medium text-white hover:bg-brand-strong disabled:opacity-40">{!done || ok ? "통과시키기" : "수정 요청과 시안 보내기"}</button>
    </>
  );
}
