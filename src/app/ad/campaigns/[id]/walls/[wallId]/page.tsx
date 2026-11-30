import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FrontView } from "@/components/FrontView";
import { IconHand } from "@/components/icons";
import { Map } from "@/components/Map";
import { Button, Card, LinkButton, Notice, PageHead, Stat, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, addDays, man, manwon, TIERS } from "@/lib/domain";
import { offer } from "@/lib/offers";

export default async function WallDetail({ params, searchParams }: PageProps<"/ad/campaigns/[id]/walls/[wallId]">) {
  const user = await requireUser("ADVERTISER");
  const { id, wallId } = await params;
  const front = (await searchParams).view === "front";
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  const w = await db.query.walls.findFirst({ where: and(eq(walls.id, wallId), eq(walls.status, "LISTED")) });
  if (!c || !w) notFound();
  const taken = (await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))).has(w.id);
  const o = offer(c, w);
  const tab = (on: boolean) => `grid h-11 w-[88px] place-items-center rounded-[10px] text-[17px] font-bold ${on ? "bg-ink text-white" : "text-sub"}`;
  return (
    <form action={`/ad/campaigns/${c.id}/apply/${w.id}`}>
      <PageHead title={w.name} sub="광고가 걸릴 자리를 확인하세요. 광고를 끌어서 옮길 수 있어요." back={`/ad/campaigns/${c.id}/walls`} right={<Stepper steps={AD_STEPS} current={3} />} />
      <div className="flex gap-6 max-lg:flex-col">
        {front && w.adQuad && w.zoneWidthM && w.zoneHeightM ? (
          <FrontView photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} zoneWidthM={w.zoneWidthM} zoneHeightM={w.zoneHeightM} adUrl={c.fileUrl} fracW={o.fracW} fracH={o.fracH} className="h-[640px] min-w-0 flex-1 rounded-3xl max-lg:h-[62vw] max-lg:min-h-[320px] max-lg:flex-none">
          <div className="absolute left-4 top-4 flex gap-1 rounded-[14px] bg-white p-[5px] shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
            <Link href="?" scroll={false} className={tab(!front)}>사진</Link>
            <Link href="?view=front" scroll={false} className={tab(front)}>정면</Link>
          </div>
          </FrontView>
        ) : (
          <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={c.fileUrl} fracW={o.fracW} fracH={o.fracH} outline movable label={`${TIERS[c.sizeTier].label} ${o.size.widthM} × ${o.size.heightM}m`} className="!aspect-auto h-[640px] min-w-0 flex-1 rounded-3xl max-lg:h-[62vw] max-lg:min-h-[320px] max-lg:flex-none">
          <div className="absolute left-4 top-4 flex gap-1 rounded-[14px] bg-white p-[5px] shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
            <Link href="?" scroll={false} className={tab(!front)}>사진</Link>
            <Link href="?view=front" scroll={false} className={tab(front)}>정면</Link>
          </div>
            <span className="pointer-events-none absolute bottom-[26px] left-1/2 flex h-[38px] w-[260px] -translate-x-1/2 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold shadow-[0_2px_10px_rgba(0,0,0,0.12)]"><IconHand size={18} />끌어서 자리 옮기기</span>
          </WallPreview>
        )}
        <Card className="flex h-[640px] w-[432px] shrink-0 flex-col gap-4 max-lg:h-auto max-lg:w-full">
          <h2 className="text-[22px] font-bold">{w.facing}</h2>
          <div className="flex gap-3">
            <Stat tall label={`${c.weeks}주 노출`} value={`${man(o.exposure)} 회`} />
            <Stat tall label="어울림" value={`${o.estHarmony}점`} />
            <Stat tall label="총비용" value={manwon(o.total)} />
          </div>
          <div className="relative h-60 overflow-hidden rounded-2xl">
            <Map className="h-60" points={[{ id: w.id, lat: w.lat, lng: w.lng, label: w.name }]} zoom={16} />
          </div>
          {o.size.shrunk && <p className="text-[14px] text-[#c96a00]">벽 구역과 허가 기준에 맞춰 크기를 줄였고, 값도 {manwon(o.discount)} 내렸어요.</p>}
          <div className="mt-auto flex flex-col gap-4">
            {taken ? <Notice tone="orange">그 기간에는 이미 다른 광고가 잡혀 있어요.</Notice> : <Button block>이 벽으로 신청</Button>}
            <LinkButton href={`/ad/campaigns/${c.id}/walls`} kind="ghost" block>다른 벽 보기</LinkButton>
          </div>
        </Card>
      </div>
    </form>
  );
}
