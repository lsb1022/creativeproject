import { desc, eq } from "drizzle-orm";
import { WallFinder } from "@/components/WallFinder";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { addDays, DISTRICT_CENTER, exposureFor, fmtRange, isLegal, man, manwon, TIERS, wallOffer } from "@/lib/domain";
import { offer } from "@/lib/offers";

/** E01 벽 탐색. 지도 전체에 등록된 벽을 점으로 보여주고, 누르면 가격과 노출을 본다. */
export default async function WallsPage() {
  const user = await requireUser();
  const list = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad);
  // 광고주가 올려 둔 광고가 있으면 그 조건으로 값을 보여주고, 누르면 그 광고의 자리 확인으로 간다
  const c = user.role === "ADVERTISER" ? await db.query.campaigns.findFirst({ where: eq(campaigns.advertiserId, user.id), orderBy: desc(campaigns.createdAt) }) : undefined;
  const chips = c
    ? [`${TIERS[c.sizeTier].label} 벽면 광고`, fmtRange(c.startDate, addDays(c.startDate, c.weeks * 7 - 1)), `예산 ${manwon(c.budget)} 이내`]
    : ["벽면 광고", "4주 기준"];
  return (
    <WallFinder
      mode="explore"
      center={DISTRICT_CENTER.홍대입구역}
      chips={chips}
      walls={list.map((w) => {
        const o = c ? offer(c, w) : null;
        const base = wallOffer(w);
        return { id: w.id, name: w.name, photo: w.photoUrl, lat: w.lat, lng: w.lng, exposure: man(o?.exposure ?? exposureFor(w.dailyFootfall, 28)), total: o?.total ?? base.total, footfall: w.dailyFootfall, href: c ? `/ad/campaigns/${c.id}/walls/${w.id}` : user.role === "ADVERTISER" ? "/ad/new" : "/", district: w.district };
      })}
    />
  );
}
