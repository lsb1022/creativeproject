import { asc, inArray } from "drizzle-orm";
import { advanceBooking } from "@/app/actions";
import { Badge, Button, Empty, Notice, PageHead } from "@/components/ui";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtRange } from "@/lib/domain";

const NEXT: Record<string, string> = { PERMIT: "허가 완료, 설치 시작", INSTALL: "설치 확인, 광고 시작", LIVE: "철거 확인, 광고 끝" };

export default async function InstallPage({ searchParams }: PageProps<"/admin/install">) {
  await requireUser("ADMIN");
  const { error } = await searchParams;
  const list = await db.query.bookings.findMany({ where: inArray(bookings.status, ["PERMIT", "INSTALL", "LIVE"]), orderBy: asc(bookings.startDate), with: { campaign: true, wall: true } });
  return (
    <div>
      <PageHead title="설치 진행" sub="허가 신청과 시공은 등록된 옥외광고사업자만 해요." />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      {list.length === 0 ? (
        <Empty>진행 중인 광고가 없어요.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.map((b) => (
            <li key={b.id} className="rounded-card bg-white p-5">
              <form action={advanceBooking} className="flex flex-wrap items-center gap-4">
                <input type="hidden" name="bookingId" value={b.id} />
                <div className="min-w-0 flex-1 max-sm:basis-full">
                  <div className="flex flex-wrap items-center gap-2"><b className="text-lg">{b.campaign.brand}</b><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></div>
                  <p className="mt-1 text-sm text-sub">{b.wall.name}, {fmtRange(b.startDate, b.endDate)}, {b.adWidthM} × {b.adHeightM}m</p>
                  {b.installer && <p className="mt-1 text-sm text-body">설치 업체: {b.installer}</p>}
                </div>
                {b.status === "PERMIT" && <input name="installer" className="field !w-72 max-sm:!w-full" placeholder="설치 업체 (등록 옥외광고사업자)" />}
                <Button size="sm" className="max-sm:w-full">{NEXT[b.status]}</Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
