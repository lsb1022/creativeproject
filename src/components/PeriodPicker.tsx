"use client";

import { useState } from "react";
import { IconCalendar } from "./icons";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const DAY = 86_400_000;
const parse = (s: string) => new Date(s + "T00:00:00");
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const long = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
const short = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const MIN_WEEKS = 4, MAX_WEEKS = 12;

/** 끝나는 날을 주 단위(4~12주)로 맞춘다. 가격과 노출을 주 단위로 계산하기 때문이다. */
const weeksBetween = (s: Date, e: Date) => Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, Math.ceil((Math.round((e.getTime() - s.getTime()) / DAY) + 1) / 7)));

function Month({ year, month, min, start, end, onPick }: { year: number; month: number; min: Date; start: Date | null; end: Date | null; onPick: (d: Date) => void }) {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))];
  return (
    <div className="flex-1">
      <p className="text-center text-[17px] font-bold">{year}년 {month + 1}월</p>
      <div className="mt-2 grid grid-cols-7 text-center text-[13px] text-sub">{DOW.map((d, i) => <span key={d} className={`py-1 ${i === 0 ? "text-danger" : ""}`}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const t = d.getTime(), off = t < min.getTime();
          const isStart = start && t === start.getTime(), isEnd = end && t === end.getTime();
          const inRange = start && end && t >= start.getTime() && t <= end.getTime();
          return (
            <button
              key={i}
              type="button"
              disabled={off}
              onClick={() => onPick(d)}
              className={`relative grid h-10 place-items-center text-[15px] font-medium ${inRange ? "bg-brand-weak" : ""} ${isStart && end ? "rounded-l-full" : ""} ${isEnd ? "rounded-r-full" : ""} ${off ? "text-[#c4cad1]" : d.getDay() === 0 && !isStart && !isEnd ? "text-danger" : "text-ink"}`}
            >
              <span className={`grid size-9 place-items-center rounded-full ${isStart || isEnd ? "bg-brand font-bold text-white" : off ? "" : "hover:bg-fill"}`}>{d.getDate()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 기간 고르기. 시작하는 날을 누르고 끝나는 날을 누른다. 값은 startDate(yyyy-mm-dd)와 weeks 로 폼에 실린다. */
export function PeriodPicker({ startDate, weeks, minDate }: { startDate: string; weeks: number; minDate: string }) {
  const min = parse(minDate);
  const [value, setValue] = useState({ start: parse(startDate), weeks });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ start: Date | null; end: Date | null }>({ start: null, end: null });
  const [view, setView] = useState(() => new Date(parse(startDate).getFullYear(), parse(startDate).getMonth(), 1));
  const end = add(value.start, value.weeks * 7 - 1);
  const next = new Date(view.getFullYear(), view.getMonth() + 1, 1);
  const canPrev = view.getTime() > new Date(min.getFullYear(), min.getMonth(), 1).getTime();

  const show = () => {
    setDraft({ start: value.start, end });
    setView(new Date(value.start.getFullYear(), value.start.getMonth(), 1));
    setOpen(true);
  };
  const pick = (d: Date) => {
    if (!draft.start || draft.end || d.getTime() <= draft.start.getTime()) return setDraft({ start: d, end: null });
    setDraft({ start: draft.start, end: add(draft.start, weeksBetween(draft.start, d) * 7 - 1) });
  };
  const draftDays = draft.start && draft.end ? Math.round((draft.end.getTime() - draft.start.getTime()) / DAY) + 1 : 0;

  return (
    <div className="relative">
      <input type="hidden" name="startDate" value={iso(value.start)} />
      <input type="hidden" name="weeks" value={value.weeks} />
      <button type="button" onClick={() => (open ? setOpen(false) : show())} aria-expanded={open} className={`flex h-14 w-full items-center gap-2.5 rounded-xl px-4 text-left ${open ? "bg-white outline outline-2 -outline-offset-2 outline-[#b0c9f5]" : "bg-bg"}`}>
        <IconCalendar size={20} className={open ? "text-brand" : "text-body"} />
        <span className="flex-1 text-[17px] font-bold max-sm:text-[15px]">{long(value.start)} – {long(end)}</span>
        <span className="text-[15px] font-medium text-sub2">{value.weeks * 7}일</span>
      </button>
      {open && (
        <div className="absolute inset-x-0 top-[66px] z-30 rounded-3xl bg-white p-5 shadow-[0_12px_40px_rgba(0,0,0,0.18)] max-sm:p-4">
          <p className="text-[19px] font-bold">{draft.start && !draft.end ? "끝나는 날을 눌러주세요" : "기간을 골라주세요"}</p>
          <div className="mt-3 flex items-start gap-3">
            <button type="button" aria-label="이전 달" disabled={!canPrev} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="mt-[-2px] grid size-8 shrink-0 place-items-center rounded-full bg-fill text-[15px] text-body disabled:opacity-40">←</button>
            <div className="flex min-w-0 flex-1 gap-6">
              <Month year={view.getFullYear()} month={view.getMonth()} min={min} start={draft.start} end={draft.end} onPick={pick} />
              <div className="flex flex-1 max-md:hidden"><Month year={next.getFullYear()} month={next.getMonth()} min={min} start={draft.start} end={draft.end} onPick={pick} /></div>
            </div>
            <button type="button" aria-label="다음 달" onClick={() => setView(next)} className="mt-[-2px] grid size-8 shrink-0 place-items-center rounded-full bg-fill text-[15px] text-body">→</button>
          </div>
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-bg px-4 py-2.5 text-[14px] text-body">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0"><path d="M8 2.2 14.3 13H1.7L8 2.2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><path d="M8 6.5v3M8 11.2v.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
            허가와 제작에 3주가 걸려서 {short(min)}부터 시작할 수 있어요. 기간은 4주부터 12주까지, 주 단위로 맞춰져요
          </p>
          <div className="mt-4 flex items-center gap-3 max-sm:flex-wrap">
            <p className="flex-1 text-[17px] font-bold max-sm:basis-full">
              {draft.start && draft.end ? <>{long(draft.start)} – {long(draft.end)}<span className="ml-3">{draftDays}일</span></> : draft.start ? `시작 ${long(draft.start)}` : "시작하는 날을 눌러주세요"}
            </p>
            <button type="button" onClick={() => setOpen(false)} className="h-[52px] w-[100px] rounded-xl bg-fill text-[16px] font-medium max-sm:flex-1">취소</button>
            <button
              type="button"
              disabled={!draft.start || !draft.end}
              onClick={() => { setValue({ start: draft.start!, weeks: draftDays / 7 }); setOpen(false); }}
              className="h-[52px] w-[120px] rounded-xl bg-brand text-[16px] font-medium text-white hover:bg-brand-strong disabled:bg-[#d1d6db] max-sm:flex-1"
            >
              적용
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
