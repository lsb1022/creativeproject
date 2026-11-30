import { desc, eq } from "drizzle-orm";
import { WallFinder } from "@/components/WallFinder";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { addDays, DISTRICT_CENTER, exposureFor, fmtRange, isLegal, man, manwon, quote, TIERS } from "@/lib/domain";
import { offer } from "@/lib/offers";

/** E01 벽 탐색. 지도 전체에 등록된 벽을 점으로 보여주고, 누르면 가격과 노출을 본다. */
export default async function WallsPage({ searchParams }: PageProps<"/walls">) {
  const user = await requireUser();
  const sp = await searchParams;
  const list = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad);
  // 광고주가 올려 둔 광고가 있으면 그 조건에서 시작하고, 누르면 그 광고의 자리 확인으로 간다
  const c = user.role === "ADVERTISER" ? await db.query.campaigns.findFirst({ where: eq(campaigns.advertiserId, user.id), orderBy: desc(campaigns.createdAt) }) : undefined;
  const size = (["S", "M", "L"] as const).find((t) => t === sp.size) ?? c?.sizeTier ?? "M";
  const weeks = Math.min(12, Math.max(4, Math.round(Number(sp.weeks)) || c?.weeks || 4));
  const budget = sp.budget !== undefined ? Math.max(0, Number(sp.budget) || 0) : c?.budget ?? 0;
  // 조건을 바꿔 보는 것은 탐색일 뿐이라 올려 둔 광고의 조건은 건드리지 않는다
  const cc = c ? { ...c, sizeTier: size, weeks, budget: budget || Number.MAX_SAFE_INTEGER, customAreaM2: sp.size ? null : c.customAreaM2 } : null;
  const rows = list.map((w) => {
    const o = cc ? offer(cc, w) : null;
    const total = o?.total ?? quote(size, weeks, w.dailyFootfall, undefined, w.priceAdj).total;
    return { id: w.id, name: w.name, photo: w.photoUrl, lat: w.lat, lng: w.lng, exposure: man(exposureFor(w.dailyFootfall, weeks * 7)), total, footfall: w.dailyFootfall, href: c ? `/ad/campaigns/${c.id}/walls/${w.id}` : user.role === "ADVERTISER" ? "/ad" : "/", district: w.district };
  }).filter((r) => !budget || r.total <= budget);
  const chips = [`${TIERS[size].label} 벽면 광고`, c && weeks === c.weeks ? fmtRange(c.startDate, addDays(c.startDate, weeks * 7 - 1)) : `${weeks}주`, budget ? `예산 ${manwon(budget)} 이내` : "예산 상관없음"];
  return <WallFinder mode="explore" center={DISTRICT_CENTER.홍대입구역} chips={chips} filter={{ size, weeks, budget }} walls={rows} />;
}
