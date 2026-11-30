import { after } from "next/server";
import { fillRender } from "@/lib/render-ai";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ownerDecide } from "@/app/actions";
import { AskDialog } from "@/components/AskDialog";
import { Elevation } from "@/components/Elevation";
import { Badge, Button, Card, LinkButton, Notice, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, fmtLong, fmtRange, TIERS, won } from "@/lib/domain";
import { renderFor } from "@/lib/renders";

export default async function RequestPage({ params }: PageProps<"/owner/requests/[id]">) {
  const user = await requireUser("OWNER");
  const { id } = await params;
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, id), with: { campaign: true, wall: true } });
  if (!b || b.wall.ownerId !== user.id) notFound();
  const w = b.wall;
  if (!b.renderUrl) after(() => fillRender(b.id));
  const open = b.status === "OWNER_REVIEW";
  const rows: [string, string][] = [["이용료", won(b.spaceFee)], ["수수료", "광고주 부담"], ["설치와 철거", "등록 업체"], ["어울림 심사", `${b.harmonyScore ?? b.estHarmony}점${b.harmonyScore ? ", 통과" : ""}`]];
  return (
    <div>
      <PageHead
        title={open ? "이 광고를 승인할까요?" : `${b.campaign.brand} 광고`}
        sub={open && b.ownerDeadline ? `${fmtLong(b.ownerDeadline)}까지 답해주세요.` : `${w.name}, ${fmtRange(b.startDate, b.endDate)}`}
        right={open ? undefined : <Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>}
      />
      <div className="flex gap-6 max-lg:flex-col">
        <div className="flex min-w-0 flex-1 gap-4 max-md:flex-col">
          <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} renderUrl={b.renderUrl ?? (b.fileUrl === b.campaign.fileUrl && b.posU === 0.5 && b.posV === 0.5 ? renderFor(w.photoUrl, b.campaign.fileName) : null)} className="!aspect-auto h-[640px] min-w-0 flex-1 rounded-3xl max-lg:h-[62vw] max-lg:min-h-[300px] max-md:flex-none" />
          <Card className="grid h-[640px] w-[280px] shrink-0 place-items-center !p-3 max-md:h-[420px] max-md:w-full">
            <Elevation wallWidthM={w.wallWidthM} wallHeightM={w.wallHeightM} floors={w.floors} zoneWidthM={w.zoneWidthM ?? w.wallWidthM} zoneHeightM={w.zoneHeightM ?? w.wallHeightM / 2} adUrl={b.fileUrl} adWidthM={b.adWidthM} adHeightM={b.adHeightM} posU={b.posU} posV={b.posV} className="h-full max-w-full" />
          </Card>
        </div>
        <Card className="flex h-[640px] w-[432px] shrink-0 flex-col max-lg:h-auto max-lg:w-full">
          <h2 className="text-[26px] font-bold">{b.campaign.brand}</h2>
          <p className="mt-1.5 text-[15px] text-sub">{TIERS[b.campaign.sizeTier].label} {b.adWidthM} × {b.adHeightM}m&nbsp;&nbsp;&nbsp;{fmtRange(b.startDate, b.endDate)}</p>
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-[15px] text-sub">받을 돈</p>
            <p className="mt-1 text-[36px] font-bold leading-tight max-sm:text-[30px]">{won(b.spaceFee)}</p>
          </div>
          <dl className="mt-4 flex flex-col gap-5 text-[15px]">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-sub">{k}</dt><dd className="font-bold">{v}</dd></div>)}
          </dl>
          <div className="mt-auto flex flex-col gap-3 pt-6">
            {open ? (
              <>
                {b.ownerDeadline && <div className="flex h-12 items-center justify-between rounded-xl bg-bg px-4 text-[15px]"><span className="text-body">응답 마감기한</span><b className="text-brand-strong">{fmtLong(b.ownerDeadline)}</b></div>}
                <form action={ownerDecide}>
                  <input type="hidden" name="bookingId" value={b.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <Button block>승인</Button>
                </form>
                <div className="flex gap-3">
                  <AskDialog label="수정 요청" title="어떻게 바꾸면 좋을까요?" className="h-[52px] flex-1 rounded-xl bg-fill text-[16px] font-medium hover:bg-line">
                    <form action={ownerDecide} className="flex flex-col gap-3">
                      <input type="hidden" name="bookingId" value={b.id} />
                      <input type="hidden" name="decision" value="design" />
                      <input name="note" className="field" placeholder="디자인을 건물 색에 맞게" aria-label="수정 요청 내용" />
                      <Button block>수정 요청 보내기</Button>
                    </form>
                  </AskDialog>
                  <AskDialog label="거절" title="거절하는 이유를 알려주세요" className="h-[52px] flex-1 rounded-xl bg-danger-weak text-[16px] font-medium text-danger hover:bg-[#ffdfe1]">
                    <form action={ownerDecide} className="flex flex-col gap-3">
                      <input type="hidden" name="bookingId" value={b.id} />
                      <input type="hidden" name="decision" value="reject" />
                      <select name="reason" className="field" aria-label="거절 사유">{["건물 분위기와 맞지 않아요", "그 기간에는 어려워요", "업종이 맞지 않아요", "그 밖의 사정"].map((r) => <option key={r}>{r}</option>)}</select>
                      <p className="text-[14px] text-sub2">거절하면 광고주가 낸 돈은 전부 돌려줘요.</p>
                      <Button kind="danger" block>거절하기</Button>
                    </form>
                  </AskDialog>
                </div>
              </>
            ) : (
              <>
                <Notice tone="grey">이미 답한 요청이에요.</Notice>
                <LinkButton href="/owner" kind="ghost" block>홈으로</LinkButton>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
