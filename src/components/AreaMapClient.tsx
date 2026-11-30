"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { loadKakao } from "@/lib/kakao";
import { IconHand, IconSpark } from "./icons";
import { KakaoMap } from "./KakaoMap";

export type Area = { lat: number; lng: number; radiusM: number };
type Point = { id: string; lat: number; lng: number; label: string };

/** 지도 위에서 끌어서 원을 그린다. 누른 곳이 가운데, 끈 거리가 반경이다. */
function Draw({ active, onDraw, onDone }: { active: boolean; onDraw: (a: Area) => void; onDone: () => void }) {
  const map = useMap();
  const center = useRef<L.LatLng | null>(null);
  useEffect(() => {
    if (active) map.dragging.disable();
    else map.dragging.enable();
    map.getContainer().style.cursor = active ? "crosshair" : "";
  }, [active, map]);
  useMapEvents({
    mousedown: (e) => { if (active) center.current = e.latlng; },
    mousemove: (e) => { if (active && center.current) onDraw({ lat: center.current.lat, lng: center.current.lng, radiusM: Math.max(50, center.current.distanceTo(e.latlng)) }); },
    mouseup: () => { if (active && center.current) { center.current = null; onDone(); } },
  });
  return null;
}

export default function AreaMapClient({ initial, center, points, nameFor, onApply, onClose }: { initial: Area | null; center: [number, number]; points: Point[]; nameFor: (lat: number, lng: number) => string; onApply: (a: Area, name: string) => void; onClose: () => void }) {
  const [area, setArea] = useState<Area | null>(initial);
  const [drawing, setDrawing] = useState(!initial);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [kakao, setKakao] = useState<any | null | undefined>(undefined);
  useEffect(() => { loadKakao().then(setKakao); }, []);
  const done = area && !drawing;
  const name = area ? nameFor(area.lat, area.lng) : "";
  const inside = area ? points.filter((p) => L_distance([area.lat, area.lng], [p.lat, p.lng]) <= area.radiusM).length : 0;
  return (
    <div className="absolute inset-0 z-20 overflow-hidden rounded-3xl bg-fill">
      {kakao === undefined ? null : kakao ? (
        <KakaoMap kakao={kakao} center={initial ? [initial.lat, initial.lng] : center} zoom={15} points={points} area={area} drawing={drawing} onDraw={setArea} onDrawEnd={() => setDrawing(false)} className="size-full" />
      ) : (
        <MapContainer center={initial ? [initial.lat, initial.lng] : center} zoom={15} scrollWheelZoom className="size-full" zoomControl={false}>
          <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {points.map((p) => (
            <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={7} pathOptions={{ color: "#fff", weight: 2, fillColor: "#191f28", fillOpacity: 1 }}>
              <Tooltip direction="top" offset={[0, -6]}>{p.label}</Tooltip>
            </CircleMarker>
          ))}
          {area && <Circle center={[area.lat, area.lng]} radius={area.radiusM} pathOptions={{ color: "#3182f6", weight: 2.5, dashArray: "8 7", fillColor: "#3182f6", fillOpacity: 0.14 }} />}
          {area && <CircleMarker center={[area.lat, area.lng]} radius={7} pathOptions={{ color: "#fff", weight: 3, fillColor: "#3182f6", fillOpacity: 1 }} />}
          <Draw active={drawing} onDraw={setArea} onDone={() => setDrawing(false)} />
        </MapContainer>
      )}
      {done ? (
        <div className="pointer-events-none absolute left-5 top-5 z-[500] rounded-2xl bg-white px-5 py-3.5 shadow-[0_4px_16px_rgba(0,0,0,0.14)]">
          <p className="flex items-center gap-1.5 text-[13px] font-bold text-brand-strong"><IconSpark size={14} />그린 범위</p>
          <p className="mt-0.5 text-[18px] font-bold">{name} 주변</p>
          <p className="text-[14px] text-body">가운데에서 반경 약 {Math.round(area.radiusM / 10) * 10}m, 등록된 벽 {inside}곳</p>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-1/2 top-5 z-[500] flex h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-[15px] font-bold shadow-[0_4px_16px_rgba(0,0,0,0.14)]"><IconHand size={18} />지도를 끌어서 범위를 그려요</div>
      )}
      <div className="absolute inset-x-5 bottom-5 z-[500] flex gap-3">
        {done ? (
          <>
            <button type="button" onClick={() => { setArea(null); setDrawing(true); }} className="h-[52px] w-[180px] rounded-xl bg-white text-[16px] font-medium shadow-[0_4px_16px_rgba(0,0,0,0.14)] max-sm:w-auto max-sm:flex-1">다시 그리기</button>
            <button type="button" onClick={() => onApply(area, name)} className="h-[52px] flex-1 rounded-xl bg-brand text-[16px] font-medium text-white shadow-[0_4px_16px_rgba(0,0,0,0.14)] hover:bg-brand-strong">이 동네로</button>
          </>
        ) : (
          <button type="button" onClick={onClose} className="ml-auto h-[44px] rounded-xl bg-white px-5 text-[15px] font-medium shadow-[0_4px_16px_rgba(0,0,0,0.14)]">취소</button>
        )}
      </div>
    </div>
  );
}

function L_distance(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.asin(Math.sqrt(h));
}
