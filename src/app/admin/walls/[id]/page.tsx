import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { adminReviewWall, reanalyzeWall } from "@/app/actions";
import { AskDialog } from "@/components/AskDialog";
import { Elevation } from "@/components/Elevation";
import { QuadEditor } from "@/components/QuadEditor";
import { Badge, Button, Card, Notice, PageHead } from "@/components/ui";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { count, isLegal, LEGAL, manwon, WALL_STATUS, wallConditions, wallOffer, ZONING } from "@/lib/domain";

export default async function AdminWall({ params, searchParams }: PageProps<"/admin/walls/[id]">) {
  await requireUser("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;
  const w = await db.query.walls.findFirst({ where: eq(walls.id, id), with: { owner: true } });
  if (!w) notFound();
  const legal = isLegal(w);
  const o = wallOffer(w);
  const rows: [string, string][] = [["건물", `${w.floors}층, ${ZONING[w.zoning].label}`], ["벽 크기", `${w.wallWidthM} × ${w.wallHeightM}m`], ["하루 보행량", `${count(w.dailyFootfall)}명`], ["건물주가 받을 돈", `${manwon(o.spaceFee)} / 4주`]];
  return (
    <div>
      <PageHead title={w.status === "REVIEW" ? "광고 구역 확인이 필요해요" : w.name} sub={`${w.name}, ${w.owner.name}, ${w.address}`} right={<Badge tone={WALL_STATUS[w.status].tone}>{WALL_STATUS[w.status].label}</Badge>} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <form action={adminReviewWall} className="flex items-start gap-6 max-lg:flex-col max-lg:items-stretch">
        <input type="hidden" name="wallId" value={w.id} />
        <div className="flex min-w-0 flex-1 gap-4 max-md:flex-col">
          <div className="min-w-0 flex-1">
            <QuadEditor photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} initial={w.adQuad} />
          </div>
          <Card className="grid h-[520px] w-[280px] shrink-0 place-items-center !p-3 max-md:h-[400px] max-md:w-full">
            <Elevation wallWidthM={w.wallWidthM} wallHeightM={w.wallHeightM} floors={w.floors} zoneWidthM={w.zoneWidthM ?? w.wallWidthM * 0.6} zoneHeightM={w.zoneHeightM ?? w.wallHeightM * 0.4} className="h-full max-w-full" />
          </Card>
        </div>
        <Card className="flex w-[432px] shrink-0 flex-col gap-4 max-lg:w-full">
          <div>
            <h2 className="text-[20px] font-bold">구역이 맞게 잡혔나요</h2>
            <p className="mt-0.5 text-[15px] text-sub">사진의 점을 끌어서 창문과 배관을 피해 맞춰주세요</p>
          </div>
          {w.aiNote && <p className={`rounded-[10px] px-3.5 py-2.5 text-[13px] font-medium leading-snug ${w.aiSource === "ai" ? "bg-brand-weak text-brand-strong" : "bg-fill text-sub"}`}>{w.aiSource === "ai" ? "AI가 찾은 구역이에요. " : ""}{w.aiNote}</p>}
          <div className="flex flex-wrap gap-1.5">{wallConditions(w).map((k) => <span key={k.label} className={`inline-flex h-[30px] items-center rounded-lg px-2.5 text-[13px] font-bold ${k.ok ? "bg-[#f0faf6] text-[#029359]" : "bg-danger-weak text-danger"}`}>{k.ok ? "✓ " : ""}{k.label}{k.ok ? "" : " 확인 필요"}</span>)}</div>
          <dl className="flex flex-col gap-3 text-[15px]">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-sub">{k}</dt><dd className="font-bold">{v}</dd></div>)}
          </dl>
          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
            <div><label className="label" htmlFor="zw">구역 폭 (m)</label><input id="zw" name="zoneWidthM" type="number" step="0.1" min={1} defaultValue={w.zoneWidthM ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="zh">구역 높이 (m)</label><input id="zh" name="zoneHeightM" type="number" step="0.1" min={1} max={w.wallHeightM * LEGAL.maxHeightRatio} defaultValue={w.zoneHeightM ?? ""} className="field" /></div>
            <p className="col-span-2 -mt-1 text-[13px] text-mute">높이는 건물 높이의 절반({(w.wallHeightM * LEGAL.maxHeightRatio).toFixed(1)}m)까지, 면적은 {LEGAL.maxAreaM2}㎡까지예요.</p>
            <div><label className="label" htmlFor="ff">현장 보행량 (명)</label><input id="ff" name="dailyFootfall" type="number" min={0} className="field" placeholder="세지 않았으면 비움" /></div>
            <div><label className="label" htmlFor="fs">출처</label><input id="fs" name="footfallSource" className="field" placeholder="현장 계수, 날짜" /></div>
          </div>
          <div className="flex flex-col gap-3">
            <Button name="decision" value="list" block disabled={!legal}>{w.status === "LISTED" ? "고친 내용 저장" : "등록 승인"}</Button>
            {!legal && <p className="text-[14px] text-danger">합법 조건을 모두 채우지 못해서 승인할 수 없어요.</p>}
            <div className="flex gap-3">
              <Button formAction={reanalyzeWall} formNoValidate kind="ghost" className="flex-1">사진 다시 분석</Button>
              <AskDialog label="반려" title="반려하는 이유를 적어주세요" className="h-[52px] flex-1 rounded-xl bg-danger-weak text-[16px] font-medium text-danger hover:bg-[#ffdfe1]">
                <div className="flex flex-col gap-3">
                  <input name="note" className="field" placeholder="관리단 동의서가 필요해요" aria-label="반려 사유" />
                  <Button name="decision" value="reject" kind="danger" block>반려하기</Button>
                </div>
              </AskDialog>
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
}
