import type { BookingStatus, SizeTier, Wall, WallStatus, Zoning } from "@/db/schema";

/** 상품 크기. 금액은 4주 기준 광고주 부담 총액(원). 기획안 "상품과 수익" 표. */
export const TIERS: Record<SizeTier, { label: string; areaM2: number; price4w: number; note: string }> = {
  S: { label: "소형", areaM2: 20, price4w: 3_000_000, note: "약 20㎡" },
  M: { label: "중형", areaM2: 60, price4w: 8_000_000, note: "약 60㎡" },
  L: { label: "대형", areaM2: 150, price4w: 20_000_000, note: "150~225㎡" },
};

/** 총액 배분. 공간 이용료(건물주 몫) 50%, 제작 16.25%, 허가·설치·철거 18.75%, 서비스 이용료 15%. */
export const SPLIT = { space: 0.5, production: 0.1625, permit: 0.1875, service: 0.15 } as const;

/** 벽면 이용 간판 타사광고 허용 기준 (경기도 조례 안내, 금천구 안내 기준. 서울시 조례 원문 대조 필요). */
export const LEGAL = { maxAreaM2: 225, minFloor: 4, maxFloor: 15, maxHeightRatio: 0.5 } as const;

/**
 * 하루 보행량 기본값. 서울시 유동인구 조사(2012) 용도지역별 평일 평균, 양방향 합계.
 * 벽 앞에서 직접 센 값이 들어오면 그 값으로 바꾼다.
 */
export const ZONING: Record<Zoning, { label: string; footfall: number; commercial: boolean }> = {
  CENTRAL: { label: "중심상업지역", footfall: 24_669, commercial: true },
  GENERAL: { label: "일반상업지역", footfall: 8_404, commercial: true },
  NEIGHBORHOOD: { label: "근린상업지역", footfall: 3_987, commercial: true },
  OTHER: { label: "그 밖의 지역", footfall: 0, commercial: false },
};
export const FOOTFALL_DEFAULT_SOURCE = "서울시 유동인구 조사(2012), 용도지역 평일 평균";

/**
 * 실제로 보는 비율. Lumen AM4DOOH(2018, 468명) 아이트래킹에서
 * 길을 걷는 사람이 보이는 거리 안의 종이 포스터에 한 번 이상 시선을 둔 비율.
 */
export const VIEW_RATE = 0.7;
export const VIEW_RATE_SOURCE = "아이트래킹 468명, 보행자와 종이 포스터 (Lumen AM4DOOH, 2018)";

export function exposureFor(dailyFootfall: number, days: number) {
  return Math.round(dailyFootfall * VIEW_RATE * days);
}

export function priceFactor(dailyFootfall: number) {
  const raw = 0.75 + (0.25 * dailyFootfall) / ZONING.GENERAL.footfall;
  return Math.round(Math.min(1.3, Math.max(0.8, raw)) * 20) / 20;
}

/**
 * 면적에 맞춘 4주 기준 금액. 소형, 중형, 대형 세 점을 직선으로 잇는다.
 * 벽이 작아 광고가 줄어들면 줄어든 면적만큼 값을 내리기 위해 쓴다.
 */
export function priceForArea(areaM2: number) {
  const pts = (Object.values(TIERS) as { areaM2: number; price4w: number }[]).sort((a, b) => a.areaM2 - b.areaM2);
  if (areaM2 <= pts[0].areaM2) return Math.max(pts[0].price4w * 0.5, (pts[0].price4w * areaM2) / pts[0].areaM2);
  for (let i = 1; i < pts.length; i++) {
    if (areaM2 <= pts[i].areaM2) {
      const t = (areaM2 - pts[i - 1].areaM2) / (pts[i].areaM2 - pts[i - 1].areaM2);
      return pts[i - 1].price4w + t * (pts[i].price4w - pts[i - 1].price4w);
    }
  }
  return pts[pts.length - 1].price4w;
}

