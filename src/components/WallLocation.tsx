/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { loadKakao } from "@/lib/kakao";
import { Map } from "./Map";

const tab = (on: boolean) => `grid h-8 place-items-center rounded-lg px-3 text-[13px] font-bold ${on ? "bg-ink text-white" : "text-sub"}`;

/** 벽 위치. 지도와 거리뷰(카카오 로드뷰)를 오갈 수 있다. 거리뷰는 카카오 지도를 쓸 수 있을 때만 보인다. */
export function WallLocation({ id, lat, lng, label, className }: { id: string; lat: number; lng: number; label: string; className?: string }) {
  const [kakao, setKakao] = useState<any | null>(null);
  // 카카오 지도를 쓸 수 있으면 거리뷰부터 보여준다
  const [road, setRoad] = useState(true);
  const [none, setNone] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { loadKakao().then((k) => { setKakao(k); setReady(true); }); }, []);
  useEffect(() => {
    if (!road || !kakao || !el.current) return;
    el.current.innerHTML = "";
    const pos = new kakao.maps.LatLng(lat, lng);
    const view = new kakao.maps.Roadview(el.current);
    // 벽에서 가장 가까운 거리뷰 지점(반경 80m)을 찾는다
    new kakao.maps.RoadviewClient().getNearestPanoId(pos, 80, (panoId: number | null) => {
      if (panoId) {
        view.setPanoId(panoId, pos);
        // 거리뷰가 뜨면 찍힌 자리에서 벽 쪽을 바라보게 돌린다
        kakao.maps.event.addListener(view, "init", () => {
          const from = view.getPosition(), rad = Math.PI / 180;
          const y = Math.sin((lng - from.getLng()) * rad) * Math.cos(lat * rad);
          const x = Math.cos(from.getLat() * rad) * Math.sin(lat * rad) - Math.sin(from.getLat() * rad) * Math.cos(lat * rad) * Math.cos((lng - from.getLng()) * rad);
          view.setViewpoint({ pan: (Math.atan2(y, x) / rad + 360) % 360, tilt: 8, zoom: -1 });
        });
      }
      else {
        // 근처에 거리뷰가 없으면 지도로 넘어간다
        setNone(true);
        setRoad(false);
      }
    });
  }, [road, kakao, lat, lng]);
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className ?? ""}`}>
      {!ready ? (
        <div className="size-full animate-pulse bg-fill" />
      ) : road && kakao ? (
        <div ref={el} className="size-full bg-fill" />
      ) : (
        <Map className="size-full" points={[{ id, lat, lng, label }]} zoom={16} />
      )}
      {kakao && (
        <div className="absolute left-3 top-3 z-[500] flex gap-0.5 rounded-[10px] bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,0.14)]">
          <button type="button" disabled={none} title={none ? "이 근처에는 거리뷰가 없어요" : undefined} onClick={() => setRoad(true)} className={`${tab(road)} disabled:opacity-40`}>거리뷰</button>
          <button type="button" onClick={() => setRoad(false)} className={tab(!road)}>지도</button>
        </div>
      )}
    </div>
  );
}
