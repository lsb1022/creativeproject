import { renderFor } from "@/lib/renders";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ownerDecide } from "@/app/actions";
import { Badge, Button, Card, Notice, PageHead, Row } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtDate, fmtRange, won } from "@/lib/domain";

export default async function RequestPage({ params }: PageProps<"/owner/requests/[id]">) {
  const user = await requireUser("OWNER");
  const { id } = await params;
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, id), with: { campaign: true, wall: true } });
  if (!b || b.wall.ownerId !== user.id) notFound();
  const w = b.wall;
  const open = b.status === "OWNER_REVIEW";
  return (
    <div>
      <PageHead title={`${b.campaign.brand} 광고 요청`} sub={`${w.name}, ${fmtRange(b.startDate, b.endDate)}`} back="/owner" right={<Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} renderUrl={b.renderUrl ?? (b.fileUrl === b.campaign.fileUrl && b.posU === 0.5 && b.posV === 0.5 ? renderFor(w.photoUrl, b.campaign.fileName) : null)} className="rounded-[24px]" />
        <div className="space-y-4">
          <Card>
            <div className="divide-y divide-line">
              <Row label="광고주">{b.campaign.brand} ({b.campaign.category})</Row>
              <Row label="어울림 심사"><b>{b.harmonyScore}점, 통과</b></Row>
              <Row label="기간">{fmtRange(b.startDate, b.endDate)}</Row>
              <Row label="받을 돈"><b className="text-brand-strong">{won(b.spaceFee)}</b></Row>
            </div>
            <p className="mt-3 text-sm text-sub">광고 안에 가게 위치 문구와 QR이 들어가서, 이 건물의 가게로 오해하지 않아요.</p>
          </Card>
          {open ? (
            <>
              {b.ownerDeadline && <Notice>{fmtDate(b.ownerDeadline)}까지 답해주세요.</Notice>}
              <form action={ownerDecide}>
                <input type="hidden" name="bookingId" value={b.id} />
                <input type="hidden" name="decision" value="approve" />
                <Button size="lg" block>승인하기</Button>
              </form>
              <Card>
                <form action={ownerDecide} className="space-y-3">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <input type="hidden" name="decision" value="design" />
                  <label className="label" htmlFor="note">디자인을 바꿔서 받고 싶어요</label>
                  <input id="note" name="note" className="field" placeholder="디자인을 건물 색에 맞게" />
                  <Button kind="weak" block>수정 요청하기</Button>
                </form>
              </Card>
              <Card>
                <form action={ownerDecide} className="space-y-3">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <label className="label" htmlFor="reason">거절 사유</label>
                  <select id="reason" name="reason" className="field">{["건물 분위기와 맞지 않아요", "그 기간에는 어려워요", "업종이 맞지 않아요", "그 밖의 사정"].map((r) => <option key={r}>{r}</option>)}</select>
                  <Button kind="danger" block>거절하기</Button>
                </form>
              </Card>
            </>
          ) : (
            <Notice tone="grey">이미 답한 요청이에요.</Notice>
          )}
        </div>
      </div>
    </div>
  );
}
