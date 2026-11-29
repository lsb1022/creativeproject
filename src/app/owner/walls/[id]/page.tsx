import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Badge, Card, LinkButton, Notice, PageHead, Row } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { manwon, quote, TIERS, WALL_STATUS, wallConditions, ZONING } from "@/lib/domain";

/** 벽을 올린 뒤 보는 분석 결과 */
export default async function WallAnalysisPage({ params }: PageProps<"/owner/walls/[id]">) {
  const user = await requireUser("OWNER");
  const { id } = await params;
  const w = await db.query.walls.findFirst({ where: eq(walls.id, id) });
  if (!w || w.ownerId !== user.id) notFound();
  const area = (w.zoneWidthM ?? 0) * (w.zoneHeightM ?? 0);
  const tier = area >= 150 ? "L" : area >= 60 ? "M" : "S";
  const q = quote(tier, 4, w.dailyFootfall);
  return (
    <div>
      <PageHead title="벽을 분석했어요." sub="점선이 광고를 걸 수 있는 구역이에요. 운영자가 확인한 뒤 공개돼요." back="/owner" right={<Badge tone={WALL_STATUS[w.status].tone}>{WALL_STATUS[w.status].label}</Badge>} />
      <div className="flex gap-6 max-lg:flex-col">
        <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} showZone className="min-w-0 flex-1 self-start rounded-3xl max-lg:w-full max-lg:flex-none" />
        <div className="flex w-[432px] shrink-0 flex-col gap-4 max-lg:w-full">
          <Card>
            <h2 className="text-[22px] font-bold">{w.name}</h2>
            {w.aiNote && <div className="mt-3"><Notice tone={w.aiSource === "ai" ? "blue" : "grey"}>{w.aiNote}</Notice></div>}
            <div className="mt-3 divide-y divide-line">
              <Row label="건물">{w.floors}층, {ZONING[w.zoning].label}</Row>
              <Row label="벽 크기">{w.wallWidthM} × {w.wallHeightM}m</Row>
              <Row label="광고 구역">{w.zoneWidthM} × {w.zoneHeightM}m</Row>
              <Row label="걸 수 있는 크기">{TIERS[tier].label}까지</Row>
            </div>
          </Card>
          <Card>
            <p className="text-[15px] text-sub">추천 가격 ({TIERS[tier].label}, 4주)</p>
            <p className="mt-1 text-[34px] font-bold">{manwon(q.total)}</p>
            <div className="mt-2 divide-y divide-line">
              <Row label="받을 돈"><b className="text-brand-strong">{manwon(q.spaceFee)}</b></Row>
            </div>
            <p className="mt-2 text-[13px] text-mute">크기별 기준 가격에 이 지역 보행량을 반영한 값이에요.</p>
          </Card>
          <div className="flex flex-wrap gap-2">{wallConditions(w).map((k) => <Badge key={k.label} tone={k.ok ? "green" : "red"}>{k.label}{k.ok ? "" : " 확인 필요"}</Badge>)}</div>
          <LinkButton href="/owner" block>홈으로</LinkButton>
        </div>
      </div>
    </div>
  );
}
