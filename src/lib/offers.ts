import type { Campaign, Wall } from "@/db/schema";
import { adSize, estimateHarmony, exposureFor, quote } from "./domain";

/** 한 캠페인을 한 벽에 걸었을 때의 크기, 비용, 노출, 예상 어울림 */
export function offer(c: Campaign, w: Wall) {
  const size = adSize(c.sizeTier, c.fileW, c.fileH, w, c.customAreaM2);
  const q = quote(c.sizeTier, c.weeks, w.dailyFootfall, size.shrunk || c.customAreaM2 ? size.areaM2 : undefined, w.priceAdj);
  const full = quote(c.sizeTier, c.weeks, w.dailyFootfall, c.customAreaM2 ?? undefined, w.priceAdj).total;
  return {
    wall: w,
    size,
    ...q,
    exposure: exposureFor(w.dailyFootfall, c.weeks * 7),
    estHarmony: estimateHarmony(c.toneHex, w.toneHex, size.shrunk),
    fracW: Math.min(1, size.widthM / (w.zoneWidthM ?? size.widthM)),
    fracH: Math.min(1, size.heightM / (w.zoneHeightM ?? size.heightM)),
    overBudget: q.total > c.budget,
    /** 광고가 줄어서 내려간 금액 (원). 줄지 않았으면 0 */
    discount: full - q.total,
  };
}
export type Offer = ReturnType<typeof offer>;
export type Purpose = "exposure" | "harmony" | "budget";

export function rank(offers: Offer[], purpose: Purpose) {
  const by: Record<Purpose, (a: Offer, b: Offer) => number> = {
    exposure: (a, b) => b.exposure - a.exposure,
    harmony: (a, b) => b.estHarmony - a.estHarmony,
    budget: (a, b) => a.total - b.total,
  };
  return [...offers].sort(by[purpose]);
}
