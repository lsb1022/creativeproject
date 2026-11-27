import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { createBooking } from "@/app/actions";
import { Button, Card, Notice, PageHead, Row, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, addDays, count, fmtRange, TIERS, won } from "@/lib/domain";
import { offer } from "@/lib/offers";

export default async function ApplyPage({ params, searchParams }: PageProps<"/ad/campaigns/[id]/apply/[wallId]">) {
  const user = await requireUser("ADVERTISER");
  const { id, wallId } = await params;
  const { error } = await searchParams;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  const w = await db.query.walls.findFirst({ where: and(eq(walls.id, wallId), eq(walls.status, "LISTED")) });
  if (!c || !w) notFound();
  const taken = (await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))).has(w.id);
  const o = offer(c, w);
  return (
    <form action={createBooking}>
      <input type="hidden" name="campaignId" value={c.id} />
      <input type="hidden" name="wallId" value={w.id} />
      <PageHead title="신청 내용을 확인하세요" sub="광고를 끌어서 자리를 옮길 수 있어요." back={`/ad/campaigns/${c.id}/walls/${w.id}`} right={<Stepper steps={AD_STEPS} current={3} />} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={c.fileUrl} fracW={o.fracW} fracH={o.fracH} showZone outline movable className="rounded-[24px]" />
        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-bold">{w.name}</h2>
            <div className="mt-3 divide-y divide-line border-t border-line">
              <Row label="광고">{c.brand}, {TIERS[c.sizeTier].label} {o.size.widthM} × {o.size.heightM}m</Row>
              <Row label="기간">{c.weeks}주 ({fmtRange(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))})</Row>
              <Row label="예상 노출">{count(o.exposure)}회</Row>
            </div>
          </Card>
          <Card>
            <div className="divide-y divide-line">
              <Row label="공간 이용료">{won(o.spaceFee)}</Row>
              <Row label="광고 제작">{won(o.productionFee)}</Row>
              <Row label="허가, 설치, 철거">{won(o.permitFee)}</Row>
              <Row label="서비스 이용료">{won(o.serviceFee)}</Row>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-4">
              <span className="text-[15px] font-semibold">총비용</span>
              <span className="text-2xl font-bold text-brand-strong">{won(o.total)}</span>
            </div>
          </Card>
          <Card className="space-y-4">
            <fieldset className="grid grid-cols-2 gap-2">
              {["카드", "계좌이체"].map((m, i) => (
                <label key={m} className="cursor-pointer">
                  <input type="radio" name="method" value={m} defaultChecked={i === 0} className="peer sr-only" />
                  <span className="grid h-12 place-items-center rounded-ctl bg-fill text-[15px] font-semibold text-sub peer-checked:bg-brand-weak peer-checked:text-brand-strong">{m}</span>
                </label>
              ))}
            </fieldset>
            <label className="flex items-start gap-3 text-sm text-body">
              <input type="checkbox" name="agree" className="mt-0.5 size-5 accent-brand" />
              <span>어울림 심사와 건물주 확인, 구청 허가를 거쳐요. 통과하지 못하면 전부 돌려드려요.</span>
            </label>
            <Button size="lg" block disabled={taken}>{taken ? "그 기간에는 이미 광고가 있어요" : `${won(o.total)} 결제하고 신청`}</Button>
            <p className="text-center text-xs text-mute">지금은 테스트 결제라 실제로 돈이 나가지 않아요.</p>
          </Card>
        </div>
      </div>
    </form>
  );
}
