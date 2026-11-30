/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { loadKakao } from "@/lib/kakao";
import { Map } from "./Map";

const tab = (on: boolean) => `grid h-8 place-items-center rounded-lg px-3 text-[13px] font-bold ${on ? "bg-ink text-white" : "text-sub"}`;

/** 벽 위치. 지도와 거리뷰(카카오 로드뷰)를 오갈 수 있다. 거리뷰는 카카오 지도를 쓸 수 있을 때만 보인다. */
export function WallLocation({ id, lat, lng, label, className }: { id: string; lat: number; lng: number; label: string; className?: string }) {
  const [kakao, setKakao] = useState<any | null>(null);
  const [road, setRoad] = useState(false);
  const [none, setNone] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { loadKakao().then(setKakao); }, []);
  useEffect(() => {
    if (!road || !kakao || !el.current) return;
    el.current.innerHTML = "";
    const pos = new kakao.maps.LatLng(lat, lng);
    const view = new kakao.maps.Roadview(el.current);
    // 벽에서 가장 가까운 거리뷰 지점(반경 80m)을 찾는다
    new kakao.maps.RoadviewClient().getNearestPanoId(pos, 80, (panoId: number | null) => {
      if (panoId) view.setPanoId(panoId, pos);
      else setNone(true);
    });
  }, [road, kakao, lat, lng]);
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className ?? ""}`}>
      {road ? (
        <>
          <div ref={el} className="size-full bg-fill" />
          {none && <div className="absolute inset-0 grid place-items-center bg-fill text-[15px] font-medium text-sub">이 근처에는 거리뷰가 없어요</div>}
        </>
      ) : (
        <Map className="size-full" points={[{ id, lat, lng, label }]} zoom={16} />
      )}
      {kakao && (
        <div className="absolute left-3 top-3 z-[500] flex gap-0.5 rounded-[10px] bg-white p-1 shadow-[0_2px_10px_rgba(0,0,0,0.14)]">
          <button type="button" onClick={() => setRoad(false)} className={tab(!road)}>지도</button>
          <button type="button" onClick={() => { setNone(false); setRoad(true); }} className={tab(road)}>거리뷰</button>
        </div>
      )}
    </div>
  );
}
