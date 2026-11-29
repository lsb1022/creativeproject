"use client";

import { useRef, useState } from "react";
import { IconCalendar, IconPin } from "./icons";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const long = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;

type Props = { districts: readonly string[]; district: string; startDate: string; minDate: string; weeks: number; budget: number; locationLine: string; qrUrl: string };

/** 조건 화면의 동네, 기간, 예산, 가게 위치 안내 */
export function ConditionFields(p: Props) {
  const [district, setDistrict] = useState(p.district);
  const [start, setStart] = useState(p.startDate);
  const [weeks, setWeeks] = useState(p.weeks);
  const [budget, setBudget] = useState(p.budget);
  const date = useRef<HTMLInputElement>(null);
  const s = new Date(start + "T00:00:00");
  const e = new Date(s.getTime() + (weeks * 7 - 1) * 86_400_000);
  const pct = ((budget - 100) / (2000 - 100)) * 100;
  return (
    <>
      <section>
        <h2 className="mb-2.5 text-[20px] font-bold">동네</h2>
        <label className="relative flex h-14 items-center gap-2.5 rounded-xl bg-bg px-4">
          <IconPin size={20} className="text-body" />
          <span className="flex-1 text-[17px] font-medium">{district} 주변</span>
          <span className="text-[15px] font-medium text-brand-strong">바꾸기</span>
          <select name="district" value={district} onChange={(ev) => setDistrict(ev.target.value)} aria-label="동네" className="absolute inset-0 cursor-pointer opacity-0">
            {p.districts.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
      </section>
      <section>
        <h2 className="mb-2.5 text-[20px] font-bold">기간</h2>
        <div className="flex h-14 items-center gap-2.5 rounded-xl bg-bg px-4">
          <button type="button" onClick={() => date.current?.showPicker()} className="relative flex flex-1 items-center gap-2.5 text-left">
            <IconCalendar size={20} className="text-body" />
            <span className="text-[17px] font-bold max-sm:text-[15px]">{long(s)} – {long(e)}</span>
            <input ref={date} type="date" name="startDate" min={p.minDate} value={start} onChange={(ev) => ev.target.value && setStart(ev.target.value)} aria-label="시작일" className="pointer-events-none absolute bottom-0 left-0 size-px opacity-0" />
          </button>
          <label className="relative text-[15px] font-medium text-sub2">
            {weeks * 7}일
            <select name="weeks" value={weeks} onChange={(ev) => setWeeks(Number(ev.target.value))} aria-label="기간" className="absolute inset-0 cursor-pointer opacity-0">
              {[4, 8, 12].map((w) => <option key={w} value={w}>{w}주</option>)}
            </select>
          </label>
        </div>
      </section>
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-[20px] font-bold">총예산</h2>
          <span className="text-[24px] font-bold text-brand-strong max-sm:text-[20px]">{budget >= 2000 ? "상관없음" : `${budget.toLocaleString("ko-KR")}만원 이내`}</span>
        </div>
        <div className="relative mt-1 h-9">
          <div className="absolute inset-x-0 top-3.5 h-2 rounded bg-brand-weak" />
          <div className="absolute left-0 top-3.5 h-2 rounded bg-brand" style={{ width: `${pct}%` }} />
          <span className="pointer-events-none absolute top-0.5 size-8 -translate-x-1/2 rounded-full border-2 border-brand bg-white shadow-[0_2px_6px_rgba(0,0,0,0.12)]" style={{ left: `${pct}%` }} />
          <input type="range" name="budget" min={100} max={2000} step={50} value={budget} onChange={(ev) => setBudget(Number(ev.target.value))} aria-label="총예산" className="absolute inset-0 w-full cursor-pointer opacity-0" />
        </div>
        <div className="mt-1 flex justify-between text-[13px] text-sub2"><span>100만원</span><span>2,000만원+</span></div>
      </section>
      <section>
        <div className="mb-2.5 flex items-baseline gap-2 max-lg:flex-col max-lg:gap-1">
          <h2 className="text-[20px] font-bold">가게 위치 안내</h2>
          <span className="text-[14px] text-mute">광고에 꼭 들어가요. 이 건물에 가게가 있다고 오해하지 않게요</span>
        </div>
        <div className="flex gap-3 max-sm:flex-col">
          <label className="flex h-14 flex-[418] items-center max-sm:flex-none gap-2.5 rounded-xl bg-bg px-4">
            <span className="shrink-0 text-[14px] font-medium text-mute">위치 문구</span>
            <input name="locationLine" defaultValue={p.locationLine} required placeholder="홍대입구역 3번 출구, 도보 3분" className="min-w-0 flex-1 bg-transparent text-[16px] font-bold placeholder:font-medium placeholder:text-faint focus:outline-none" />
          </label>
          <label className="flex h-14 flex-[290] items-center max-sm:flex-none gap-2.5 rounded-xl bg-bg px-4">
            <span className="shrink-0 text-[14px] font-medium text-mute">QR 주소</span>
            <input name="qrUrl" defaultValue={p.qrUrl.replace(/^https?:\/\//, "")} required placeholder="haeum.kr/map" className="min-w-0 flex-1 bg-transparent text-[16px] font-bold placeholder:font-medium placeholder:text-faint focus:outline-none" />
          </label>
        </div>
      </section>
    </>
  );
}
