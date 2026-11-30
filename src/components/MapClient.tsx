"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { loadKakao } from "@/lib/kakao";
import { KakaoMap } from "./KakaoMap";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMapEvents } from "react-leaflet";

export type MapPoint = { id: string; lat: number; lng: number; label: string; href?: string };

function Picker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function LeafletMap({ points = [], pick, picked: initial, center, zoom = 15, className }: { points?: MapPoint[]; pick?: boolean; picked?: [number, number]; center?: [number, number]; zoom?: number; className?: string }) {
  const [picked, setPicked] = useState<[number, number] | null>(initial ?? null);
  const c = center ?? (points[0] ? ([points[0].lat, points[0].lng] as [number, number]) : ([37.5568, 126.9237] as [number, number]));
  return (
    <div className={className}>
      <MapContainer center={c} zoom={zoom} scrollWheelZoom={false} className="size-full rounded-ctl" style={{ minHeight: 240 }}>
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={10}
            pathOptions={{ color: "#fff", weight: 3, fillColor: "#3182f6", fillOpacity: 1 }}
            eventHandlers={p.href ? { click: () => (window.location.href = p.href!) } : undefined}
          >
            <Tooltip direction="top" offset={[0, -8]} permanent={points.length <= 6}>{p.label}</Tooltip>
          </CircleMarker>
        ))}
        {pick && <Picker onPick={(lat, lng) => setPicked([lat, lng])} />}
        {picked && <CircleMarker center={picked} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#f04452", fillOpacity: 1 }} />}
      </MapContainer>
      {pick && (
        <>
          <input type="hidden" name="lat" value={picked?.[0] ?? ""} />
          <input type="hidden" name="lng" value={picked?.[1] ?? ""} />
          <p className="mt-2 text-sm text-sub">{picked ? "위치를 골랐어요. 다시 누르면 바뀌어요." : "지도에서 건물 위치를 눌러주세요."}</p>
        </>
      )}
    </div>
  );
}

type Props = { points?: MapPoint[]; pick?: boolean; picked?: [number, number]; center?: [number, number]; zoom?: number; className?: string };

/** 카카오 지도 키가 있으면 카카오 지도로, 없으면 OpenStreetMap 으로 그린다 */
export default function MapClient(p: Props) {
  // undefined: 확인 중, null: 카카오를 쓸 수 없음
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [kakao, setKakao] = useState<any | null | undefined>(undefined);
  const [picked, setPicked] = useState<[number, number] | null>(p.picked ?? null);
  useEffect(() => { loadKakao().then(setKakao); }, []);
  if (kakao === undefined) return <div className={`${p.className ?? ""} animate-pulse rounded-ctl bg-fill`} style={{ minHeight: 240 }} />;
  if (!kakao) return <LeafletMap {...p} />;
  const points = p.points ?? [];
  const c = p.center ?? (points[0] ? ([points[0].lat, points[0].lng] as [number, number]) : ([37.5568, 126.9237] as [number, number]));
  return (
    <div className={p.className}>
      <KakaoMap kakao={kakao} center={c} zoom={p.zoom} points={points} picked={picked} onPick={p.pick ? (lat, lng) => setPicked([lat, lng]) : undefined} className="size-full overflow-hidden rounded-ctl" />
      {p.pick && (
        <>
          <input type="hidden" name="lat" value={picked?.[0] ?? ""} />
          <input type="hidden" name="lng" value={picked?.[1] ?? ""} />
          <p className="mt-2 text-sm text-sub">{picked ? "위치를 골랐어요. 다시 누르면 바뀌어요." : "지도에서 건물 위치를 눌러주세요."}</p>
        </>
      )}
    </div>
  );
}
