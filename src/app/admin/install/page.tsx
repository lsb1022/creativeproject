import { asc, inArray } from "drizzle-orm";
import { advanceBooking } from "@/app/actions";
import { Badge, Button, Empty, Notice, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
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
      <PageHead title={list.length ? `설치 진행 ${list.length}건` : "설치 진행"} sub="허가가 나면 등록된 옥외광고사업자를 배정하고, 설치와 철거를 확인해요." />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      {list.length === 0 ? (
        <Empty title="진행 중인 광고가 없어요">건물주가 승인한 광고가 여기에 올라와요.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((b) => {
            const w = b.wall;
            return (
              <li key={b.id} className="rounded-3xl bg-white p-4">
                <form action={advanceBooking} className="flex items-center gap-4 max-md:flex-wrap">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} renderUrl={b.renderUrl} className="!aspect-auto h-[72px] w-[112px] shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1 max-md:basis-[50%]">
                    <p className="truncate text-[18px] font-bold">{b.campaign.brand}</p>
                    <p className="mt-0.5 truncate text-[14px] text-sub">{w.name}&nbsp;&nbsp;&nbsp;{fmtRange(b.startDate, b.endDate)}&nbsp;&nbsp;&nbsp;{b.adWidthM} × {b.adHeightM}m</p>
                  </div>
                  <Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>
                  {b.status === "PERMIT" ? (
                    <input name="installer" className="field !w-64 max-md:!w-full" placeholder="설치 업체 이름" aria-label="설치 업체" />
                  ) : (
                    <span className="flex w-64 items-center gap-2 text-[15px] max-md:w-full"><span className="rounded-lg bg-brand-weak px-2 py-1 text-[13px] font-bold text-brand-strong">설치 업체</span><b className="truncate">{b.installer}</b></span>
                  )}
                  <Button size="sm" className="w-[190px] max-md:w-full">{NEXT[b.status]}</Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
