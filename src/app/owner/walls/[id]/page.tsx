import { and, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateWallSize } from "@/app/actions";
import { FrontView } from "@/components/FrontView";
import { IconCheck } from "@/components/icons";
import { PriceAdjust } from "@/components/PriceAdjust";
import { Badge, Button, Card, LinkButton, Notice, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { count, exposureFor, manwon, PRICE_ADJ_MAX, TIERS, WALL_STATUS, wallOffer, won } from "@/lib/domain";

const tab = (on: boolean) => `grid h-11 w-[88px] place-items-center rounded-[10px] text-[16px] font-bold ${on ? "bg-ink text-white" : "text-sub"}`;

/** 2단계. 사진에서 잰 크기와 추천 가격을 확인한다. 등록을 마친 벽은 같은 화면을 읽기 전용으로 본다. */
export default async function WallPricePage({ params, searchParams }: PageProps<"/owner/walls/[id]">) {
  const user = await requireUser("OWNER");
  const { id } = await params;
  const sp = await searchParams;
  const w = await db.query.walls.findFirst({ where: eq(walls.id, id) });
  if (!w || w.ownerId !== user.id) notFound();
  const draft = w.status === "DRAFT";
  const front = sp.view === "front", edit = draft && sp.edit === "1", ok = !draft || sp.ok === "1";
  const o = wallOffer(w);
  const base = wallOffer(w, 0);
  const exposure = exposureFor(w.dailyFootfall, 28);
  const others = await db.query.walls.findMany({ where: and(eq(walls.status, "LISTED"), ne(walls.id, w.id)), columns: { dailyFootfall: true } });
  const avg = others.length ? others.reduce((a, x) => a + exposureFor(x.dailyFootfall, 28), 0) / others.length : exposure;
  const diff = Math.round((exposure / avg - 1) * 100);
  const q = (extra: Record<string, string>) => "?" + new URLSearchParams({ ...(sp.ok === "1" ? { ok: "1" } : {}), ...extra }).toString();
  const tabs = (
    <div className="absolute left-4 top-4 flex gap-1 rounded-[14px] bg-white p-[5px] shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
      <Link href={q({})} scroll={false} className={tab(!front)}>사진</Link>
      <Link href={q({ view: "front" })} scroll={false} className={tab(front)}>정면</Link>
    </div>
  );
  const photo = "h-[504px] rounded-3xl max-lg:h-[62vw] max-lg:min-h-[300px]";
  return (
    <div>
      <PageHead
        title={draft ? <>이 벽은 4주 <span className="text-brand-strong">{manwon(o.spaceFee)}</span>이 적당해요.</> : w.name}
        sub={draft ? "잰 크기가 맞는지 확인하세요. 가격은 바꿀 수 있어요." : w.status === "REVIEW" ? "운영자가 확인하고 있어요. 가격은 지금도 바꿀 수 있어요." : w.address}
        back="/owner"
        right={draft ? undefined : <Badge tone={WALL_STATUS[w.status].tone}>{WALL_STATUS[w.status].label}</Badge>}
      />
      {sp.error && <div className="mb-6"><Notice tone="red">{String(sp.error)}</Notice></div>}
      <div className="flex gap-6 max-lg:flex-col">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {front && w.adQuad && w.zoneWidthM && w.zoneHeightM ? (
            <FrontView photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} zoneWidthM={w.zoneWidthM} zoneHeightM={w.zoneHeightM} className={photo}>{tabs}</FrontView>
          ) : (
            <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} showZone className={`!aspect-auto ${photo}`}>
              {tabs}
              {draft && <div className="absolute bottom-5 left-1/2 flex h-[60px] -translate-x-1/2 items-center gap-6 whitespace-nowrap rounded-full bg-ink pl-6 pr-2.5 text-[16px] font-medium text-white max-sm:h-[52px] max-sm:gap-3 max-sm:pl-4 max-sm:text-[14px]">
                광고를 걸 자리를 찾았어요
                <Link href={q({ view: "front" })} scroll={false} className="grid h-10 place-items-center rounded-full bg-brand px-4 text-[15px] font-bold max-sm:h-9 max-sm:px-3 max-sm:text-[13px]">정면으로 보기</Link>
              </div>}
            </WallPreview>
          )}
          <div className={`rounded-3xl bg-white px-6 py-5 outline outline-2 -outline-offset-2 max-sm:px-4 ${ok && draft ? "outline-brand" : "outline-line"}`}>
            {edit ? (
              <form action={updateWallSize} className="flex items-end gap-3 max-sm:flex-wrap">
                <input type="hidden" name="wallId" value={w.id} />
                <div className="flex-1"><label className="label" htmlFor="ww">벽 폭 (m)</label><input id="ww" name="wallWidthM" type="number" step="0.1" min={2} max={80} defaultValue={w.wallWidthM} required className="field" /></div>
                <div className="flex-1"><label className="label" htmlFor="wh">벽 높이 (m)</label><input id="wh" name="wallHeightM" type="number" step="0.1" min={4} max={80} defaultValue={w.wallHeightM} required className="field" /></div>
                <Button className="w-[120px] max-sm:w-full">이 크기로</Button>
                <LinkButton href={q({})} scroll={false} kind="ghost" className="max-sm:w-full">취소</LinkButton>
              </form>
            ) : (
              <div className="flex items-center gap-4 max-sm:flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[15px] font-medium text-sub">
                    {ok && draft ? <><IconCheck size={16} strokeWidth={2.6} className="text-brand" /><span className="text-brand-strong">크기를 확인했어요</span></> : draft ? "잰 크기가 맞나요?" : "벽 크기"}
                  </p>
                  <p className="mt-1 text-[26px] font-bold max-sm:text-[22px]">폭 {w.wallWidthM}m <span className="mx-1.5 font-normal text-mute">×</span> 높이 {w.wallHeightM}m</p>
                  {w.aiNote && <p className="mt-1 truncate text-[13px] text-sub2">{w.aiNote}</p>}
                </div>
                {draft && !ok && <LinkButton href="?ok=1" scroll={false} size="lg" className="w-[140px] max-sm:flex-1">맞아요</LinkButton>}
                {draft && <LinkButton href={q({ edit: "1" })} scroll={false} size="lg" kind="weak" className="w-[200px] max-sm:flex-1">직접 입력할게요</LinkButton>}
              </div>
            )}
          </div>
        </div>
        <Card className="flex h-[640px] w-[488px] shrink-0 flex-col max-lg:h-auto max-lg:w-full">
          <p className="text-[15px] font-bold">{!draft ? "4주에 받는 돈" : w.priceAdj ? "정한 가격" : "추천 가격"}</p>
          <p className="mt-1 flex items-baseline gap-2"><span className="text-[40px] font-bold leading-tight text-brand-strong max-sm:text-[32px]">{won(o.spaceFee)}</span><span className="text-[16px] text-sub">/ 4주</span></p>
          <p className="mt-1.5 text-[15px] text-sub">{TIERS[o.tier].label} {TIERS[o.tier].areaM2}㎡ 기준, 내가 받는 돈</p>
          <dl className="mt-4 flex flex-col gap-4 text-[16px]">
            <div className="flex justify-between"><dt className="text-sub">광고주가 내는 돈</dt><dd className="font-bold">{won(o.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-sub">{draft ? "정할 수 있는 범위" : "바꿀 수 있는 범위"}</dt><dd className="font-bold">{manwon(wallOffer(w, -PRICE_ADJ_MAX).spaceFee)} – {manwon(wallOffer(w, PRICE_ADJ_MAX).spaceFee)}</dd></div>
            {w.zoneWidthM && w.zoneHeightM && <div className="flex justify-between"><dt className="text-sub">광고 구역</dt><dd className="font-bold">{w.zoneWidthM} × {w.zoneHeightM}m</dd></div>}
          </dl>
          <div className="mt-5 border-t border-line pt-5">
            <div className="flex items-baseline justify-between"><span className="text-[15px] text-sub">4주 노출</span><span className="text-[24px] font-bold">{count(exposure)}회</span></div>
            <div className="mt-2 flex flex-col gap-1.5">
              <span className="h-2.5 rounded-full bg-brand" style={{ width: `${Math.min(100, (exposure / Math.max(exposure, avg)) * 100)}%` }} />
              <span className="h-2.5 rounded-full bg-[#d1d6db]" style={{ width: `${Math.min(100, (avg / Math.max(exposure, avg)) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[14px] font-medium text-brand-strong">{others.length === 0 || diff === 0 ? "등록된 다른 벽과 비슷해요" : `등록된 다른 벽보다 ${Math.abs(diff)}% ${diff > 0 ? "많아요" : "적어요"}`}</p>
          </div>
          <div className="mt-auto flex flex-col gap-3 pt-6">
            {draft ? (
              <>
                {ok ? <LinkButton href={`/owner/walls/${w.id}/register`} block>이 가격으로 등록</LinkButton> : <Button disabled block kind="ghost">크기를 먼저 확인해주세요</Button>}
                <PriceAdjust wallId={w.id} base={base.spaceFee} adj={w.priceAdj} max={PRICE_ADJ_MAX} keepOk={sp.ok === "1"} />
              </>
            ) : (
              <>
                {w.status === "REJECTED" && <Notice tone="red">반려됐어요. {w.reviewNote}</Notice>}
                {w.status === "REJECTED" && <LinkButton href={`/owner/walls/${w.id}/register`} block>고쳐서 다시 신청</LinkButton>}
                <PriceAdjust wallId={w.id} base={base.spaceFee} adj={w.priceAdj} max={PRICE_ADJ_MAX} primary />
                <LinkButton href="/owner" block kind="ghost">홈으로</LinkButton>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
