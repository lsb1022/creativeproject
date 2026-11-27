import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { adminReviewWall, reanalyzeWall } from "@/app/actions";
import { QuadEditor } from "@/components/QuadEditor";
import { Badge, Button, Card, Notice, PageHead, Row } from "@/components/ui";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { count, isLegal, LEGAL, wallConditions, ZONING } from "@/lib/domain";

export default async function AdminWall({ params, searchParams }: PageProps<"/admin/walls/[id]">) {
  await requireUser("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;
  const w = await db.query.walls.findFirst({ where: eq(walls.id, id), with: { owner: true } });
  if (!w) notFound();
  const legal = isLegal(w);
  return (
    <form action={adminReviewWall}>
      <input type="hidden" name="wallId" value={w.id} />
      <PageHead title={w.name} sub={`${w.owner.name}, ${w.address}`} back="/admin" />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <h2 className="mb-1 text-lg font-bold">광고 구역</h2>
          <p className="mb-4 text-sm text-sub">창문과 출입구를 피해서, 4층 이상 벽면에 네 모서리를 찍어주세요. 벽이 기울어 보이면 기울기대로 찍어요.</p>
          {w.aiNote && <div className="mb-4"><Notice tone={w.aiSource === "ai" ? "blue" : "grey"}>{w.aiSource === "ai" ? "AI가 찾은 구역이에요. " : ""}{w.aiNote}</Notice></div>}
          <QuadEditor photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} initial={w.adQuad} />
          <Button formAction={reanalyzeWall} formNoValidate kind="ghost" size="sm" className="mt-4">사진 다시 분석하기</Button>
        </Card>
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap gap-2">{wallConditions(w).map((k) => <Badge key={k.label} tone={k.ok ? "green" : "red"}>{k.label}</Badge>)}</div>
            <div className="mt-4 divide-y divide-line border-t border-line">
              <Row label="건물">{w.floors}층, {ZONING[w.zoning].label}</Row>
              <Row label="벽 크기">{w.wallWidthM} × {w.wallHeightM}m</Row>
              <Row label="하루 보행량">{count(w.dailyFootfall)}명</Row>
            </div>
            <p className="mt-2 text-xs text-mute">{w.footfallSource}</p>
          </Card>
          <Card className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="zw">구역 폭 (m)</label><input id="zw" name="zoneWidthM" type="number" step="0.1" min={1} defaultValue={w.zoneWidthM ?? ""} className="field" /></div>
              <div><label className="label" htmlFor="zh">구역 높이 (m)</label><input id="zh" name="zoneHeightM" type="number" step="0.1" min={1} max={w.wallHeightM * LEGAL.maxHeightRatio} defaultValue={w.zoneHeightM ?? ""} className="field" /></div>
            </div>
            <p className="text-xs text-mute">높이는 건물 높이의 절반({(w.wallHeightM * LEGAL.maxHeightRatio).toFixed(1)}m)까지, 면적은 {LEGAL.maxAreaM2}㎡까지예요.</p>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="ff">현장 보행량 (명)</label><input id="ff" name="dailyFootfall" type="number" min={0} className="field" placeholder="세지 않았으면 비워두기" /></div>
              <div><label className="label" htmlFor="fs">출처</label><input id="fs" name="footfallSource" className="field" placeholder="현장 계수, 날짜" /></div>
            </div>
            <Button name="decision" value="list" size="lg" block disabled={!legal}>등록 승인</Button>
            {!legal && <p className="text-sm text-danger">합법 조건을 모두 채우지 못해서 승인할 수 없어요.</p>}
          </Card>
          <Card className="space-y-3">
            <label className="label" htmlFor="note">반려 사유</label>
            <input id="note" name="note" className="field" placeholder="관리단 동의서가 필요해요" />
            <Button name="decision" value="reject" kind="danger" block>반려하기</Button>
          </Card>
        </div>
      </div>
    </form>
  );
}
