import { eq } from "drizzle-orm";
import Image from "next/image";
import { Map } from "@/components/Map";
import { Badge, Empty, PageHead } from "@/components/ui";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { count, exposureFor, isLegal, manwon, quote, TIERS } from "@/lib/domain";

export default async function WallsPage() {
  await requireUser();
  const list = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter(isLegal);
  return (
    <div>
      <PageHead title="벽 탐색" sub="허가 조건을 채운 벽만 보여요." />
      {list.length === 0 ? (
        <Empty title="등록된 벽이 아직 없어요">허가 조건을 채운 벽이 등록되면 여기에 보여요.</Empty>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_520px]">
          <ul className="space-y-3">
            {list.map((w) => (
              <li key={w.id} className="flex gap-5 rounded-card bg-white p-4 max-sm:gap-3 max-sm:p-3">
                <div className="relative h-28 w-44 shrink-0 max-sm:h-20 max-sm:w-24 overflow-hidden rounded-ctl"><Image src={w.photoUrl} alt="" fill sizes="176px" className="object-cover" unoptimized={w.photoUrl.startsWith("/api/")} /></div>
                <div className="min-w-0 flex-1 py-1">
                  <div className="flex items-center gap-2"><h2 className="truncate text-lg font-bold">{w.name}</h2><Badge tone="blue">{w.district}</Badge></div>
                  <p className="mt-1 text-sm text-sub">{w.facing}</p>
                  <p className="mt-3 text-sm leading-relaxed text-body max-sm:mt-2">
                    하루 보행량 <b>{count(w.dailyFootfall)}명</b>, 4주 노출 <b>{count(exposureFor(w.dailyFootfall, 28))}회</b>, {TIERS.M.label} 4주 <b>{manwon(quote("M", 4, w.dailyFootfall).total)}</b>
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Map className="sticky top-28 h-[560px] max-lg:static max-lg:order-first max-lg:h-[320px]" points={list.map((w) => ({ id: w.id, lat: w.lat, lng: w.lng, label: w.name }))} />
        </div>
      )}
    </div>
  );
}
