/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { kakaoLevel, loadKakao } from "@/lib/kakao";
import { IconArrowRight, IconCheck, IconHand, IconSpark, IconUser } from "./icons";
import { Popover } from "./Popover";

export type FinderWall = { id: string; name: string; photo: string; lat: number; lng: number; exposure: string; total: number; footfall: number; href: string; district: string; over?: boolean };
type Area = { lat: number; lng: number; radiusM: number };

const man = (n: number) => `${Math.round(n / 10_000).toLocaleString("ko-KR")}만`;
const dist = (a: [number, number], b: [number, number]) => {
  const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.asin(Math.sqrt(h));
};
const HEAT = ["#ffd46b", "#ff9f43", "#f04452"];
let footfall: Promise<[number, number, number][]> | null = null;
/** [위도, 경도, 하루 보행량] 9,850지점. 출처: 서울시 유동인구 조사 (서울 열린데이터광장 OA-21704, OA-21707) */
const footfallPoints = () => (footfall ??= fetch("/data/footfall.json").then((r) => r.json()).catch(() => []));

/** 카카오 지도 위에 벽(점), 가격표, 유동인구, 끌어서 그린 범위를 그린다 */
function FinderMap({ kakao, walls, center, heat, area, rings, drawing, selected, priced, onSelect, onDraw, onDrawEnd, className, card }: {
  kakao: any; walls: FinderWall[]; center: [number, number]; heat: boolean; area: Area | null; rings: number[]; drawing: boolean; selected: string | null; priced: Set<string>;
  onSelect: (id: string | null) => void; onDraw: (a: Area) => void; onDrawEnd: () => void; className?: string; card?: ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<{ marks: any[]; heat: any[]; area: any[] }>({ marks: [], heat: [], area: [] });
  const [cardBox, setCardBox] = useState<HTMLDivElement | null>(null);
  const cb = useRef({ onSelect, onDraw, onDrawEnd, drawing });
  useEffect(() => { cb.current = { onSelect, onDraw, onDrawEnd, drawing }; });

  useEffect(() => {
    const m = new kakao.maps.Map(el.current, { center: new kakao.maps.LatLng(center[0], center[1]), level: kakaoLevel(15) });
    m.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.BOTTOMRIGHT);
    map.current = m;
    // 지도 빈 곳을 누르면 고른 벽을 놓는다 (벽 표시와 카드는 clickable 이라 이 이벤트가 오지 않는다)
    kakao.maps.event.addListener(m, "click", () => { if (!cb.current.drawing) cb.current.onSelect(null); });
    const box = el.current!;
    let start: [number, number] | null = null, moved = false;
    const at = (ev: PointerEvent): [number, number] => {
      const r = box.getBoundingClientRect(), z = parseFloat(document.documentElement.style.zoom) || 1;
      const ll = m.getProjection().coordsFromContainerPoint(new kakao.maps.Point((ev.clientX - r.left) / z, (ev.clientY - r.top) / z));
      return [ll.getLat(), ll.getLng()];
    };
    const down = (ev: PointerEvent) => { if (cb.current.drawing && !(ev.target as HTMLElement).closest("[data-mark]")) { start = at(ev); moved = false; box.setPointerCapture(ev.pointerId); } };
    const move = (ev: PointerEvent) => { if (start) { const r = dist(start, at(ev)); if (r > 40) { moved = true; cb.current.onDraw({ lat: start[0], lng: start[1], radiusM: r }); } } };
    const up = () => { if (start) { start = null; if (moved) cb.current.onDrawEnd(); } };
    box.addEventListener("pointerdown", down, true); box.addEventListener("pointermove", move, true); box.addEventListener("pointerup", up, true);
    return () => { box.removeEventListener("pointerdown", down, true); box.removeEventListener("pointermove", move, true); box.removeEventListener("pointerup", up, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { map.current?.setDraggable(!drawing); if (el.current) el.current.style.cursor = drawing ? "crosshair" : ""; }, [drawing]);

  // 벽: 기본은 점, 가격을 보여줄 벽은 가격표
  useEffect(() => {
    const m = map.current; if (!m) return;
    layer.current.marks.forEach((o) => o.setMap(null));
    layer.current.marks = walls.map((w) => {
      const on = selected === w.id, pill = on || priced.has(w.id);
      const b = document.createElement("button");
      b.type = "button"; b.dataset.mark = w.id; b.setAttribute("aria-label", w.name);
      b.style.cssText = pill
        ? `font:700 14px/1 Pretendard,system-ui,sans-serif;padding:9px 12px;border-radius:12px;border:0;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.2);white-space:nowrap;background:${on ? "#3182f6" : "#fff"};color:${on ? "#fff" : "#191f28"}`
        : "width:16px;height:16px;border-radius:50%;background:#fff;border:2.5px solid #3182f6;cursor:pointer;padding:0;box-shadow:0 1px 3px rgba(0,0,0,.2)";
      if (pill) b.textContent = man(w.total);
      b.onclick = () => cb.current.onSelect(w.id);
      return new kakao.maps.CustomOverlay({ map: m, position: new kakao.maps.LatLng(w.lat, w.lng), content: b, clickable: true, zIndex: on ? 5 : pill ? 3 : 2 });
    });
  }, [walls, selected, priced, kakao]);

  // 고른 벽의 카드: 그 벽 표시 바로 위에 붙인다
  useEffect(() => {
    const m = map.current, w = walls.find((x) => x.id === selected);
    if (!m || !w || !card) { setCardBox(null); return; }
    const box = document.createElement("div");
    // 내용은 나중에 그려지므로 크기를 몰라도 벽 표시 바로 위 가운데에 오도록 스스로 옮긴다
    box.style.cssText = "position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-100%);padding-bottom:30px";
    const pos = new kakao.maps.LatLng(w.lat, w.lng);
    const ov = new kakao.maps.CustomOverlay({ map: m, position: pos, content: box, xAnchor: 0, yAnchor: 0, clickable: true, zIndex: 6 });
    setCardBox(box);
    // 카드가 화면 밖으로 잘리지 않게 벽을 조금 아래쪽에 두고 옮긴다
    const proj = m.getProjection(), pt = proj.containerPointFromCoords(pos), el0 = el.current!;
    if (pt.y < 190 || pt.x < 230 || pt.x > el0.clientWidth - 230 || pt.y > el0.clientHeight - 40) m.panTo(proj.coordsFromContainerPoint(new kakao.maps.Point(pt.x, pt.y - 80)));
    return () => { ov.setMap(null); setCardBox(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, walls, kakao, Boolean(card)]);

  // 유동인구: 서울시 유동인구 조사 지점별 하루(07–21시) 보행량. 화면에 보이는 지점만 그린다
  useEffect(() => {
    const m = map.current; if (!m) return;
    const clear = () => { layer.current.heat.forEach((o) => o.setMap(null)); layer.current.heat = []; };
    clear();
    if (!heat) return;
    let pts: [number, number, number][] = [], off = false;
    const draw = () => {
      if (off) return;
      clear();
      const bd = m.getBounds(), sw = bd.getSouthWest(), ne = bd.getNorthEast(), grow = Math.pow(1.7, Math.max(0, m.getLevel() - 4));
      const floor = m.getLevel() >= 7 ? 4000 : 1500;
      const seen = pts.filter((p) => p[2] >= floor && p[0] > sw.getLat() && p[0] < ne.getLat() && p[1] > sw.getLng() && p[1] < ne.getLng()).sort((x, y) => y[2] - x[2]).slice(0, 500);
      for (const [lat, lng, n] of seen) {
        const i = n >= 10000 ? 2 : n >= 4000 ? 1 : 0, c = new kakao.maps.LatLng(lat, lng);
        if (i === 2) layer.current.heat.push(new kakao.maps.Circle({ map: m, center: c, radius: 110 * grow, strokeWeight: 0, fillColor: HEAT[1], fillOpacity: 0.16, zIndex: 1 }));
        layer.current.heat.push(new kakao.maps.Circle({ map: m, center: c, radius: [38, 52, 62][i] * grow, strokeWeight: 0, fillColor: HEAT[i], fillOpacity: [0.3, 0.34, 0.4][i], zIndex: 1 }));
      }
    };
    footfallPoints().then((p) => { pts = p; draw(); });
    kakao.maps.event.addListener(m, "idle", draw);
    return () => { off = true; kakao.maps.event.removeListener(m, "idle", draw); };
  }, [heat, kakao]);

  // 그린 범위와 바깥 고리(500m, 1km)
  useEffect(() => {
    const m = map.current; if (!m) return;
    layer.current.area.forEach((o) => o.setMap(null)); layer.current.area = [];
    if (!area) return;
    const c = new kakao.maps.LatLng(area.lat, area.lng);
    const list = rings.length ? rings : [area.radiusM];
    list.forEach((r, i) => {
      layer.current.area.push(new kakao.maps.Circle({ map: m, center: c, radius: r, strokeWeight: i === 0 ? 3 : 1.5, strokeColor: "#3182f6", strokeOpacity: 1, strokeStyle: "dashed", fillColor: "#3182f6", fillOpacity: i === 0 ? 0.12 : 0.03 }));
      if (rings.length) {
        const tag = document.createElement("span");
        tag.style.cssText = `font:700 12px/1 Pretendard,system-ui,sans-serif;padding:5px 9px;border-radius:999px;white-space:nowrap;${i === 0 ? "background:#3182f6;color:#fff" : "background:#fff;color:#1b64da;box-shadow:0 1px 4px rgba(0,0,0,.18)"}`;
        tag.textContent = r >= 1000 ? `${r / 1000}km` : `${r}m`;
        const dLat = (r / 6_371_000) * (180 / Math.PI) * 0.7, dLng = dLat / Math.cos(area.lat * Math.PI / 180);
        layer.current.area.push(new kakao.maps.CustomOverlay({ map: m, position: new kakao.maps.LatLng(area.lat + dLat, area.lng + dLng), content: tag, zIndex: 4 }));
      }
    });
    const dot = document.createElement("div");
    dot.style.cssText = "width:16px;height:16px;border-radius:50%;background:#3182f6;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)";
    layer.current.area.push(new kakao.maps.CustomOverlay({ map: m, position: c, content: dot, zIndex: 4 }));
  }, [area, rings, kakao]);

  return <><div ref={el} className={className} style={{ touchAction: drawing ? "none" : undefined }} />{cardBox && card && createPortal(card, cardBox)}</>;
}

const SORTS = [["people", "사람 많은 순"], ["cheap", "금액 낮은 순"]] as const;
type Sort = (typeof SORTS)[number][0];
/** 정렬 고르기 */
function SortMenu({ value, onChange }: { value: Sort; onChange: (v: Sort) => void }) {
  return (
    <Popover
      triggerClass="flex h-9 items-center gap-1 rounded-[10px] pl-3 pr-2 text-[14px] font-medium text-body hover:bg-fill"
      trigger={<>{SORTS.find((x) => x[0] === value)![1]}<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></>}
      panelClass="right-0 top-10 w-48 p-1.5"
    >
      {SORTS.map(([k, l]) => (
        <button type="button" key={k} data-close onClick={() => onChange(k)} className={`flex h-11 w-full items-center justify-between rounded-[10px] px-3 text-[15px] hover:bg-bg ${value === k ? "font-bold text-brand-strong" : "font-medium text-body"}`}>
          {l}{value === k && <IconCheck size={18} strokeWidth={2.4} />}
        </button>
      ))}
    </Popover>
  );
}

export type FinderFilter = { size: "S" | "M" | "L"; weeks: number; budget: number };
const SIZES = [["S", "소형", "20㎡"], ["M", "중형", "60㎡"], ["L", "대형", "150㎡"]] as const;
const stepBtn = "grid size-11 shrink-0 place-items-center rounded-xl bg-fill text-[22px] font-medium text-body hover:bg-line disabled:opacity-40";
/** 벽 탐색 조건: 크기, 기간, 예산. 적용하면 주소의 값이 바뀌고 가격과 노출을 다시 계산한다. */
function FilterDialog({ filter }: { filter: FinderFilter }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [f, setF] = useState(filter);
  const BUDGET_STEP = 500_000;
  const apply = () => { ref.current?.close(); router.push(`/walls?size=${f.size}&weeks=${f.weeks}&budget=${f.budget}`); };
  return (
    <>
      <button type="button" aria-label="조건 바꾸기" onClick={() => { setF(filter); ref.current?.showModal(); }} className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_2px_10px_rgba(0,0,0,0.14)] hover:bg-bg">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2.5 5h13M5 9h8M7.5 13h3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
      </button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(480px,calc(100vw-32px))] rounded-[24px] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold">조건 바꾸기</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-body hover:bg-line"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
        </div>
        <p className="mt-5 text-[14px] font-medium text-sub">크기</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SIZES.map(([k, l, a]) => (
            <button type="button" key={k} aria-pressed={f.size === k} onClick={() => setF({ ...f, size: k })} className={`flex h-[64px] flex-col items-center justify-center rounded-xl text-[16px] font-bold ${f.size === k ? "bg-brand-weak text-brand-strong outline outline-2 -outline-offset-2 outline-brand" : "bg-fill text-body"}`}>
              {l}<span className="text-[13px] font-medium opacity-70">{a}</span>
            </button>
          ))}
        </div>
        <p className="mt-5 text-[14px] font-medium text-sub">기간</p>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="1주 줄이기" disabled={f.weeks <= 4} onClick={() => setF({ ...f, weeks: f.weeks - 1 })} className={stepBtn}>−</button>
          <p className="flex-1 text-center text-[22px] font-bold">{f.weeks}주</p>
          <button type="button" aria-label="1주 늘리기" disabled={f.weeks >= 12} onClick={() => setF({ ...f, weeks: f.weeks + 1 })} className={stepBtn}>+</button>
        </div>
        <p className="mt-5 text-[14px] font-medium text-sub">예산</p>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="예산 50만원 줄이기" disabled={f.budget <= 0} onClick={() => setF({ ...f, budget: Math.max(0, f.budget - BUDGET_STEP) })} className={stepBtn}>−</button>
          <p className="flex-1 text-center text-[22px] font-bold">{f.budget ? `${(f.budget / 10_000).toLocaleString("ko-KR")}만원 이내` : "상관없어요"}</p>
          <button type="button" aria-label="예산 50만원 늘리기" onClick={() => setF({ ...f, budget: f.budget + BUDGET_STEP })} className={stepBtn}>+</button>
        </div>
        <button type="button" onClick={apply} className="mt-6 h-[56px] w-full rounded-[14px] bg-brand text-[17px] font-bold text-white hover:bg-brand-strong">이 조건으로 보기</button>
      </dialog>
    </>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex h-10 items-center gap-2 rounded-full bg-white pl-3.5 pr-2.5 text-[14px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.14)]">
      <IconUser size={16} className={on ? "text-brand" : "text-sub"} /><span className={on ? "text-brand-strong" : "text-body"}>유동인구</span>
      <span className={`relative h-[22px] w-[38px] rounded-full transition-colors ${on ? "bg-brand" : "bg-[#d1d6db]"}`}><span className={`absolute top-[3px] size-4 rounded-full bg-white transition-all ${on ? "left-[19px]" : "left-[3px]"}`} /></span>
    </button>
  );
}
const Legend = () => (
  <div className="flex h-9 items-center gap-2 rounded-full bg-white px-3.5 text-[12px] font-medium shadow-[0_2px_10px_rgba(0,0,0,0.14)]" title="지점별 하루 보행량, 07–21시 (서울시 유동인구 조사)">
    <span className="text-sub">하루 1,500명</span><span className="h-1.5 w-16 rounded-full" style={{ background: `linear-gradient(90deg, ${HEAT.join(",")})` }} /><span className="font-bold text-danger">1만 명</span>
  </div>
);

function Row({ w, active, onHover, right, sub }: { w: FinderWall; active?: boolean; onHover?: () => void; right: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div onMouseEnter={onHover} className={`flex items-center gap-3 rounded-2xl p-2.5 ${active ? "bg-brand-weak" : "bg-bg"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={w.photo} alt="" className="h-[52px] w-[72px] shrink-0 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-bold">{w.name}</p>
        <p className="truncate text-[13px] text-sub">{sub ?? <>노출 {w.exposure} 회&nbsp;&nbsp;&nbsp;<b className="font-medium text-ink">총비용 {man(w.total)}원</b></>}</p>
      </div>
      {right}
    </div>
  );
}

/**
 * 지도에서 벽 찾기.
 * mode "direct": 광고 조건을 정한 뒤 직접 찾기 (범위를 그리면 가까운 순으로 묶고, 담아서 신청으로 간다)
 * mode "explore": 벽 탐색 (지도 전체, 왼쪽 목록, 고른 벽 카드)
 */
export function WallFinder({ mode, walls, center, chips = [], backHref, filter }: { mode: "direct" | "explore"; walls: FinderWall[]; center: [number, number]; chips?: string[]; backHref?: string; filter?: FinderFilter }) {
  const [kakao, setKakao] = useState<any | null | undefined>(undefined);
  const [heat, setHeat] = useState(true);
  const [area, setArea] = useState<Area | null>(null);
  const [drawing, setDrawing] = useState(mode === "direct");
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("people");
  const byPeople = sort === "people";
  useEffect(() => { loadKakao().then(setKakao); }, []);

  const done = Boolean(area) && !drawing;
  const withDist = useMemo(() => walls.map((w) => ({ w, d: area ? dist([area.lat, area.lng], [w.lat, w.lng]) : 0 })), [walls, area]);
  const RINGS = [500, 1000, 2000];
  const groups = done ? RINGS.map((r, i) => ({ r, items: withDist.filter((x) => x.d <= r && x.d > (i ? RINGS[i - 1] : -1)).sort((a, b) => a.d - b.d) })).filter((g) => g.items.length) : [];
  const priced = useMemo(() => new Set(mode === "explore" ? walls.filter((w) => !w.over).map((w) => w.id) : done ? withDist.filter((x) => x.d <= 1000).map((x) => x.w.id) : walls.slice().sort((a, b) => b.footfall - a.footfall).slice(0, 5).map((w) => w.id)), [mode, done, withDist, walls]);
  const sel = walls.find((w) => w.id === selected) ?? null;
  const list = walls.filter((w) => !w.over).filter((w) => !q || w.name.includes(q) || w.district.includes(q)).sort((a, b) => (byPeople ? b.footfall - a.footfall : a.total - b.total));
  const pickedWalls = walls.filter((w) => picked.includes(w.id));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const selCard = sel && (
    <div className="pop relative flex w-[380px] max-w-[calc(100vw-48px)] items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_8px_30px_rgba(0,0,0,0.2)]" style={{ transformOrigin: "bottom center", fontFamily: "inherit" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={sel.photo} alt="" className="h-[60px] w-[84px] shrink-0 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-bold text-ink">{sel.name}</p>
        <p className="truncate text-[13px] text-sub">노출 {sel.exposure} 회&nbsp;&nbsp;&nbsp;{sel.over ? <b className="font-medium text-danger">예산 초과 {man(sel.total)}원</b> : <>총비용 {man(sel.total)}원</>}</p>
      </div>
      <Link href={sel.href} className="grid h-10 shrink-0 place-items-center rounded-[10px] bg-brand px-4 text-[15px] font-bold text-white hover:bg-brand-strong">보기</Link>
      <span className="absolute -bottom-[7px] left-1/2 size-3.5 -translate-x-1/2 rotate-45 rounded-[3px] bg-white" />
    </div>
  );
  const mapNode = kakao === undefined ? (
    <div className="size-full animate-pulse bg-fill" />
  ) : kakao ? (
    <FinderMap kakao={kakao} walls={walls} center={center} heat={heat} area={area} rings={done && mode === "direct" ? [500, 1000] : []} drawing={drawing} selected={selected} priced={priced} onSelect={setSelected} onDraw={setArea} onDrawEnd={() => setDrawing(false)} className="size-full" card={mode === "explore" && sel ? selCard : undefined} />
  ) : (
    <div className="grid size-full place-items-center bg-fill px-6 text-center text-[15px] font-medium text-sub">지도를 불러오지 못했어요. 목록에서 벽을 골라주세요.</div>
  );
  const arrow = (href: string) => <Link href={href} aria-label="보기" className="grid size-8 shrink-0 place-items-center text-brand-strong"><IconArrowRight size={18} /></Link>;

  if (mode === "explore") {
    return (
      <div className="fixed inset-x-0 bottom-0 top-20 max-lg:top-14">
        <div className="absolute inset-0">{mapNode}</div>
        <div className="pointer-events-none absolute inset-0 z-10 flex gap-5 p-6 max-lg:flex-col-reverse max-lg:p-3 max-lg:pb-20">
          <aside className="pointer-events-auto flex w-[372px] shrink-0 flex-col rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] max-lg:max-h-[42vh] max-lg:w-full max-lg:p-4">
            <label className="flex h-11 items-center gap-2.5 rounded-xl bg-fill px-3.5">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="shrink-0 text-sub"><circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.7" /><path d="m12 12 3.5 3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="동네나 역 이름으로 찾기" aria-label="동네나 역 이름으로 찾기" className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-sub2 focus:outline-none" />
            </label>
            <div className="mb-2 mt-3 flex items-center justify-between">
              <p className="text-[17px] font-bold">{filter?.budget ? "예산 안의 벽" : "이 지역 벽"} <span className="text-brand-strong">{list.length}곳</span></p>
              <SortMenu value={sort} onChange={setSort} />
            </div>
            <div className="-mr-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
              {list.length === 0 && <p className="py-10 text-center text-[15px] text-sub2">찾는 이름의 벽이 없어요.</p>}
              {list.map((w) => <button type="button" key={w.id} onClick={() => setSelected(w.id)} className="text-left"><Row w={w} active={selected === w.id} right={<span className="grid size-8 shrink-0 place-items-center text-brand-strong"><IconArrowRight size={18} /></span>} /></button>)}
            </div>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start gap-2">
              <div className="pointer-events-auto flex flex-1 flex-wrap items-center gap-2">
                {filter && <FilterDialog filter={filter} />}
                {chips.map((c, i) => <span key={c} className={`flex h-9 items-center rounded-full px-3.5 text-[14px] font-medium shadow-[0_2px_10px_rgba(0,0,0,0.14)] ${i === 0 ? "bg-ink font-bold text-white" : "bg-white text-body"}`}>{c}</span>)}
              </div>
              <div className="pointer-events-auto"><Toggle on={heat} onChange={setHeat} /></div>
            </div>
            {heat && <div className="pointer-events-auto mt-auto self-start"><Legend /></div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-6 max-lg:flex-col">
      <div className="relative h-[640px] min-w-0 flex-1 overflow-hidden rounded-3xl bg-fill max-lg:h-[62vw] max-lg:min-h-[340px] max-lg:flex-none">
        {mapNode}
        {done && area ? (
          <div className="pointer-events-none absolute left-5 top-5 z-10 rounded-2xl bg-white px-5 py-3.5 shadow-[0_4px_16px_rgba(0,0,0,0.14)]">
            <p className="flex items-center gap-1.5 text-[13px] font-bold text-brand-strong"><IconSpark size={14} />그린 범위</p>
            <p className="mt-0.5 text-[18px] font-bold">가운데에서 반경 약 {Math.round(area.radiusM / 10) * 10}m</p>
            <p className="text-[14px] text-body">가까운 순서로 벽을 묶어 보여드려요</p>
          </div>
        ) : (
          <div className="pointer-events-none absolute left-1/2 top-5 z-10 flex h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-[15px] font-bold shadow-[0_4px_16px_rgba(0,0,0,0.14)]"><IconHand size={18} />지도를 끌어서 범위를 그려요</div>
        )}
        <div className="absolute right-5 top-5 z-10"><Toggle on={heat} onChange={setHeat} /></div>
        {heat && <div className="absolute bottom-5 left-5 z-10"><Legend /></div>}
      </div>
      <div className="flex h-[640px] w-[432px] shrink-0 flex-col rounded-3xl bg-white p-5 max-lg:h-auto max-lg:w-full">
        {done ? (
          <>
            <div className="mb-1 flex items-baseline justify-between">
              <p className="text-[17px] font-bold">가까운 순</p>
              <button type="button" onClick={() => { setArea(null); setDrawing(true); }} className="text-[14px] font-medium text-brand-strong">다시 그리기</button>
            </div>
            <div className="-mr-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
              {groups.length === 0 && <p className="py-12 text-center text-[15px] text-sub2">2km 안에 등록된 벽이 없어요. 다른 곳에 그려보세요.</p>}
              {groups.map((g, gi) => (
                <div key={g.r} className="flex flex-col gap-2">
                  <p className="mt-2 text-[14px] font-bold">{g.r >= 1000 ? `${g.r / 1000}km` : `${g.r}m`} 안 <span className="ml-1 font-normal text-sub">{gi === 0 ? `${g.items.length}곳` : `범위를 넓혀서 ${g.items.length}곳 더 찾았어요`}</span></p>
                  {g.items.map(({ w }) => {
                    const on = picked.includes(w.id);
                    return <Row key={w.id} w={w} active={on} onHover={() => setSelected(w.id)} sub={<>노출 {w.exposure} 회&nbsp;&nbsp;&nbsp;<b className="text-brand-strong">{man(w.total)}원</b></>} right={<button type="button" onClick={() => toggle(w.id)} aria-pressed={on} className={`h-9 shrink-0 rounded-[10px] px-3 text-[14px] font-bold ${on ? "bg-brand text-white" : "border border-line bg-white text-ink"}`}>{on ? "✓ 담김" : "+ 담기"}</button>} />;
                  })}
                </div>
              ))}
            </div>
            <div className="mt-3 flex h-[68px] shrink-0 items-center gap-3 rounded-2xl bg-ink px-5 text-white">
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-bold">담은 벽 {pickedWalls.length}곳</p>
                <p className="text-[13px] opacity-70">{pickedWalls.length ? `합계 ${man(pickedWalls.reduce((a, w) => a + w.total, 0))}원` : "마음에 드는 벽을 담아보세요"}</p>
              </div>
              {pickedWalls[0] && <Link href={pickedWalls[0].href} className="grid h-10 shrink-0 place-items-center rounded-[10px] bg-brand px-4 text-[15px] font-bold hover:bg-brand-strong">자리 확인하기</Link>}
            </div>
          </>
        ) : (
          <>
            <div className="mb-3 flex items-baseline justify-between"><p className="text-[18px] font-bold">등록된 벽</p><p className="text-[18px] font-bold text-brand-strong">{walls.length}곳</p></div>
            <div className="-mr-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
              {walls.map((w) => <Row key={w.id} w={w} active={selected === w.id} onHover={() => setSelected(w.id)} right={arrow(w.href)} />)}
            </div>
            {backHref && <Link href={backHref} className="mt-3 grid h-[52px] shrink-0 place-items-center rounded-xl bg-fill text-[16px] font-medium hover:bg-line">추천으로 돌아가기</Link>}
          </>
        )}
      </div>
    </div>
  );
}
