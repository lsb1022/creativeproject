"use client";

import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMapEvents } from "react-leaflet";

export type MapPoint = { id: string; lat: number; lng: number; label: string; href?: string };

function Picker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function MapClient({ points = [], pick, picked: initial, center, zoom = 15, className }: { points?: MapPoint[]; pick?: boolean; picked?: [number, number]; center?: [number, number]; zoom?: number; className?: string }) {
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
