/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { loadKakao } from "@/lib/kakao";
import { Map } from "./Map";

const tab = (on: boolean) => `grid h-8 place-items-center rounded-lg px-3 text-[13px] font-bold ${on ? "bg-ink text-white" : "text-sub"}`;

/** 거리뷰를 그 건물 쪽으로 돌려 띄운다. 가까운 곳부터 넓혀 가며 찍힌 자리를 찾고, 없으면 onNone 을 부른다. */
function openRoadview(kakao: any, box: HTMLElement, lat: number, lng: number, label: string, onNone: () => void, known?: number | null, onFound?: (panoId: number) => void) {
  box.innerHTML = "";
  const pos = new kakao.maps.LatLng(lat, lng);
  const view = new kakao.maps.Roadview(box);
  const client = new kakao.maps.RoadviewClient();
  const radii = [40, 90, 180, 320];
  const show = (panoId: number) => {
    onFound?.(panoId);
    view.setPanoId(panoId, pos);
    kakao.maps.event.addListener(view, "init", () => {
      // 찍힌 자리에서 건물 쪽을 바라보고, 건물 전체가 들어오게 가장 넓게, 올려다본다 (카카오 로드뷰는 tilt 가 음수일 때 위를 본다)
      const from = view.getPosition(), rad = Math.PI / 180;
      const y = Math.sin((lng - from.getLng()) * rad) * Math.cos(lat * rad);
      const x = Math.cos(from.getLat() * rad) * Math.sin(lat * rad) - Math.sin(from.getLat() * rad) * Math.cos(lat * rad) * Math.cos((lng - from.getLng()) * rad);
      view.setViewpoint({ pan: (Math.atan2(y, x) / rad + 360) % 360, tilt: -22, zoom: -3 });
      // 어느 건물인지 알 수 있게 건물 자리에 이름표를 띄운다
      const tag = document.createElement("div");
      tag.textContent = label;
      tag.style.cssText = "background:#3182f6;color:#fff;font:700 14px Pretendard,system-ui,sans-serif;padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(0,0,0,.3);white-space:nowrap";
      const ov = new kakao.maps.CustomOverlay({ position: pos, content: tag, yAnchor: 1 });
      ov.setAltitude(9);
      ov.setMap(view);
    });
  };
  const find = (i: number) => client.getNearestPanoId(pos, radii[i], (panoId: number | null) => {
    if (!panoId) return i + 1 < radii.length ? find(i + 1) : onNone();
    show(panoId);
  });
  // 작은 창에서 이미 찾은 지점이 있으면 큰 창도 같은 지점을 쓴다
  if (known) show(known);
  else find(0);
}

/**
 * 벽 위치. 거리뷰(카카오 로드뷰)와 지도를 오갈 수 있고, 크게 볼 수 있다.
 * 거리뷰는 실제 주소가 있는 건물에서만 쓴다(road). 예시로 만든 건물은 그 자리에 같은 건물이 없어서 지도만 보여준다.
 */
export function WallLocation({ id, lat, lng, label, address, road: canRoad = true, className }: { id: string; lat: number; lng: number; label: string; address?: string; road?: boolean; className?: string }) {
  const [kakao, setKakao] = useState<any | null>(null);
  const [road, setRoad] = useState(canRoad);
  const [none, setNone] = useState(!canRoad);
  const [big, setBig] = useState(false);
  const [ready, setReady] = useState(false);
  const pano = useRef<number | null>(null);
  const el = useRef<HTMLDivElement>(null), bigEl = useRef<HTMLDivElement>(null);
  useEffect(() => { loadKakao().then((k) => { setKakao(k); setReady(true); }); }, []);
  useEffect(() => {
    if (!road || !kakao || !el.current) return;
    openRoadview(kakao, el.current, lat, lng, label, () => { setNone(true); setRoad(false); }, null, (id) => { pano.current = id; });
  }, [road, kakao, lat, lng, label]);
  useEffect(() => {
    if (!big || !kakao || !bigEl.current) return;
    openRoadview(kakao, bigEl.current, lat, lng, label, () => setBig(false), pano.current);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(false); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [big, kakao, lat, lng, label]);
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className ?? ""}`}>
      {!ready ? (
        <div className="size-full animate-pulse bg-fill" />
      ) : road && kakao ? (
        <div ref={el} className="size-full bg-fill" />
      ) : (
        <Map className="size-full" points={[{ id, lat, lng, label }]} zoom={16} />
      )}
      {kakao && canRoad && (
        <div className="absolute left-3 top-3 z-[500] flex gap-0.5 rounded-[10px] bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,0.14)]">
          <button type="button" disabled={none} title={none ? "이 근처에는 거리뷰가 없어요" : undefined} onClick={() => setRoad(true)} className={`${tab(road)} disabled:opacity-40`}>거리뷰</button>
          <button type="button" onClick={() => setRoad(false)} className={tab(!road)}>지도</button>
        </div>
      )}
      {kakao && road && (
        <button type="button" onClick={() => setBig(true)} className="absolute right-3 top-3 z-[500] flex h-10 items-center gap-1.5 rounded-[10px] bg-white px-3 text-[13px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.14)] hover:bg-bg">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M8.5 1.5h4v4M5.5 12.5h-4v-4M12.5 1.5 8 6M1.5 12.5 6 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>크게
        </button>
      )}
      {address && <p className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] truncate rounded-[10px] bg-white/95 px-3 py-2 text-[13px] font-bold text-ink shadow-[0_2px_10px_rgba(0,0,0,0.14)]">{address}</p>}
      {big && (
        <div className="fixed inset-0 z-[2000] grid place-items-center bg-black/55 p-6" onClick={(e) => e.target === e.currentTarget && setBig(false)}>
          <div className="pop relative h-[min(720px,calc(100vh-48px))] w-[min(1180px,calc(100vw-48px))] overflow-hidden rounded-3xl bg-fill" style={{ transformOrigin: "center" }}>
            <div ref={bigEl} className="size-full" />
            <p className="pointer-events-none absolute left-4 top-4 rounded-xl bg-white px-4 py-2.5 text-[15px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.16)]">{label}{address ? <span className="ml-2 font-medium text-sub">{address}</span> : null}</p>
            <button type="button" aria-label="닫기" onClick={() => setBig(false)} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white text-body shadow-[0_2px_10px_rgba(0,0,0,0.16)] hover:bg-bg"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m4.5 4.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
          </div>
        </div>
      )}
    </div>
  );
}
