import { desc, eq, inArray } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Badge, Empty, LinkButton, Notice, PageHead } from "@/components/ui";
import { db } from "@/db";
import { bookings, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtDate, fmtRange, manwon, WALL_STATUS, wallConditions } from "@/lib/domain";

export default async function OwnerHome({ searchParams }: PageProps<"/owner">) {
  const user = await requireUser("OWNER");
  const { registered } = await searchParams;
  const myWalls = await db.query.walls.findMany({ where: eq(walls.ownerId, user.id), orderBy: desc(walls.createdAt) });
  const ids = myWalls.map((w) => w.id);
  const reqs = ids.length
    ? await db.query.bookings.findMany({ where: inArray(bookings.wallId, ids), orderBy: desc(bookings.createdAt), with: { campaign: true, wall: true } })
    : [];
  const waiting = reqs.filter((b) => b.status === "OWNER_REVIEW");
  const others = reqs.filter((b) => ["PERMIT", "INSTALL", "LIVE", "ENDED"].includes(b.status));
  return (
    <div>
      <PageHead title="내 벽" right={<LinkButton href="/owner/walls/new">벽 등록하기</LinkButton>} />
      {registered && <div className="mb-6"><Notice tone="green">등록 신청을 받았어요. 운영자가 조건을 확인한 뒤 알려드려요.</Notice></div>}

      {waiting.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-lg font-bold">답변을 기다리는 광고 요청</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {waiting.map((b) => (
              <li key={b.id}>
                <Link href={`/owner/requests/${b.id}`} className="flex gap-4 rounded-card bg-white p-5 ring-2 ring-brand/30 hover:ring-brand">
                  <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-fill"><Image src={b.fileUrl} alt="" fill sizes="80px" className="object-cover" unoptimized={b.fileUrl.startsWith("/api/")} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between"><b className="text-lg">{b.campaign.brand}</b><Badge tone="blue">어울림 {b.harmonyScore}점</Badge></div>
                    <p className="mt-1 text-sm text-sub">{b.wall.name}, {fmtRange(b.startDate, b.endDate)}</p>
                    <p className="mt-3 text-[15px]">받을 돈 <b className="text-brand-strong">{manwon(b.spaceFee)}</b></p>
                    {b.ownerDeadline && <p className="mt-1 text-sm text-mute">{fmtDate(b.ownerDeadline)}까지 답해주세요</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {myWalls.length === 0 ? (
        <Empty>아직 등록한 벽이 없어요.</Empty>
      ) : (
        <ul className="space-y-4">
          {myWalls.map((w) => (
            <li key={w.id} className="flex gap-5 rounded-card bg-white p-4">
              <div className="relative h-32 w-48 shrink-0 overflow-hidden rounded-ctl"><Image src={w.photoUrl} alt="" fill sizes="192px" className="object-cover" unoptimized={w.photoUrl.startsWith("/api/")} /></div>
              <div className="min-w-0 flex-1 py-1">
                <div className="flex items-center gap-2"><h2 className="text-lg font-bold">{w.name}</h2><Badge tone={WALL_STATUS[w.status].tone}>{WALL_STATUS[w.status].label}</Badge></div>
                <p className="mt-1 text-sm text-sub">{w.address}, {w.floors}층, 벽 {w.wallWidthM} × {w.wallHeightM}m</p>
                <div className="mt-3 flex flex-wrap gap-2">{wallConditions(w).map((k) => <Badge key={k.label} tone={k.ok ? "green" : "red"}>{k.label}{k.ok ? "" : " 확인 필요"}</Badge>)}</div>
                {w.reviewNote && <p className="mt-2 text-sm text-danger">{w.reviewNote}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold">진행 중이거나 끝난 광고</h2>
          <ul className="divide-y divide-line rounded-card bg-white px-6">
            {others.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-4 py-4 text-[15px]">
                <span><b>{b.campaign.brand}</b><span className="ml-3 text-sub">{b.wall.name}, {fmtRange(b.startDate, b.endDate)}</span></span>
                <span className="flex items-center gap-3"><span className="font-semibold">{manwon(b.spaceFee)}</span><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
