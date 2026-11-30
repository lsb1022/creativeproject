import { after } from "next/server";
import { AutoRefresh } from "@/components/AutoRefresh";
import { previewsFor } from "@/lib/render-ai";
import { renderFor } from "@/lib/renders";
import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExposureDialog } from "@/components/ExposureDialog";
import { IconArrowRight, IconPin } from "@/components/icons";
import { Badge, LinkButton, PageHead, Stat, Stepper, Empty } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, addDays, count, distanceM, isLegal, man, manwon, VIEW_RATE, VIEW_RATE_SOURCE } from "@/lib/domain";
import { offer, rank, type Purpose } from "@/lib/offers";

const PURPOSES: { key: Purpose; label: string }[] = [
  { key: "exposure", label: "노출 우선" },
  { key: "harmony", label: "디자인 조화 우선" },
  { key: "budget", label: "예산 우선" },
];

export default async function RecommendPage({ params, searchParams }: PageProps<"/ad/campaigns/[id]/walls">) {
  const user = await requireUser("ADVERTISER");
  const { id } = await params;
  const sp = await searchParams;
  const purpose = (PURPOSES.find((p) => p.key === sp.purpose)?.key ?? "exposure") as Purpose;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  if (!c) notFound();

  // 1단계: 합법 조건을 채우고 그 기간이 비어 있는 벽만 남긴다. 2단계: 광고 효과와 건물 적합성을 계산한다. 3단계: 목적에 따라 줄 세운다.
  const busy = await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1));
  const legal = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad && !busy.has(w.id));
  // 지도에 범위를 그렸으면 그 안의 벽만 본다. 하나도 없으면 가까운 순서로 전부 보여준다
  const center: [number, number] | null = c.areaLat && c.areaLng ? [c.areaLat, c.areaLng] : null;
  const inArea = center && c.areaRadiusM ? legal.filter((w) => distanceM(center, [w.lat, w.lng]) <= c.areaRadiusM!) : legal;
  const outside = Boolean(center) && inArea.length === 0;
  const offers = (outside ? legal : inArea).map((w) => offer(c, w));
  const inBudget = offers.filter((o) => !o.overBudget);
  const top = rank(inBudget.length ? inBudget : offers, purpose).slice(0, 3);
  const best = top[0];
  // 샘플로 미리 만들어 둔 사진이 없으면, 이 광고가 걸린 모습을 뒤에서 그린다
  const need = top.filter((o) => !renderFor(o.wall.photoUrl, c.fileName));
  const pv = await previewsFor(need.map((o) => ({ wall: o.wall, ad: { fileUrl: c.fileUrl, adWidthM: o.size.widthM, adHeightM: o.size.heightM } })));
  after(() => pv.start());

  return (
    <div>
      <div className="fixed inset-0 -z-10 bg-fill" />
      {pv.pending.size > 0 && <AutoRefresh />}
      <PageHead title={`잘 보이고 잘 어울리는 벽 ${top.length}곳`} sub="벽을 눌러 자세히 보고, 마음에 들면 신청하세요." back={`/ad/campaigns/${c.id}`} right={<Stepper steps={AD_STEPS} current={2} />} />
      <div className="flex flex-col gap-4">
        <div className="flex h-[42px] items-center gap-2.5 max-lg:h-auto max-lg:flex-wrap">
          <div className="flex h-[41px] gap-0.5 rounded-xl bg-line p-1 text-[14px]">
            {PURPOSES.map((p) => (
              <Link key={p.key} href={`?purpose=${p.key}`} scroll={false} className={`flex items-center rounded-[9px] px-3.5 ${p.key === purpose ? "bg-white font-bold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.1)]" : "font-medium text-sub2"}`}>{p.label}</Link>
            ))}
          </div>
          <div className="flex-1 max-lg:hidden" />
          {best && <ExposureDialog footfall={count(best.wall.dailyFootfall)} footfallSource={best.wall.footfallSource} viewRatePct={VIEW_RATE * 100} viewRateSource={VIEW_RATE_SOURCE} days={c.weeks * 7} exposure={count(best.exposure)} />}
        </div>
        {outside && <div className="rounded-xl bg-warn-weak px-4 py-3 text-[15px] font-medium text-[#c96a00]">그린 범위 안에는 아직 등록된 벽이 없어서, 다른 동네의 벽을 보여드려요.</div>}
        {top.length === 0 ? (
          <Empty title="조건에 맞는 벽이 아직 없어요" className="h-[506px] max-lg:h-[280px]" action={<LinkButton href={`/ad/campaigns/${c.id}`} kind="weak">조건 바꾸기</LinkButton>}>기간이나 예산, 동네 범위를 넓히면 더 많은 벽을 볼 수 있어요.</Empty>
        ) : (
          <div className="grid grid-cols-3 items-start gap-6 max-lg:grid-cols-2 max-lg:gap-4 max-md:grid-cols-1">
            {top.map((o, i) => (
              <div key={o.wall.id} className={`flex flex-col gap-3.5 rounded-3xl bg-white p-5 ${i === 0 ? "outline outline-[1.5px] outline-[#b0c9f5]" : ""}`}>
                <div className="relative overflow-hidden rounded-2xl">
                  <WallPreview photoUrl={o.wall.photoUrl} photoW={o.wall.photoW} photoH={o.wall.photoH} quad={o.wall.adQuad} adUrl={pv.pending.has(o.wall.id) ? undefined : c.fileUrl} fracW={o.fracW} fracH={o.fracH} showZone={pv.pending.has(o.wall.id)} renderUrl={renderFor(o.wall.photoUrl, c.fileName) ?? pv.done.get(o.wall.id)} className="!aspect-auto h-60" />
                  {pv.pending.has(o.wall.id) && <div className="absolute inset-x-0 bottom-3 flex justify-center"><span className="flex h-9 items-center gap-2 rounded-full bg-ink/85 px-3.5 text-[13px] font-bold text-white"><span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />걸린 모습을 그리는 중</span></div>}
                  {i === 0 && <div className="absolute left-3 top-3"><Badge tone="solid">가장 잘 맞아요</Badge></div>}
                </div>
                <div>
                  <h2 className="truncate text-[20px] font-bold">{o.wall.name}</h2>
                  <p className="mt-1 truncate text-[15px] text-sub">{o.wall.facing}</p>
                </div>
                <div className="flex gap-3">
                  <Stat label={`${c.weeks}주 노출`} value={`${man(o.exposure)} 회`} />
                  <Stat label="어울림" value={`${o.estHarmony}점`} />
                  <Stat label="총비용" value={manwon(o.total)} />
                </div>
                <LinkButton href={`/ad/campaigns/${c.id}/walls/${o.wall.id}`} kind={i === 0 ? "primary" : "weak"} size="xl" block>이 벽 보기<IconArrowRight size={22} strokeWidth={2.4} /></LinkButton>
              </div>
            ))}
          </div>
        )}
        {inBudget.length === 0 && top.length > 0 && <p className="text-[14px] text-sub2">예산 안에 드는 벽이 없어서 가까운 금액의 벽을 보여드려요.</p>}
        <div className="flex h-[68px] items-center gap-3 rounded-2xl bg-white px-6 max-sm:px-4">
          <span className="grid size-10 place-items-center rounded-full bg-fill text-brand-strong max-sm:hidden"><IconPin size={20} /></span>
          <span className="flex-1 text-[17px] font-bold text-brand-strong max-sm:text-[15px]">지도에서 직접 찾아볼래요</span>
          <LinkButton href={`/ad/campaigns/${c.id}/map`} size="sm" className="!gap-1.5">지도 열기<IconArrowRight size={16} strokeWidth={2.4} /></LinkButton>
        </div>
      </div>
    </div>
  );
}
