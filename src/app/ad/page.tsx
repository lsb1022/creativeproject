import { UploadButton } from "@/components/UploadButton";
import { renderFor } from "@/lib/renders";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { IconChevronRight, IconImage } from "@/components/icons";
import { Badge, PageHead, Empty } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtRange, man, TIERS } from "@/lib/domain";

export default async function AdHome() {
  const user = await requireUser("ADVERTISER");
  const list = await db.query.campaigns.findMany({ where: eq(campaigns.advertiserId, user.id), orderBy: desc(campaigns.createdAt), with: { bookings: { with: { wall: true } } } });
  const rows = list.flatMap((c) => c.bookings.map((b) => ({ c, b })));
  const active = rows.filter((r) => !["ENDED", "REJECTED", "CANCELLED"].includes(r.b.status));
  const past = rows.filter((r) => ["ENDED", "REJECTED", "CANCELLED"].includes(r.b.status));
  const drafts = list.filter((c) => c.bookings.length === 0);
  const item = ({ c, b }: (typeof rows)[number], pastRow: boolean) => (
    <Link key={b.id} href={`/ad/bookings/${b.id}`} className="flex h-[120px] items-center gap-5 rounded-[20px] bg-white p-4 hover:bg-[#fcfdfe] max-sm:h-auto max-sm:gap-3 max-sm:p-3">
      <WallPreview photoUrl={b.wall.photoUrl} photoW={b.wall.photoW} photoH={b.wall.photoH} quad={b.wall.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (b.wall.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (b.wall.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} renderUrl={b.renderUrl ?? (b.fileUrl === c.fileUrl && b.posU === 0.5 && b.posV === 0.5 ? renderFor(b.wall.photoUrl, c.fileName) : null)} className="!aspect-auto h-[88px] w-[140px] shrink-0 rounded-xl max-sm:h-[64px] max-sm:w-[88px]" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[19px] font-bold max-sm:text-[16px]">{c.brand}</div>
        <div className="mt-1.5 truncate text-[15px] text-sub max-sm:text-[13px]">{pastRow ? `${fmtRange(b.startDate, b.endDate)}   노출 ${man(b.exposure)} 회` : `${b.wall.name}   ${TIERS[c.sizeTier].label}   ${fmtRange(b.startDate, b.endDate)}`}</div>
      </div>
      <Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>
      <IconChevronRight size={24} className="text-mute max-sm:hidden" />
    </Link>
  );
  return (
    <div>
      <PageHead title={`진행 중인 광고 ${active.length}건`} sub="광고를 눌러 진행 상황을 보거나 새 광고를 올리세요." />
      <div className="flex items-start gap-6 max-lg:flex-col max-lg:items-stretch">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {active.map((r) => item(r, false))}
          {drafts.map((c) => (
            <Link key={c.id} href={`/ad/campaigns/${c.id}`} className="flex h-[120px] items-center gap-5 rounded-[20px] bg-white p-4 hover:bg-[#fcfdfe] max-sm:h-auto max-sm:gap-3 max-sm:p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="grid h-[88px] w-[140px] shrink-0 place-items-center rounded-xl bg-bg max-sm:h-[64px] max-sm:w-[88px]"><img src={c.fileUrl} alt="" className="h-[76px] rounded-sm max-sm:h-[54px]" /></span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[19px] font-bold max-sm:text-[16px]">{c.brand}</div>
                <div className="mt-1.5 truncate text-[15px] text-sub max-sm:text-[13px]">{c.district} 주변   {TIERS[c.sizeTier].label}   아직 신청 전이에요</div>
              </div>
              <Badge tone="grey">벽 고르는 중</Badge>
              <IconChevronRight size={24} className="text-mute max-sm:hidden" />
            </Link>
          ))}
          {active.length + drafts.length === 0 && <Empty title="진행 중인 광고가 없어요" className="!py-10">광고 파일을 올리면 잘 보이고 잘 어울리는 벽을 찾아드려요.</Empty>}
          {past.length > 0 && <h2 className="text-[18px] font-bold text-sub">지난 광고</h2>}
          {past.map((r) => item(r, true))}
        </div>
        <div className="flex h-[600px] w-[468px] shrink-0 flex-col rounded-3xl bg-white p-6 max-lg:h-auto max-lg:w-full">
          <div className="flex flex-1 flex-col items-center justify-center gap-[18px] pb-[26px] max-lg:gap-3 max-lg:py-6">
            <span className="grid size-24 place-items-center max-lg:size-16 rounded-full bg-brand-weak text-brand"><IconImage size={44} /></span>
            <p className="text-[24px] font-bold">새 광고 올리기</p>
            <p className="text-[16px] text-sub">파일만 올리면 벽을 추천해요</p>
          </div>
          <UploadButton className="inline-flex h-[60px] w-full items-center justify-center rounded-[14px] bg-brand px-5 text-[18px] font-bold text-white hover:bg-brand-strong">광고 파일 올리기</UploadButton>
        </div>
      </div>
    </div>
  );
}
