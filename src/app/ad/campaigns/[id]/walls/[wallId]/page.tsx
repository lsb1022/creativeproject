import { WallLocation } from "@/components/WallLocation";
import { Placement } from "@/components/Placement";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Button, Card, LinkButton, Notice, PageHead, Stat } from "@/components/ui";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { addDays, man, manwon, TIERS } from "@/lib/domain";
import { offer } from "@/lib/offers";
import { previewsFor } from "@/lib/render-ai";
import { renderFor } from "@/lib/renders";

export default async function WallDetail({ params }: PageProps<"/ad/campaigns/[id]/walls/[wallId]">) {
  const user = await requireUser("ADVERTISER");
  const { id, wallId } = await params;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  const w = await db.query.walls.findFirst({ where: and(eq(walls.id, wallId), eq(walls.status, "LISTED")) });
  if (!c || !w || !w.adQuad) notFound();
  const taken = (await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))).has(w.id);
  const o = offer(c, w);
  const shot = renderFor(w.photoUrl, c.fileName) ?? (await previewsFor([{ wall: w, ad: { fileUrl: c.fileUrl, adWidthM: o.size.widthM, adHeightM: o.size.heightM } }], false)).done.get(w.id) ?? null;
  return (
    <form action={`/ad/campaigns/${c.id}/apply/${w.id}`}>
      <PageHead title={w.name} sub="광고가 걸릴 자리를 확인하세요. 광고를 끌어서 옮길 수 있어요." back={`/ad/campaigns/${c.id}/walls`} />
      <div className="flex gap-6 max-lg:flex-col">
        <Placement photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad!} zoneWidthM={w.zoneWidthM} zoneHeightM={w.zoneHeightM} adUrl={c.fileUrl} renderUrl={shot} fracW={o.fracW} fracH={o.fracH} label={`${TIERS[c.sizeTier].label} ${o.size.widthM} × ${o.size.heightM}m`} className="h-[640px] min-w-0 flex-1 rounded-3xl max-lg:h-[62vw] max-lg:min-h-[320px] max-lg:flex-none" />
        <Card className="flex h-[640px] w-[432px] shrink-0 flex-col gap-4 max-lg:h-auto max-lg:w-full">
          <div>
            <p className="text-[14px] font-medium text-sub">{w.floors}층 건물, {w.district}</p>
            <h2 className="mt-0.5 text-[22px] font-bold">{w.facing}</h2>
          </div>
          <div className="flex gap-3">
            <Stat tall label={`${c.weeks}주 노출`} value={`${man(o.exposure)} 회`} />
            <Stat tall label="어울림" value={`${o.estHarmony}점`} />
            <Stat tall label="총비용" value={manwon(o.total)} />
          </div>
          <WallLocation id={w.id} lat={w.lat} lng={w.lng} label={w.name} address={w.address} road={!w.address.endsWith("일대")} className="h-60" />
          {o.overBudget && <p className="rounded-xl bg-danger-weak px-4 py-3 text-[15px] font-bold text-danger">예산보다 {manwon(o.total - c.budget)} 높아요</p>}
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
