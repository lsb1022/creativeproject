/**
 * 건물을 정면에서 본 도안. 실측 도면이 아니라, 벽 크기와 층수로 그린 약도다.
 * 광고 구역(하늘색)과 그 안의 광고 자리를 치수와 함께 보여준다.
 */
export function Elevation({ wallWidthM, wallHeightM, floors, zoneWidthM, zoneHeightM, adUrl, adWidthM, adHeightM, posU = 0.5, posV = 0.5, className }: {
  wallWidthM: number; wallHeightM: number; floors: number; zoneWidthM: number; zoneHeightM: number;
  adUrl?: string; adWidthM?: number; adHeightM?: number; posU?: number; posV?: number; className?: string;
}) {
  const VW = 280, VH = 560, padL = 44, padT = 44, padB = 28;
  const k = Math.min((VW - padL - 24) / wallWidthM, (VH - padT - padB) / wallHeightM);
  const bw = wallWidthM * k, bh = wallHeightM * k;
  const bx = padL + (VW - padL - 24 - bw) / 2, by = VH - padB - bh;
  const zw = Math.min(zoneWidthM, wallWidthM) * k, zh = Math.min(zoneHeightM, wallHeightM) * k;
  const zx = bx + (bw - zw) / 2, zy = by + Math.min(bh * 0.05, 10) + 4;
  const floorH = bh / Math.max(1, floors);
  // 구역 아래에 남는 층마다 창문 한 줄
  const rows: number[] = [];
  for (let f = 1; f < floors; f++) {
    const top = by + bh - floorH * (f + 1) + floorH * 0.22;
    if (top > zy + zh + 6) rows.push(top);
  }
  const cols = Math.max(3, Math.min(7, Math.round(wallWidthM / 2)));
  const gap = 4, ww = (bw - 20 - gap * (cols - 1)) / cols, wh = floorH * 0.56;
  const aw = adWidthM ? Math.min(zw, adWidthM * k) : 0, ah = adHeightM ? Math.min(zh, adHeightM * k) : 0;
  const ink = "#191f28", blue = "#3182f6";
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className={className} role="img" aria-label="건물 정면 도안">
      <line x1={8} y1={VH - padB} x2={VW - 8} y2={VH - padB} stroke={ink} strokeWidth={1} />
      <rect x={bx} y={by} width={bw} height={bh} fill="#fff" stroke={ink} strokeWidth={1} />
      <rect x={zx} y={zy} width={zw} height={zh} fill="#e8f3ff" stroke={blue} strokeWidth={1.5} />
      {adUrl && aw > 0 && <image href={adUrl} x={zx + (zw - aw) * posU} y={zy + (zh - ah) * posV} width={aw} height={ah} preserveAspectRatio="none" />}
      {adUrl && aw > 0 && <rect x={zx + (zw - aw) * posU} y={zy + (zh - ah) * posV} width={aw} height={ah} fill="none" stroke={blue} strokeWidth={1} />}
      {rows.map((y) => Array.from({ length: cols }, (_, c) => <rect key={`${y}-${c}`} x={bx + 10 + c * (ww + gap)} y={y} width={ww} height={wh} fill="#fff" stroke={ink} strokeWidth={0.8} />))}
      <rect x={bx + bw * 0.1} y={by + bh - floorH * 0.82} width={bw * 0.42} height={floorH * 0.72} fill="#f2f7ff" stroke={ink} strokeWidth={0.8} />
      <rect x={bx + bw * 0.58} y={by + bh - floorH * 0.82} width={bw * 0.14} height={floorH * 0.82} fill="#f2f7ff" stroke={ink} strokeWidth={0.8} />
      <rect x={bx + bw * 0.76} y={by + bh - floorH * 0.82} width={bw * 0.14} height={floorH * 0.72} fill="#f2f7ff" stroke={ink} strokeWidth={0.8} />
      {/* 치수 */}
      <g stroke="#8b95a1" strokeWidth={0.8}>
        <line x1={zx} y1={by - 14} x2={zx + zw} y2={by - 14} /><line x1={zx} y1={by - 19} x2={zx} y2={by - 9} /><line x1={zx + zw} y1={by - 19} x2={zx + zw} y2={by - 9} />
        <line x1={bx - 14} y1={zy} x2={bx - 14} y2={zy + zh} /><line x1={bx - 19} y1={zy} x2={bx - 9} y2={zy} /><line x1={bx - 19} y1={zy + zh} x2={bx - 9} y2={zy + zh} />
      </g>
      <text x={zx + zw / 2} y={by - 22} textAnchor="middle" fontSize={11} fill="#4e5968">{Math.round(zoneWidthM * 10) / 10} m</text>
      <text x={bx - 22} y={zy + zh / 2} textAnchor="middle" fontSize={11} fill="#4e5968" transform={`rotate(-90 ${bx - 22} ${zy + zh / 2})`}>{Math.round(zoneHeightM * 10) / 10} m</text>
    </svg>
  );
}
