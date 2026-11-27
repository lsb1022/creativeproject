import { desc, eq } from "drizzle-orm";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cancelBooking, respondRevision } from "@/app/actions";
import { ImageInput } from "@/components/ImageInput";
import { Badge, Button, Card, Notice, PageHead, Row, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { bookings, harmonyReviews } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, BOOKING_STEPS, count, fmtDate, fmtRange, HARMONY_ITEMS, HARMONY_PASS, won } from "@/lib/domain";

export default async function BookingPage({ params, searchParams }: PageProps<"/ad/bookings/[id]">) {
  const user = await requireUser("ADVERTISER");
  const { id } = await params;
  const { done, error } = await searchParams;
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, id), with: { campaign: true, wall: true, reviews: { orderBy: desc(harmonyReviews.createdAt), limit: 1 } } });
  if (!b || b.campaign.advertiserId !== user.id) notFound();
  const st = BOOKING_STATUS[b.status];
  const review = b.reviews[0];
  const w = b.wall;
  const frac = { fracW: Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM)), fracH: Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM)) };
  const closed = b.status === "REJECTED" || b.status === "CANCELLED";
  return (
    <div>
      <PageHead title={w.name} sub={`${b.campaign.brand}, ${fmtRange(b.startDate, b.endDate)}`} back="/ad" right={<Badge tone={st.tone}>{st.label}</Badge>} />
      {done && <div className="mb-6"><Notice tone="green">신청했어요. 어울림 심사부터 시작해요.</Notice></div>}
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      {!closed && <div className="mb-6 overflow-x-auto"><Stepper steps={BOOKING_STEPS} current={b.status === "ENDED" ? 6 : st.step} /></div>}
      {b.status === "REJECTED" && <div className="mb-6"><Notice tone="red">건물주가 거절했어요 ({b.rejectReason}). 결제한 금액은 전부 돌려드렸어요.</Notice></div>}
      {b.status === "CANCELLED" && <div className="mb-6"><Notice tone="grey">취소한 신청이에요. 결제한 금액은 전부 돌려드렸어요.</Notice></div>}

      {b.status === "REVISION_PROPOSED" && review && (
        <Card className="mb-6">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold">{review.revisedFileUrl ? "건물에 맞게 고쳐봤어요. 이건 어때요?" : "시안을 조금 고쳐주세요"}</h2>
              <p className="mt-1 text-[15px] text-sub">어울림 심사 {review.total}점, 기준 {HARMONY_PASS}점{review.note ? `. ${review.note}` : ""}</p>
            </div>
            <Badge tone="orange">{review.total}점</Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            {HARMONY_ITEMS.map((i) => <span key={i.key} className="rounded-lg bg-bg px-3 py-2 text-body">{i.label} <b>{review[i.key]} / 5</b></span>)}
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <p className="label">올린 시안</p>
              <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} {...frac} posU={b.posU} posV={b.posV} className="rounded-card" />
            </div>
            {review.revisedFileUrl && (
              <div>
                <p className="label">운영자가 고친 시안</p>
                <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={review.revisedFileUrl} {...frac} posU={b.posU} posV={b.posV} className="rounded-card" />
              </div>
            )}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {review.revisedFileUrl && (
              <form action={respondRevision}>
                <input type="hidden" name="bookingId" value={b.id} />
                <input type="hidden" name="decision" value="accept" />
                <Button size="lg" block>고친 시안으로 진행</Button>
              </form>
            )}
            <form action={respondRevision} className="space-y-3">
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="decision" value="reupload" />
              <ImageInput name="file" hint="직접 고친 파일 올리기" />
              <Button kind="weak" block>새 파일로 다시 심사받기</Button>
            </form>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} {...frac} posU={b.posU} posV={b.posV} className="rounded-[24px]" />
        <div className="space-y-4">
          <Card>
            <div className="flex gap-4">
              <div className="relative h-24 w-[68px] shrink-0 overflow-hidden rounded-lg bg-fill"><Image src={b.fileUrl} alt="" fill sizes="68px" className="object-cover" unoptimized={b.fileUrl.startsWith("/api/")} /></div>
              <div className="min-w-0 flex-1 divide-y divide-line">
                <Row label="크기">{b.adWidthM} × {b.adHeightM}m</Row>
                <Row label="예상 노출">{count(b.exposure)}회</Row>
                <Row label="어울림">{b.harmonyScore ? `${b.harmonyScore}점` : `예상 ${b.estHarmony}점`}</Row>
              </div>
            </div>
          </Card>
          <Card>
            <div className="divide-y divide-line">
              <Row label="공간 이용료">{won(b.spaceFee)}</Row>
              <Row label="광고 제작">{won(b.productionFee)}</Row>
              <Row label="허가, 설치, 철거">{won(b.permitFee)}</Row>
              <Row label="서비스 이용료">{won(b.serviceFee)}</Row>
              <Row label="총비용"><b className="text-brand-strong">{won(b.total)}</b></Row>
            </div>
          </Card>
          {b.status === "OWNER_REVIEW" && b.ownerDeadline && <Notice>건물주 답변 마감은 {fmtDate(b.ownerDeadline)}이에요.</Notice>}
          {b.installer && <Notice tone="grey">설치 업체: {b.installer}</Notice>}
          {["HARMONY_REVIEW", "REVISION_PROPOSED", "OWNER_REVIEW"].includes(b.status) && (
            <form action={cancelBooking}><input type="hidden" name="bookingId" value={b.id} /><Button kind="ghost" block>신청 취소하고 환불받기</Button></form>
          )}
        </div>
      </div>
    </div>
  );
}
