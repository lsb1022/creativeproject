/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef } from "react";
import { kakaoLevel } from "@/lib/kakao";

export type KPoint = { id: string; lat: number; lng: number; label: string; href?: string };
export type KArea = { lat: number; lng: number; radiusM: number };

const dist = (a: [number, number], b: [number, number]) => {
  const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.asin(Math.sqrt(h));
};

/**
 * 카카오 지도 한 장. 벽 위치를 이름표로 찍고, 필요하면
 * - onPick: 누른 곳을 고른다 (건물 위치 찍기)
 * - drawing + onDraw: 끌어서 원을 그린다 (동네 범위)
 */
export function KakaoMap({ kakao, center, zoom = 15, points = [], picked, onPick, area, drawing, onDraw, onDrawEnd, className }: {
  kakao: any; center: [number, number]; zoom?: number; points?: KPoint[]; picked?: [number, number] | null; onPick?: (lat: number, lng: number) => void;
  area?: KArea | null; drawing?: boolean; onDraw?: (a: KArea) => void; onDrawEnd?: () => void; className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layers = useRef<{ circle?: any; pin?: any; dot?: any }>({});
  const cb = useRef({ onPick, onDraw, onDrawEnd, drawing });
  useEffect(() => {
    cb.current = { onPick, onDraw, onDrawEnd, drawing };
  });

  useEffect(() => {
    const m = new kakao.maps.Map(el.current, { center: new kakao.maps.LatLng(center[0], center[1]), level: kakaoLevel(zoom) });
    m.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
    map.current = m;
    for (const p of points) {
      const tag = document.createElement(p.href ? "a" : "div");
      if (p.href) (tag as HTMLAnchorElement).href = p.href;
      tag.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:4px;transform:translateY(-6px);text-decoration:none";
      tag.innerHTML = `<span style="background:#fff;color:#191f28;font:700 13px/1 Pretendard,system-ui,sans-serif;padding:7px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.18);white-space:nowrap"></span><span style="width:14px;height:14px;border-radius:50%;background:#3182f6;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></span>`;
      (tag.firstChild as HTMLElement).textContent = p.label;
      new kakao.maps.CustomOverlay({ map: m, position: new kakao.maps.LatLng(p.lat, p.lng), content: tag, yAnchor: 1 });
    }
    kakao.maps.event.addListener(m, "click", (e: any) => cb.current.onPick?.(e.latLng.getLat(), e.latLng.getLng()));

    // 끌어서 원 그리기: 지도 이벤트에는 누름과 뗌이 없어서 화면 좌표를 직접 위경도로 바꾼다
    const box = el.current!;
    let start: [number, number] | null = null;
    const at = (ev: PointerEvent): [number, number] => {
      const r = box.getBoundingClientRect();
      const z = parseFloat(document.documentElement.style.zoom) || 1;
      const ll = m.getProjection().coordsFromContainerPoint(new kakao.maps.Point((ev.clientX - r.left) / z, (ev.clientY - r.top) / z));
      return [ll.getLat(), ll.getLng()];
    };
    const down = (ev: PointerEvent) => { if (cb.current.drawing) { start = at(ev); box.setPointerCapture(ev.pointerId); } };
    const move = (ev: PointerEvent) => { if (cb.current.drawing && start) cb.current.onDraw?.({ lat: start[0], lng: start[1], radiusM: Math.max(50, dist(start, at(ev))) }); };
    const up = () => { if (start) { start = null; cb.current.onDrawEnd?.(); } };
    box.addEventListener("pointerdown", down, true);
    box.addEventListener("pointermove", move, true);
    box.addEventListener("pointerup", up, true);
    return () => { box.removeEventListener("pointerdown", down, true); box.removeEventListener("pointermove", move, true); box.removeEventListener("pointerup", up, true); };
    // 지도는 한 번만 만든다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    map.current?.setDraggable(!drawing);
    if (el.current) el.current.style.cursor = drawing ? "crosshair" : "";
  }, [drawing]);

  useEffect(() => {
    const m = map.current, L = layers.current;
    if (!m) return;
    L.circle?.setMap(null); L.dot?.setMap(null);
    if (area) {
      const c = new kakao.maps.LatLng(area.lat, area.lng);
      L.circle = new kakao.maps.Circle({ map: m, center: c, radius: area.radiusM, strokeWeight: 3, strokeColor: "#3182f6", strokeOpacity: 1, strokeStyle: "dashed", fillColor: "#3182f6", fillOpacity: 0.14 });
      const dot = document.createElement("div");
      dot.style.cssText = "width:16px;height:16px;border-radius:50%;background:#3182f6;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)";
      L.dot = new kakao.maps.CustomOverlay({ map: m, position: c, content: dot });
    }
  }, [area, kakao]);

  useEffect(() => {
    const m = map.current, L = layers.current;
    if (!m) return;
    L.pin?.setMap(null);
    if (picked) {
      const dot = document.createElement("div");
      dot.style.cssText = "width:18px;height:18px;border-radius:50%;background:#f04452;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)";
      L.pin = new kakao.maps.CustomOverlay({ map: m, position: new kakao.maps.LatLng(picked[0], picked[1]), content: dot });
    }
  }, [picked, kakao]);

  return <div ref={el} data-kmap className={className} style={{ touchAction: drawing ? "none" : undefined }} />;
}
