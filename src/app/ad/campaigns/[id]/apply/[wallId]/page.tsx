import { payLogos } from "@/lib/renders";
import { after } from "next/server";
import { AutoRefresh } from "@/components/AutoRefresh";
import { previewsFor } from "@/lib/render-ai";
import { renderFor } from "@/lib/renders";
import { Pending } from "@/components/Pending";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { createBooking } from "@/app/actions";
import { IconCheck } from "@/components/icons";
import { PayMethods } from "@/components/PayMethods";
import { Button, Card, Notice, PageHead, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, addDays, count, fmtLong, fmtRange, TIERS, won } from "@/lib/domain";
import { offer } from "@/lib/offers";

export default async function ApplyPage({ params, searchParams }: PageProps<"/ad/campaigns/[id]/apply/[wallId]">) {
  const user = await requireUser("ADVERTISER");
  const { id, wallId } = await params;
  const sp = await searchParams;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  const w = await db.query.walls.findFirst({ where: and(eq(walls.id, wallId), eq(walls.status, "LISTED")) });
  if (!c || !w) notFound();
  const taken = (await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))).has(w.id);
  const o = offer(c, w);
  const pos = (v: unknown) => { const n = Number(v); return typeof v === "string" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5; };
  const posU = pos(sp.posU), posV = pos(sp.posV);
  const centered = posU === 0.5 && posV === 0.5;
  const pv = await previewsFor(centered && !renderFor(w.photoUrl, c.fileName) ? [{ wall: w, ad: { fileUrl: c.fileUrl, adWidthM: o.size.widthM, adHeightM: o.size.heightM } }] : []);
  after(() => pv.start());
  const info: [string, string][] = [
    ["위치", w.name],
    ["크기", `${TIERS[c.sizeTier].label} ${o.size.widthM} × ${o.size.heightM}m`],
    ["기간", fmtRange(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))],
    [`${c.weeks}주 노출`, `${count(o.exposure)}회`],
  ];
  const fees: [string, number][] = [["공간 이용료", o.spaceFee], ["광고 제작", o.productionFee], ["허가, 설치, 철거", o.permitFee], ["서비스 이용료", o.serviceFee]];
  return (
    <form action={createBooking}>
      <Pending title="신청하고 있어요" sub="1분쯤 걸려요." steps={["결제 확인", "어울림 살펴보기", "벽에 걸린 모습 그리기"]} />
      <input type="hidden" name="campaignId" value={c.id} />
      <input type="hidden" name="wallId" value={w.id} />
      {pv.pending.size > 0 && <AutoRefresh />}
      <input type="hidden" name="posU" value={posU} />
      <input type="hidden" name="posV" value={posV} />
      <PageHead title="비용을 확인해주세요." sub="금액을 확인하고 신청하기를 누르세요." back={`/ad/campaigns/${c.id}/walls/${w.id}`} right={<Stepper steps={AD_STEPS} current={4} />} />
      {sp.error && <div className="mb-6"><Notice tone="red">{String(sp.error)}</Notice></div>}
      <div className="flex gap-6 max-lg:flex-col">
        <Card className="flex h-[640px] min-w-0 flex-1 flex-col gap-3.5 max-lg:h-auto max-lg:flex-none">
          <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={c.fileUrl} fracW={o.fracW} fracH={o.fracH} posU={posU} posV={posV} renderUrl={posU === 0.5 && posV === 0.5 ? renderFor(w.photoUrl, c.fileName) ?? pv.done.get(w.id) : null} className="!aspect-auto h-[380px] shrink-0 rounded-2xl max-lg:h-[62vw] max-lg:min-h-[240px]" />
          {info.map(([k, v]) => (
            <div key={k} className="flex h-9 items-center justify-between">
              <span className="shrink-0 text-[17px] font-medium text-sub max-sm:text-[15px]">{k}</span>
              <span className="truncate pl-3 text-[18px] font-bold max-sm:text-[16px]">{v}</span>
            </div>
          ))}
        </Card>
        <Card className="flex h-[640px] w-[528px] shrink-0 flex-col gap-2.5 max-lg:h-auto max-lg:w-full">
          <p className="text-[15px] text-sub">총비용</p>
          <p className="text-[34px] font-bold">{won(o.total)}</p>
          <hr className="border-line" />
          {fees.map(([k, v]) => (
            <div key={k} className="flex h-7 items-center justify-between text-[16px]">
              <span className="text-sub">{k}</span>
              <span className="font-bold">{won(v)}</span>
            </div>
          ))}
          <div className="flex h-[76px] items-center gap-4 rounded-[18px] bg-bg px-5 max-sm:h-auto max-sm:gap-3 max-sm:px-4 max-sm:py-3">
            <span className="grid size-[52px] shrink-0 place-items-center rounded-[14px] bg-white text-brand"><IconCheck size={26} /></span>
            <div>
              <p className="text-[19px] font-bold max-sm:text-[17px]">허가, 설치, 철거 포함</p>
              <p className="mt-1 text-[15px] text-sub max-sm:text-[13px] max-sm:leading-snug">등록된 옥외광고 업체가 구청 허가부터 진행해요</p>
            </div>
          </div>
          <div className="mt-auto flex flex-col gap-2.5 max-lg:mt-4">
            <PayMethods logos={payLogos()} />
            <Button block disabled={taken}>{taken ? "그 기간에는 이미 광고가 있어요" : "신청하기"}</Button>
            <p className="text-center text-[14px] leading-snug text-sub2">{fmtLong(addDays(c.startDate, -14))}까지 취소하면 전액 돌려드려요. 지금은 테스트 결제예요</p>
          </div>
        </Card>
      </div>
    </form>
  );
}
