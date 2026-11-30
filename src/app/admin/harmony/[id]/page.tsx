import { after } from "next/server";
import { fillRender } from "@/lib/render-ai";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { submitHarmony } from "@/app/actions";
import { ImageInput } from "@/components/ImageInput";
import { Pending } from "@/components/Pending";
import { ScoreCard } from "@/components/ScoreCard";
import { Card, Notice, PageHead } from "@/components/ui";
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
  if (!b.renderUrl) after(() => fillRender(b.id));
  const ai = b.aiReview;
  return (
    <form action={submitHarmony}>
      <Pending title="심사 결과를 보내고 있어요" />
      <input type="hidden" name="bookingId" value={b.id} />
      <PageHead title="어울림을 심사해주세요" sub={`${b.campaign.brand}, ${w.name}. 점수가 낮으면 건물에 맞게 고친 시안을 함께 보내요.`} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      {b.ownerNote && <div className="mb-6"><Notice tone="orange">건물주 요청: {b.ownerNote}</Notice></div>}
      <div className="flex items-start gap-6 max-lg:flex-col max-lg:items-stretch">
        <div className="flex min-w-0 flex-1 gap-4 max-md:flex-col">
          <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} adUrl={b.fileUrl} fracW={Math.min(1, b.adWidthM / (w.zoneWidthM ?? b.adWidthM))} fracH={Math.min(1, b.adHeightM / (w.zoneHeightM ?? b.adHeightM))} posU={b.posU} posV={b.posV} className="!aspect-auto h-[560px] min-w-0 flex-1 rounded-3xl max-lg:h-[62vw] max-lg:min-h-[300px] max-md:flex-none">
            <span className="absolute left-4 top-4 rounded-lg bg-ink/85 px-2.5 py-1.5 text-[13px] font-bold text-white">광고주가 올린 시안</span>
          </WallPreview>
          <Card className="flex h-[560px] w-[320px] shrink-0 flex-col gap-3 !p-4 max-md:h-auto max-md:w-full">
            <p className="text-[15px] font-bold">고친 시안 보내기</p>
            <ImageInput name="revised" hint="고친 파일 (선택)" className="min-h-0 flex-1 max-md:min-h-56" />
            <label className="flex items-start gap-2.5 text-[14px] leading-snug text-body"><input type="checkbox" name="autoRevise" defaultChecked className="mt-0.5 size-5 shrink-0 accent-brand" />파일을 올리지 않으면 벽 색에 맞춘 시안을 자동으로 만들어 보내기</label>
          </Card>
        </div>
        <Card className="flex w-[432px] shrink-0 flex-col gap-3 max-lg:w-full">
          <div>
            <h2 className="text-[20px] font-bold">어울림 채점</h2>
            <p className="mt-0.5 text-[15px] text-sub">다섯 항목 합계 {HARMONY_PASS}점부터 통과예요</p>
          </div>
          {ai && <p className="rounded-[10px] bg-brand-weak px-3.5 py-2.5 text-[13px] font-medium leading-snug text-brand-strong">{ai.source === "ai" ? `AI 초안 ${ai.total}점. ${ai.note}` : `자동 초안 ${ai.total}점. ${ai.note}`}</p>}
          <ScoreCard items={HARMONY_ITEMS} initial={Object.fromEntries(HARMONY_ITEMS.map((i) => [i.key, ai?.[i.key]]))} initialRequired={ai?.required ?? false} initialNote={ai?.source === "ai" ? ai.note : ""} pass={HARMONY_PASS} />
        </Card>
      </div>
    </form>
  );
}