/** areaM2 를 주면 (광고가 줄었거나 크기를 직접 넣은 경우) 상품 정가 대신 그 면적에 맞춘 값으로 계산한다. */
export function quote(tier: SizeTier, weeks: number, dailyFootfall: number, areaM2?: number, priceAdj = 0) {
  const base = areaM2 && Math.abs(areaM2 - TIERS[tier].areaM2) > 0.5 ? priceForArea(areaM2) : TIERS[tier].price4w;
  const total = Math.round((base * (weeks / 4) * priceFactor(dailyFootfall) * (1 + priceAdj)) / 10_000) * 10_000;
  const spaceFee = Math.round(total * SPLIT.space);
  const productionFee = Math.round(total * SPLIT.production);
  const permitFee = Math.round(total * SPLIT.permit);
  const serviceFee = total - spaceFee - productionFee - permitFee;
  return { total, spaceFee, productionFee, permitFee, serviceFee };
}

/** 파일 비율과 상품 크기로 광고의 실제 크기를 정하고, 벽 구역과 법정 한도 안으로 줄인다. */
export function adSize(tier: SizeTier, fileW: number, fileH: number, wall: Pick<Wall, "zoneWidthM" | "zoneHeightM" | "wallHeightM">, areaM2: number | null = null) {
  const aspect = fileW / fileH;
  let w = Math.sqrt((areaM2 ?? TIERS[tier].areaM2) * aspect);
  let h = w / aspect;
  const maxW = wall.zoneWidthM ?? Infinity;
  const maxH = Math.min(wall.zoneHeightM ?? Infinity, wall.wallHeightM * LEGAL.maxHeightRatio);
  const k = Math.min(1, maxW / w, maxH / h, Math.sqrt(LEGAL.maxAreaM2 / (w * h)));
  w *= k;
  h *= k;
  return { widthM: Math.round(w * 10) / 10, heightM: Math.round(h * 10) / 10, areaM2: Math.round(w * h * 10) / 10, shrunk: k < 0.999 };
}

