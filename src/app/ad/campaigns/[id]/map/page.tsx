import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageHead, Stepper } from "@/components/ui";
import { WallFinder } from "@/components/WallFinder";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, addDays, DISTRICT_CENTER, DISTRICTS, isLegal, man } from "@/lib/domain";
import { offer } from "@/lib/offers";

/** A02-1. 추천 대신 지도에서 직접 벽을 찾는다. */
export default async function DirectFind({ params }: PageProps<"/ad/campaigns/[id]/map">) {
  const user = await requireUser("ADVERTISER");
  const { id } = await params;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  if (!c) notFound();
  const busy = await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1));
  const list = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad && !busy.has(w.id));
  const center: [number, number] = c.areaLat && c.areaLng ? [c.areaLat, c.areaLng] : DISTRICT_CENTER[(DISTRICTS as readonly string[]).includes(c.district) ? (c.district as (typeof DISTRICTS)[number]) : DISTRICTS[0]];
  return (
    <div>
      <PageHead title="지도에서 직접 찾기" sub="지도를 끌어서 범위를 그리면 그 안의 벽을 가까운 순서로 보여드려요." back={`/ad/campaigns/${c.id}/walls`} right={<Stepper steps={AD_STEPS} current={2} />} />
      <WallFinder
        mode="direct"
        center={center}
        backHref={`/ad/campaigns/${c.id}/walls`}
        walls={list.map((w) => {
          const o = offer(c, w);
          return { id: w.id, name: w.name, photo: w.photoUrl, lat: w.lat, lng: w.lng, exposure: man(o.exposure), total: o.total, footfall: w.dailyFootfall, href: `/ad/campaigns/${c.id}/walls/${w.id}`, district: w.district };
        })}
      />
    </div>
  );
}
