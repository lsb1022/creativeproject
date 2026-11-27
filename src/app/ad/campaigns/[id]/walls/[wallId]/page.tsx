import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Map } from "@/components/Map";
import { Badge, Card, LinkButton, Notice, PageHead, Row, Stat, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, addDays, count, man, manwon, TIERS, wallConditions, ZONING } from "@/lib/domain";
import { offer } from "@/lib/offers";

export default async function WallDetail({ params }: PageProps<"/ad/campaigns/[id]/walls/[wallId]">) {
  const user = await requireUser("ADVERTISER");
  const { id, wallId } = await params;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  const w = await db.query.walls.findFirst({ where: and(eq(walls.id, wallId), eq(walls.status, "LISTED")) });
  if (!c || !w) notFound();
  const taken = (await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))).has(w.id);
  const o = offer(c, w);
  return (
    <div>
      <PageHead title={w.name} sub="광고가 걸릴 자리를 확인하세요." back={`/ad/campaigns/${c.id}/walls`} right={<Stepper steps={AD_STEPS} current={2} />} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={c.fileUrl} fracW={o.fracW} fracH={o.fracH} showZone outline label={`${TIERS[c.sizeTier].label} ${o.size.widthM} × ${o.size.heightM}m`} className="rounded-[24px]" />
        <div className="space-y-4">
          <Card>
            <h2 className="text-xl font-bold">{w.facing}</h2>
            <div className="mt-4 flex gap-2">
              <Stat label={`${c.weeks}주 노출`} value={`${man(o.exposure)} 회`} />
              <Stat label="예상 어울림" value={`${o.estHarmony}점`} />
              <Stat label="총비용" value={manwon(o.total)} />
            </div>
            <div className="mt-4 divide-y divide-line border-t border-line">
              <Row label="건물">{w.floors}층, {ZONING[w.zoning].label}</Row>
              <Row label="벽 크기">{w.wallWidthM} × {w.wallHeightM}m</Row>
              <Row label="하루 보행량">{count(w.dailyFootfall)}명</Row>
            </div>
            {o.size.shrunk && <p className="mt-3 text-sm text-[#c96a00]">벽 구역과 허가 기준에 맞춰 광고 크기를 줄였어요.</p>}
            <div className="mt-4 flex flex-wrap gap-2">{wallConditions(w).map((k) => <Badge key={k.label} tone="green">{k.label}</Badge>)}</div>
          </Card>
          <Map className="h-56" points={[{ id: w.id, lat: w.lat, lng: w.lng, label: w.name }]} zoom={16} />
          {taken ? <Notice tone="orange">그 기간에는 이미 다른 광고가 잡혀 있어요.</Notice> : <LinkButton href={`/ad/campaigns/${c.id}/apply/${w.id}`} size="lg" block>이 벽으로 신청</LinkButton>}
          <LinkButton href={`/ad/campaigns/${c.id}/walls`} kind="ghost" block>다른 벽 보기</LinkButton>
        </div>
      </div>
    </div>
  );
}
