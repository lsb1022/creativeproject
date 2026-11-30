"use client";

import { useState } from "react";
import { IconPin } from "./icons";
import dynamic from "next/dynamic";
import type { Area } from "./AreaMapClient";
import { PeriodPicker } from "./PeriodPicker";

const AreaMap = dynamic(() => import("./AreaMapClient"), { ssr: false, loading: () => <div className="absolute inset-0 z-20 animate-pulse rounded-3xl bg-fill" /> });

/** 가장 가까운 동네 이름 */
function nearest(centers: Record<string, [number, number]>, lat: number, lng: number) {
  return Object.entries(centers).reduce((best, [name, c]) => (Math.hypot(c[0] - lat, (c[1] - lng) * 0.79) < Math.hypot(best[1][0] - lat, (best[1][1] - lng) * 0.79) ? ([name, c] as [string, [number, number]]) : best), Object.entries(centers)[0])[0];
}


type Props = { centers: Record<string, [number, number]>; points: { id: string; lat: number; lng: number; label: string }[]; area: Area | null; district: string; startDate: string; minDate: string; weeks: number; budget: number; locationLine: string; qrUrl: string };

/** 조건 화면의 동네, 기간, 예산, 가게 위치 안내 */
export function ConditionFields(p: Props) {
  const [district, setDistrict] = useState(p.district);
  const [area, setArea] = useState<Area | null>(p.area);
  const [mapOpen, setMapOpen] = useState(false);
  const [budget, setBudget] = useState(p.budget);
  const pct = ((budget - 100) / (2000 - 100)) * 100;
  return (
    <>
      <section>
        <h2 className="mb-2.5 text-[20px] font-bold">동네</h2>
        <button type="button" onClick={() => setMapOpen(true)} className="flex h-14 w-full items-center gap-2.5 rounded-xl bg-bg px-4 text-left">
          <IconPin size={20} className="text-body" />
          <span className="flex-1 text-[17px] font-medium">{district} 주변{area && <span className="ml-2 text-[14px] text-sub2">반경 약 {Math.round(area.radiusM / 10) * 10}m</span>}</span>
          <span className="text-[15px] font-medium text-brand-strong">지도에서 바꾸기</span>
        </button>
        <input type="hidden" name="district" value={district} />
        <input type="hidden" name="areaLat" value={area?.lat ?? ""} />
        <input type="hidden" name="areaLng" value={area?.lng ?? ""} />
        <input type="hidden" name="areaRadiusM" value={area?.radiusM ?? ""} />
        {mapOpen && <AreaMap initial={area} center={p.centers[district] ?? [37.5572, 126.9245]} points={p.points} nameFor={(lat, lng) => nearest(p.centers, lat, lng)} onClose={() => setMapOpen(false)} onApply={(a, name) => { setArea(a); setDistrict(name); setMapOpen(false); }} />}
      </section>
      <section>
        <h2 className="mb-2.5 text-[20px] font-bold">기간</h2>
        <PeriodPicker startDate={p.startDate} weeks={p.weeks} minDate={p.minDate} />
      </section>
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-[20px] font-bold">총예산</h2>
          <span className="text-[24px] font-bold text-brand-strong max-sm:text-[20px]">{budget >= 2000 ? "상관없음" : `${budget.toLocaleString("ko-KR")}만원 이내`}</span>
        </div>
        <div className="mt-1 flex items-center gap-3">
          <button type="button" aria-label="예산 50만원 줄이기" disabled={budget <= 100} onClick={() => setBudget(Math.max(100, budget - 50))} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-[22px] font-medium leading-none text-body hover:bg-line disabled:opacity-40">−</button>
          <div className="relative h-9 flex-1">
            <div className="absolute inset-x-0 top-3.5 h-2 rounded bg-brand-weak" />
            <div className="absolute left-0 top-3.5 h-2 rounded bg-brand" style={{ width: `${pct}%` }} />
            <span className="pointer-events-none absolute top-0.5 size-8 -translate-x-1/2 rounded-full border-2 border-brand bg-white shadow-[0_2px_6px_rgba(0,0,0,0.12)]" style={{ left: `${pct}%` }} />
            <input type="range" name="budget" min={100} max={2000} step={50} value={budget} onChange={(ev) => setBudget(Number(ev.target.value))} aria-label="총예산" className="absolute inset-0 w-full cursor-pointer opacity-0" />
          </div>
          <button type="button" aria-label="예산 50만원 늘리기" disabled={budget >= 2000} onClick={() => setBudget(Math.min(2000, budget + 50))} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-[22px] font-medium leading-none text-body hover:bg-line disabled:opacity-40">+</button>
        </div>
        <div className="mt-1 flex justify-between px-[52px] text-[13px] text-sub2"><span>100만원</span><span>2,000만원+</span></div>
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