function hexToLab(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const x = (rgb[0] * 0.4124 + rgb[1] * 0.3576 + rgb[2] * 0.1805) / 0.95047;
  const y = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  const z = (rgb[0] * 0.0193 + rgb[1] * 0.1192 + rgb[2] * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/**
 * 예상 어울림. 광고와 벽의 평균 색 차이로 먼저 어림하는 값이고,
 * 실제 점수는 운영자 채점(다섯 항목)으로 정한다.
 */
export function estimateHarmony(adTone: string, wallTone: string, shrunk: boolean) {
  const a = hexToLab(adTone);
  const b = hexToLab(wallTone);
  const chroma = Math.hypot(a[1] - b[1], a[2] - b[2]);
  const light = Math.abs(a[0] - b[0]);
  const score = 97 - chroma * 0.45 - Math.max(0, light - 35) * 0.25 - (shrunk ? 4 : 0);
  return Math.round(Math.min(96, Math.max(55, score)));
}

export const HARMONY_ITEMS = [
  { key: "color", label: "색 조화", hint: "벽과 주변 건물 색에 맞는가" },
  { key: "scale", label: "크기와 비율", hint: "벽 면적에 견줘 과하지 않은가" },
  { key: "alignment", label: "구조 정렬", hint: "창 줄, 모서리, 처마선에 맞는가" },
  { key: "density", label: "정보 밀도", hint: "글자와 요소가 넘치지 않는가" },
  { key: "context", label: "주변 경관", hint: "거리 분위기를 해치지 않는가" },
] as const;
export const HARMONY_PASS = 80;

export const BOOKING_STEPS = ["신청", "어울림 심사", "건물주 확인", "구청 허가", "제작과 설치", "광고 중"] as const;

export const BOOKING_STATUS: Record<BookingStatus, { label: string; step: number; tone: "blue" | "teal" | "green" | "red" | "grey" | "orange" }> = {
  HARMONY_REVIEW: { label: "어울림 심사 중", step: 1, tone: "teal" },
  REVISION_PROPOSED: { label: "수정 제안 도착", step: 1, tone: "orange" },
  OWNER_REVIEW: { label: "건물주 확인 중", step: 2, tone: "teal" },
  PERMIT: { label: "구청 허가 중", step: 3, tone: "teal" },
  INSTALL: { label: "제작과 설치 중", step: 4, tone: "teal" },
  LIVE: { label: "광고 중", step: 5, tone: "blue" },
  ENDED: { label: "광고 종료", step: 6, tone: "grey" },
  REJECTED: { label: "거절됨", step: 2, tone: "red" },
  CANCELLED: { label: "취소됨", step: 0, tone: "grey" },
};

export const WALL_STATUS: Record<WallStatus, { label: string; tone: "blue" | "teal" | "green" | "red" | "grey" | "orange" }> = {
  DRAFT: { label: "등록 중", tone: "grey" },
  REVIEW: { label: "검토 중", tone: "teal" },
  LISTED: { label: "공개 중", tone: "green" },
  REJECTED: { label: "반려됨", tone: "red" },
  PAUSED: { label: "쉬는 중", tone: "grey" },
};

export const CATEGORIES = ["패션, 뷰티", "식음료", "문화, 전시", "IT, 서비스", "생활, 리빙", "공공, 캠페인"] as const;
export const DISTRICTS = ["홍대입구역", "연남동", "합정역", "상수동"] as const;
export const DISTRICT_CENTER: Record<(typeof DISTRICTS)[number], [number, number]> = { 홍대입구역: [37.5572, 126.9245], 연남동: [37.5627, 126.9254], 합정역: [37.5495, 126.9139], 상수동: [37.5478, 126.9229] };

/** 두 지점 사이 거리 (m) */
export function distanceM(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.asin(Math.sqrt(h));
}
/** 가장 가까운 동네 이름 */
export function nearestDistrict(p: [number, number]) {
  return DISTRICTS.reduce((best, d) => (distanceM(p, DISTRICT_CENTER[d]) < distanceM(p, DISTRICT_CENTER[best]) ? d : best), DISTRICTS[0] as (typeof DISTRICTS)[number]);
}
/** 직접 넣은 면적이 어느 상품에 가장 가까운지 */
export function tierForArea(areaM2: number): SizeTier {
  return areaM2 < 40 ? "S" : areaM2 < 105 ? "M" : "L";
}

export function wallConditions(w: Pick<Wall, "condCommercial" | "condFloors" | "condNoRoofSign" | "condNoViolation" | "condConsent">) {
  return [
    { ok: w.condCommercial, label: "상업지역" },
    { ok: w.condFloors, label: "4층 이상 건물" },
    { ok: w.condNoRoofSign, label: "옥상간판 없음" },
    { ok: w.condNoViolation, label: "위반건축물 아님" },
    { ok: w.condConsent, label: "소유자, 관리단 동의" },
  ];
}
export const isLegal = (w: Parameters<typeof wallConditions>[0]) => wallConditions(w).every((c) => c.ok);

export const won = (n: number) => n.toLocaleString("ko-KR") + "원";
export const manwon = (n: number) => (n / 10_000).toLocaleString("ko-KR") + "만원";
export const count = (n: number) => n.toLocaleString("ko-KR");
export const man = (n: number) => (n >= 10_000 ? (n / 10_000).toFixed(1) + "만" : n.toLocaleString("ko-KR"));
export function fmtDate(d: Date) {
  return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}
export function fmtRange(a: Date, b: Date) {
  return `${fmtDate(a)} – ${fmtDate(b)}`;
}
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export const OWNER_STEPS = ["사진", "크기와 가격", "등록"] as const;
/** 건물주가 추천 가격에서 움직일 수 있는 폭 */
export const PRICE_ADJ_MAX = 0.125;

/** 이 벽에 걸 수 있는 가장 큰 상품과, 그 상품 4주 기준 금액 */
export function wallOffer(w: Pick<Wall, "zoneWidthM" | "zoneHeightM" | "wallHeightM" | "dailyFootfall" | "priceAdj">, priceAdj = w.priceAdj) {
  const area = (w.zoneWidthM ?? 0) * Math.min(w.zoneHeightM ?? 0, w.wallHeightM * LEGAL.maxHeightRatio);
  const tier: SizeTier = area >= TIERS.L.areaM2 ? "L" : area >= TIERS.M.areaM2 ? "M" : "S";
  return { tier, areaM2: Math.round(area), ...quote(tier, 4, w.dailyFootfall, undefined, priceAdj) };
}

export const AD_STEPS = ["파일 올리기", "조건 고르기", "벽 고르기", "자리 확인", "결제"] as const;

/** 벽을 정하기 전, 상품 크기와 파일 비율만으로 본 광고 크기 */
export function tierSize(tier: SizeTier, fileW: number, fileH: number, areaM2: number | null = null) {
  const aspect = fileW / fileH;
  const w = Math.sqrt((areaM2 ?? TIERS[tier].areaM2) * aspect);
  return { widthM: Math.round(w * 10) / 10, heightM: Math.round((w / aspect) * 10) / 10 };
}
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
export const fmtLong = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
