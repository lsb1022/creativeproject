import { Pending } from "@/components/Pending";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { submitHarmony } from "@/app/actions";
import { ImageInput } from "@/components/ImageInput";
import { Button, Card, Notice, PageHead } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { HARMONY_ITEMS, HARMONY_PASS } from "@/lib/domain";

export default async function HarmonyReviewPage({ params, searchParams }: PageProps<"/admin/harmony/[id]">) {
  await requireUser("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, id), with: { campaign: true, wall: true } });
  if (!b) notFound();
  const w = b.wall;
  const ai = b.aiReview;
  return (
    <form action={submitHarmony}>
      <Pending title="심사 결과를 보내고 있어요" />
      <input type="hidden" name="bookingId" value={b.id} />
      <PageHead title="어울림을 심사해주세요" sub={`${b.campaign.brand}, ${w.name}`} back="/admin/harmony" />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      {b.ownerNote && <div className="mb-6"><Notice tone="orange">건물주 요청: {b.ownerNote}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-4">
          <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} className="rounded-[24px]" />
          <Card>
            <h2 className="text-lg font-bold">점수가 낮으면 고친 시안 보내기</h2>
            <p className="mb-4 mt-1 text-sm text-sub">건물 색과 선에 맞게 고친 파일을 올리면 광고주에게 “이건 어때요?”로 제안해요.</p>
            <ImageInput name="revised" hint="고친 시안 (선택)" />
            <label className="mt-4 flex items-center gap-3 text-[15px] text-body"><input type="checkbox" name="autoRevise" defaultChecked className="size-5 accent-brand" />파일을 올리지 않으면 벽 색에 맞춘 시안을 자동으로 만들어 보내기</label>
          </Card>
        </div>
        <Card className="h-fit space-y-5">
          <div>
            <h2 className="text-xl font-bold">어울림 채점</h2>
            <p className="mt-1 text-sm text-sub">다섯 항목 합계 {HARMONY_PASS}점부터 통과예요.</p>
          </div>
          {ai && <Notice tone={ai.source === "ai" ? "blue" : "grey"}>{ai.source === "ai" ? `AI가 먼저 채점했어요: ${ai.total}점. ${ai.note}` : `자동 채점 초안 ${ai.total}점. ${ai.note}`} 확인하고 고쳐주세요.</Notice>}
          {HARMONY_ITEMS.map((i) => (
            <fieldset key={i.key}>
              <legend className="text-[15px] font-semibold">{i.label}</legend>
              <p className="mb-2 text-xs text-mute">{i.hint}</p>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="cursor-pointer">
                    <input type="radio" name={i.key} value={n} required defaultChecked={ai?.[i.key] === n} className="peer sr-only" />
                    <span className="grid h-10 place-items-center rounded-lg bg-fill text-sm font-semibold text-sub peer-checked:bg-brand peer-checked:text-white">{n}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <label className="flex items-start gap-3 rounded-ctl bg-bg p-4 text-sm text-body">
            <input type="checkbox" name="required" defaultChecked={ai?.required} className="mt-0.5 size-5 accent-brand" />
            <span>필수 조건을 모두 채웠어요: 위치 문구, QR과 WALLIT 표식, 공통 틀, 간판 자리와 분리, 간판처럼 보이지 않음</span>
          </label>
          <div><label className="label" htmlFor="note">광고주에게 남길 말</label><input id="note" name="note" defaultValue={ai?.source === "ai" ? ai.note : ""} className="field" placeholder="색을 벽돌 톤에 맞추면 좋아요" /></div>
          <Button size="lg" block>채점 끝내기</Button>
          <p className="text-center text-xs text-mute">{HARMONY_PASS}점이 안 되거나 필수 조건이 빠지면 수정 요청으로 가요.</p>
        </Card>
      </div>
    </form>
  );
}
