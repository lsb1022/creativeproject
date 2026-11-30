import { Pending } from "@/components/Pending";
import { after } from "next/server";
import { fillRender } from "@/lib/render-ai";
import { renderFor } from "@/lib/renders";
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { cancelBooking, respondRevision } from "@/app/actions";
import { IconBell, IconCheck } from "@/components/icons";
import { ImageInput } from "@/components/ImageInput";
import { Badge, Button, Card, LinkButton, Notice, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { bookings, harmonyReviews } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, BOOKING_STEPS, fmtLong, HARMONY_ITEMS, HARMONY_PASS } from "@/lib/domain";

export default async function BookingPage({ params, searchParams }: PageProps<"/ad/bookings/[id]">) {
  const user = await requireUser("ADVERTISER");
  const { id } = await params;
  const { error } = await searchParams;
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, id), with: { campaign: true, wall: true, reviews: { orderBy: desc(harmonyReviews.createdAt), limit: 1 } } });
  if (!b || b.campaign.advertiserId !== user.id) notFound();
  const st = BOOKING_STATUS[b.status];
  const review = b.reviews[0];
  const w = b.wall;
  if (!b.renderUrl) after(() => fillRender(b.id));
  const frac = { fracW: Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM)), fracH: Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM)) };
  const closed = b.status === "REJECTED" || b.status === "CANCELLED";
  const cancellable = ["HARMONY_REVIEW", "REVISION_PROPOSED", "OWNER_REVIEW"].includes(b.status);
  const head: Record<string, [string, string]> = {
    HARMONY_REVIEW: ["신청했어요.", "어울림 심사부터 시작해요. 결과는 알림으로 알려드려요."],
    REVISION_PROPOSED: ["시안을 확인해주세요.", "어울림 심사에서 수정 제안이 왔어요."],
    OWNER_REVIEW: ["신청했어요.", `건물주가 ${b.ownerDeadline ? fmtLong(b.ownerDeadline) : "곧"}까지 답해요. 승인되면 알림으로 알려드려요.`],
    PERMIT: ["건물주가 승인했어요.", "구청 허가를 신청했어요. 허가가 나면 제작을 시작해요."],
    INSTALL: ["허가가 났어요.", "광고를 만들고 설치하는 중이에요."],
    LIVE: ["광고 중이에요.", `${fmtLong(b.endDate)}까지 걸려 있어요.`],
    ENDED: ["광고가 끝났어요.", "철거를 마쳤어요."],
    REJECTED: ["건물주가 거절했어요.", `${b.rejectReason ?? ""} 결제한 금액은 전부 돌려드렸어요.`],
    CANCELLED: ["취소한 신청이에요.", "결제한 금액은 전부 돌려드렸어요."],
  };
  return (
    <div>
      <PageHead title={head[b.status][0]} sub={head[b.status][1]} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}

      {b.status === "REVISION_PROPOSED" && review && (
        <Card className="mb-6">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 className="text-[22px] font-bold">{review.revisedFileUrl ? "건물에 맞게 고쳐봤어요. 이건 어때요?" : "시안을 조금 고쳐주세요"}</h2>
              <p className="mt-1.5 text-[15px] text-sub">어울림 심사 {review.total}점, 기준 {HARMONY_PASS}점{review.note ? `. ${review.note}` : ""}</p>
            </div>
            <Badge tone="orange">{review.total}점</Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-[14px]">
            {HARMONY_ITEMS.map((i) => <span key={i.key} className="rounded-xl bg-bg px-3 py-2.5 text-body">{i.label} <b>{review[i.key]} / 5</b></span>)}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-5 max-sm:grid-cols-1">
            <div>
              <p className="mb-2 text-[14px] font-medium text-sub">올린 시안</p>
              <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} {...frac} posU={b.posU} posV={b.posV} className="rounded-2xl" />
            </div>
            {review.revisedFileUrl && (
              <div>
                <p className="mb-2 text-[14px] font-medium text-sub">운영자가 고친 시안</p>
                <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={review.revisedFileUrl} {...frac} posU={b.posU} posV={b.posV} className="rounded-2xl" />
              </div>
            )}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-5 max-sm:grid-cols-1">
            {review.revisedFileUrl && (
              <form action={respondRevision}>
                <Pending title="고친 시안으로 바꾸고 있어요" sub="벽에 걸린 모습을 다시 그리는 중이에요. 30초쯤 걸려요." />
                <input type="hidden" name="bookingId" value={b.id} />
                <input type="hidden" name="decision" value="accept" />
                <Button size="lg" block>고친 시안으로 진행</Button>
              </form>
            )}
            <form action={respondRevision} className="space-y-3">
              <Pending title="새 시안을 올리고 있어요" sub="어울림을 다시 살펴보는 중이에요." />
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="decision" value="reupload" />
              <ImageInput name="file" hint="직접 고친 파일 올리기" />
              <Button kind="weak" block>새 파일로 다시 심사받기</Button>
            </form>
          </div>
        </Card>
      )}

      <div className="flex gap-6 max-lg:flex-col">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} {...frac} posU={b.posU} posV={b.posV} renderUrl={b.renderUrl ?? (b.fileUrl === b.campaign.fileUrl && b.posU === 0.5 && b.posV === 0.5 ? renderFor(w.photoUrl, b.campaign.fileName) : null)} className="!aspect-auto h-[640px] min-w-0 flex-1 rounded-3xl max-lg:h-[62vw] max-lg:min-h-[320px] max-lg:flex-none" />
        <Card className="flex h-[640px] w-[432px] shrink-0 flex-col gap-[18px] max-lg:h-auto max-lg:w-full">
          <div><Badge tone={st.tone}>{st.label}</Badge></div>
          <h2 className="text-[22px] font-bold">진행은 WALLIT이 챙길게요.</h2>
          <ol className="flex flex-col gap-4">
            {BOOKING_STEPS.map((s, i) => {
              const done = !closed && i < st.step;
              const now = !closed && i === st.step;
              return (
                <li key={s} className="flex h-6 items-center gap-3">
                  <span className={`grid size-6 place-items-center rounded-full ${done ? "bg-brand text-white" : now ? "border-2 border-brand bg-white" : "bg-fill"}`}>{done && <IconCheck size={14} strokeWidth={3} />}</span>
                  <span className={`text-[16px] ${now ? "font-bold text-ink" : done ? "text-ink" : "text-sub2"}`}>{s}</span>
                  {now && b.status === "OWNER_REVIEW" && b.ownerDeadline && <span className="text-[14px] text-brand">{fmtLong(b.ownerDeadline)}까지</span>}
                </li>
              );
            })}
          </ol>
          <div className="flex h-[74px] items-center gap-3 rounded-2xl bg-brand-weak px-[18px] text-brand-strong">
            <IconBell size={24} />
            <div className="text-[15px]">
              <p className="font-bold">{b.installer ? `설치 업체: ${b.installer}` : "설치 일정이 나오면"}</p>
              <p className="mt-0.5 font-medium">알림으로 바로 알려드려요</p>
            </div>
          </div>
          <div className="mt-auto flex flex-col gap-[18px] pb-16 max-lg:pb-0">
            <LinkButton href="/ad" block>홈으로</LinkButton>
            {cancellable && (
              <form action={cancelBooking}><input type="hidden" name="bookingId" value={b.id} /><button className="text-[15px] font-medium text-sub2 underline underline-offset-2">신청 취소하기</button></form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
