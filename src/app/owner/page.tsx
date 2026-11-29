import { renderFor } from "@/lib/renders";
import { and, desc, eq, inArray } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconCalendar, IconImage, IconUser } from "@/components/icons";
import { Badge, LinkButton, Notice, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { bookings, payouts, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtLong, fmtRange, man, manwon, TIERS, WALL_STATUS, won } from "@/lib/domain";

function Tile({ icon, label, value, green }: { icon: ReactNode; label: string; value: string; green?: boolean }) {
  return (
    <div className="flex h-[92px] flex-1 items-center gap-4 rounded-[20px] bg-white p-5 max-lg:flex-none">
      <span className={`grid size-[52px] place-items-center rounded-2xl ${green ? "bg-[#f0faf6] text-[#03b26c]" : "bg-brand-weak text-brand"}`}>{icon}</span>
      <div>
        <p className="text-[14px] font-medium text-sub">{label}</p>
        <p className="mt-0.5 text-[26px] font-bold max-sm:text-[22px]">{value}</p>
      </div>
    </div>
  );
}

export default async function OwnerHome({ searchParams }: PageProps<"/owner">) {
  const user = await requireUser("OWNER");
  const { registered } = await searchParams;
  const myWalls = await db.query.walls.findMany({ where: eq(walls.ownerId, user.id), orderBy: desc(walls.createdAt) });
  const ids = myWalls.map((w) => w.id);
  const reqs = ids.length ? await db.query.bookings.findMany({ where: inArray(bookings.wallId, ids), orderBy: desc(bookings.createdAt), with: { campaign: true, wall: true } }) : [];
  const waiting = reqs.filter((b) => b.status === "OWNER_REVIEW");
  const others = reqs.filter((b) => ["PERMIT", "INSTALL", "LIVE", "ENDED"].includes(b.status));
  const running = reqs.filter((b) => ["PERMIT", "INSTALL", "LIVE"].includes(b.status));
  const scheduled = await db.query.payouts.findMany({ where: and(eq(payouts.ownerId, user.id), eq(payouts.status, "SCHEDULED")) });
  const due = scheduled.reduce((a, p) => a + p.amount, 0) + waiting.reduce((a, b) => a + b.spaceFee, 0);
  const seen = [...waiting, ...running].reduce((a, b) => a + b.exposure, 0);
  const first = waiting[0];
  return (
    <div>
      <PageHead
        title={waiting.length ? `승인할 광고가 ${waiting.length}건 있어요.` : "내 벽"}
        sub={first?.ownerDeadline ? `요청을 눌러 광고를 보고 ${fmtLong(first.ownerDeadline)}까지 승인하거나 거절하세요.` : "새 광고 요청이 오면 알림으로 알려드려요."}
      />
      {registered && <div className="mb-6"><Notice tone="green">등록 신청을 받았어요. 운영자가 조건을 확인한 뒤 알려드려요.</Notice></div>}
      <div className="flex flex-col gap-5">
        <div className="flex gap-5 max-lg:flex-col max-lg:gap-3">
          <Tile icon={<IconUser size={26} />} label="신청된 광고를 보게 될 사람" value={seen ? `약 ${man(seen)} 회` : "아직 없어요"} />
          <Tile green icon={<IconImage size={26} />} label="진행 중인 광고" value={`${running.length}건`} />
          <Tile icon={<IconCalendar size={26} />} label="받을 돈" value={won(due)} />
        </div>
        <div className="flex items-start gap-5 max-lg:flex-col max-lg:items-stretch">
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {waiting.length === 0 && <div className="grid h-[470px] place-items-center max-lg:h-[200px] rounded-3xl bg-white text-[17px] text-mute">지금은 답할 광고 요청이 없어요.</div>}
            {waiting.map((b) => (
              <div key={b.id} className="flex h-[470px] gap-6 rounded-3xl bg-white p-6 max-md:h-auto max-md:flex-col max-md:gap-4 max-md:p-4 outline outline-[1.5px] -outline-offset-1 outline-[#b0c9f5]">
                <div className="relative w-[340px] shrink-0 overflow-hidden rounded-2xl max-md:h-[62vw] max-md:w-full">
                  <WallPreview photoUrl={b.wall.photoUrl} photoW={b.wall.photoW} photoH={b.wall.photoH} quad={b.wall.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (b.wall.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (b.wall.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} renderUrl={b.renderUrl ?? (b.fileUrl === b.campaign.fileUrl && b.posU === 0.5 && b.posV === 0.5 ? renderFor(b.wall.photoUrl, b.campaign.fileName) : null)} className="!aspect-auto h-full" />
                  <div className="absolute left-3 top-3"><Badge tone="solidRed">새 요청</Badge></div>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-[15px] text-sub2">광고 요청이 들어왔어요</p>
                  <p className="mt-1.5 text-[24px] font-bold">{b.campaign.brand}</p>
                  <dl className="mt-[26px] flex flex-col gap-3.5 text-[15px] max-md:mt-4">
                    {([
                      ["기간", `${fmtLong(b.startDate)} – ${fmtLong(b.endDate)}, ${b.campaign.weeks}주`],
                      ["걸릴 곳", b.wall.name],
                      ["크기", `${TIERS[b.campaign.sizeTier].label} ${b.adWidthM} × ${b.adHeightM}m`],
                      ["어울림 심사", `${b.harmonyScore}점, 통과`],
                    ] as const).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4"><dt className="shrink-0 text-sub2">{k}</dt><dd className="truncate font-medium">{v}</dd></div>
                    ))}
                    {b.ownerDeadline && <div className="flex justify-between"><dt className="text-sub2">답하기 마감</dt><dd className="font-bold text-danger">{fmtLong(b.ownerDeadline)}까지</dd></div>}
                  </dl>
                  <div className="mt-auto flex h-[66px] items-center justify-between rounded-[14px] bg-bg px-5 max-md:mt-5">
                    <span className="text-[16px] font-medium text-sub">받을 돈</span>
                    <span className="text-[28px] font-bold max-sm:text-[22px]">{won(b.spaceFee)}</span>
                  </div>
                  <div className="mt-1.5 flex items-start gap-2.5">
                    <LinkButton href={`/owner/requests/${b.id}`} kind="ghost" className="w-[110px] max-sm:w-[84px]">거절</LinkButton>
                    <LinkButton href={`/owner/requests/${b.id}`} size="lg" className="flex-1">보고 승인하기</LinkButton>
                  </div>
                </div>
              </div>
            ))}
            {others.length > 0 && (
              <div className="rounded-3xl bg-white px-6 py-2">
                {others.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-4 border-b border-line py-4 text-[15px] last:border-0 max-sm:flex-col max-sm:items-start max-sm:gap-2">
                    <span className="truncate max-sm:max-w-full"><b>{b.campaign.brand}</b><span className="ml-3 text-sub">{b.wall.name}, {fmtRange(b.startDate, b.endDate)}</span></span>
                    <span className="flex shrink-0 items-center gap-3"><b>{manwon(b.spaceFee)}</b><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex w-[432px] shrink-0 flex-col gap-3 rounded-3xl bg-white p-6 max-lg:w-full max-sm:p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold">내 벽</h2>
              <span className="text-[18px] font-bold text-brand-strong">{myWalls.length}</span>
            </div>
            {myWalls.map((w) => (
              <Link key={w.id} href={`/owner/walls/${w.id}`} className="flex h-24 items-center gap-3 rounded-2xl bg-bg p-3 hover:bg-fill">
                <div className="relative size-[72px] shrink-0 overflow-hidden rounded-xl"><Image src={w.photoUrl} alt="" fill sizes="72px" className="object-cover" unoptimized={w.photoUrl.startsWith("/api/")} /></div>
                <div className="min-w-0">
                  <p className="truncate text-[17px] font-bold">{w.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge tone={WALL_STATUS[w.status].tone}>{WALL_STATUS[w.status].label}</Badge>
                    <span className="truncate text-[14px] text-sub2">{w.status === "REVIEW" ? "1~2일 걸려요" : w.status === "REJECTED" ? w.reviewNote : `광고 ${reqs.filter((b) => b.wallId === w.id && ["PERMIT", "INSTALL", "LIVE", "OWNER_REVIEW"].includes(b.status)).length}개`}</span>
                  </div>
                </div>
              </Link>
            ))}
            <Link href="/owner/walls/new" className="flex h-[168px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#b0c9f5] hover:bg-brand-weak/40">
              <span className="grid size-11 place-items-center rounded-full bg-brand-weak text-[26px] font-bold leading-none text-brand-strong">+</span>
              <span className="text-[16px] font-bold text-brand-strong">벽 추가하기</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
