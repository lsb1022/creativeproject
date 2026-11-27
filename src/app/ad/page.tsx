import { desc, eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Badge, Empty, LinkButton, PageHead } from "@/components/ui";
import { db } from "@/db";
import { campaigns } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtRange, manwon, TIERS } from "@/lib/domain";

export default async function AdHome() {
  const user = await requireUser("ADVERTISER");
  const list = await db.query.campaigns.findMany({
    where: eq(campaigns.advertiserId, user.id),
    orderBy: desc(campaigns.createdAt),
    with: { bookings: { with: { wall: true } } },
  });
  return (
    <div>
      <PageHead title="내 광고" right={<LinkButton href="/ad/new">새 광고 올리기</LinkButton>} />
      {list.length === 0 ? (
        <Empty>아직 올린 광고가 없어요.</Empty>
      ) : (
        <ul className="space-y-4">
          {list.map((c) => (
            <li key={c.id} className="rounded-card bg-white p-6">
              <div className="flex gap-5">
                <div className="relative h-32 w-[92px] shrink-0 overflow-hidden rounded-ctl bg-fill"><Image src={c.fileUrl} alt="" fill sizes="92px" className="object-cover" unoptimized={c.fileUrl.startsWith("/api/")} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-bold">{c.brand}</h2>
                    <LinkButton href={`/ad/campaigns/${c.id}/walls`} kind="weak" size="sm">벽 고르기</LinkButton>
                  </div>
                  <p className="mt-1 text-sm text-sub">{TIERS[c.sizeTier].label} {c.district} 주변, {c.weeks}주, {manwon(c.budget)} 이내</p>
                  {c.bookings.length > 0 && (
                    <ul className="mt-4 divide-y divide-line border-t border-line">
                      {c.bookings.map((b) => (
                        <li key={b.id}>
                          <Link href={`/ad/bookings/${b.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-brand">
                            <span className="text-[15px] font-medium">{b.wall.name}</span>
                            <span className="flex items-center gap-3 text-sm text-sub">{fmtRange(b.startDate, b.endDate)}<Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
