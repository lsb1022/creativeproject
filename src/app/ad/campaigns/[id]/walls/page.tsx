import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExposureDialog } from "@/components/ExposureDialog";
import { Badge, Empty, LinkButton, PageHead, Stat, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { campaigns, walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { busyWallIds } from "@/lib/availability";
import { AD_STEPS, count, fmtRange, addDays, isLegal, man, manwon, TIERS, VIEW_RATE, VIEW_RATE_SOURCE } from "@/lib/domain";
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

  // 1단계: 합법 조건을 채운 벽만 남긴다. 2단계: 광고 효과와 건물 적합성을 계산한다. 3단계: 목적에 따라 줄 세운다.
  const busy = await busyWallIds(c.startDate, addDays(c.startDate, c.weeks * 7 - 1));
  const legal = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad && !busy.has(w.id));
  const offers = legal.map((w) => offer(c, w));
  const inBudget = offers.filter((o) => !o.overBudget);
  const top = rank(inBudget.length ? inBudget : offers, purpose).slice(0, 3);
  const best = top[0];

  return (
    <div>
      <PageHead title={`잘 보이고 잘 어울리는 벽 ${top.length}곳`} sub="벽을 눌러 자세히 보고, 마음에 들면 신청하세요." back="/ad" right={<Stepper steps={AD_STEPS} current={1} />} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 rounded-full border border-line bg-white px-4 py-2.5 text-sm text-body">
            <b>{TIERS[c.sizeTier].label} {c.district} 주변</b><span className="h-3 w-px bg-line" />{fmtRange(c.startDate, addDays(c.startDate, c.weeks * 7 - 1))}<span className="h-3 w-px bg-line" />{manwon(c.budget)} 이내
          </div>
          <div className="flex rounded-ctl bg-fill p-1 text-sm">
            {PURPOSES.map((p) => (
              <Link key={p.key} href={`?purpose=${p.key}`} className={`rounded-lg px-3.5 py-2 font-medium ${p.key === purpose ? "bg-white text-ink shadow-sm" : "text-sub"}`}>{p.label}</Link>
            ))}
          </div>
        </div>
        {best && (
          <ExposureDialog footfall={count(best.wall.dailyFootfall)} footfallSource={best.wall.footfallSource} viewRatePct={VIEW_RATE * 100} viewRateSource={VIEW_RATE_SOURCE} days={c.weeks * 7} exposure={count(best.exposure)} />
        )}
      </div>
      {top.length === 0 ? (
        <Empty>조건에 맞는 벽이 아직 없어요.</Empty>
      ) : (
        <>
          {inBudget.length === 0 && <p className="mb-4 text-sm text-sub">예산 안에 드는 벽이 없어서 가까운 금액의 벽을 보여드려요.</p>}
          <div className="grid gap-6 lg:grid-cols-3">
            {top.map((o, i) => (
              <div key={o.wall.id} className={`rounded-[24px] bg-white p-5 ${i === 0 ? "ring-2 ring-brand/40" : ""}`}>
                <div className="relative overflow-hidden rounded-card">
                  <WallPreview photoUrl={o.wall.photoUrl} photoW={o.wall.photoW} photoH={o.wall.photoH} quad={o.wall.adQuad} adUrl={c.fileUrl} fracW={o.fracW} fracH={o.fracH} className="!aspect-[16/10]" />
                  {i === 0 && <div className="absolute left-3 top-3"><Badge tone="blue">가장 잘 맞아요</Badge></div>}
                </div>
                <h2 className="mt-4 text-xl font-bold">{o.wall.name}</h2>
                <p className="mt-1 text-sm text-sub">{o.wall.facing}</p>
                <div className="mt-4 flex gap-2">
                  <Stat label={`${c.weeks}주 노출`} value={`${man(o.exposure)} 회`} />
                  <Stat label="예상 어울림" value={`${o.estHarmony}점`} />
                  <Stat label="총비용" value={manwon(o.total)} />
                </div>
                <LinkButton href={`/ad/campaigns/${c.id}/walls/${o.wall.id}`} kind={i === 0 ? "primary" : "weak"} size="lg" block className="mt-4">이 벽 보기</LinkButton>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="mt-6 flex items-center justify-between rounded-card bg-white px-6 py-4">
        <span className="text-[15px] font-semibold text-brand-strong">지도에서 직접 찾아볼래요</span>
        <LinkButton href="/walls" size="sm">지도 열기</LinkButton>
      </div>
    </div>
  );
}
