import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCampaign } from "@/app/actions";
import { ConditionFields } from "@/components/ConditionFields";
import { IconPencil, IconPin } from "@/components/icons";
import { Button, Card, Notice, PageHead, Stepper } from "@/components/ui";
import { db } from "@/db";
import { campaigns, walls, type SizeTier } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { AD_STEPS, addDays, DISTRICTS, isLegal, TIERS, tierSize } from "@/lib/domain";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function ConditionsPage({ params, searchParams }: PageProps<"/ad/campaigns/[id]">) {
  const user = await requireUser("ADVERTISER");
  const { id } = await params;
  const sp = await searchParams;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  if (!c) notFound();
  const tier = (typeof sp.size === "string" && sp.size in TIERS ? sp.size : c.sizeTier) as SizeTier;
  const size = tierSize(tier, c.fileW, c.fileH);
  const listed = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad);
  const tiers = Object.keys(TIERS) as SizeTier[];
  const next = tiers[(tiers.indexOf(tier) + 1) % tiers.length];
  return (
    <form action={updateCampaign}>
      <input type="hidden" name="campaignId" value={c.id} />
      <input type="hidden" name="sizeTier" value={tier} />
      <PageHead title="잘 보이고 잘 어울릴 벽을 찾을게요." sub="동네, 기간, 예산을 고르고 아래 버튼을 누르세요." back="/ad/new" right={<Stepper steps={AD_STEPS} current={1} />} />
      {sp.error && <div className="mb-6"><Notice tone="red">{String(sp.error)}</Notice></div>}
      <div className="flex gap-6 max-lg:flex-col">
        <Card className="flex w-[520px] shrink-0 flex-col gap-4 max-lg:w-full">
          <div className="grid h-[440px] place-items-center max-lg:h-[300px] rounded-2xl bg-bg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.fileUrl} alt="" className="max-h-[382px] max-w-[380px] rounded max-lg:max-h-[260px] max-lg:max-w-[70%] shadow-[0_6px_20px_rgba(0,0,0,0.18)]" />
          </div>
          <div className="flex items-center justify-between gap-2.5">
            <span className="truncate text-[17px] font-bold">{c.fileName}</span>
            <Link href={`/ad/new?campaign=${c.id}`} className="shrink-0 text-[14px] font-medium text-brand-strong">다른 파일</Link>
          </div>
          <div className="flex h-[72px] items-center gap-2.5 rounded-[14px] bg-bg px-4 max-sm:px-3">
            <span className="text-[20px] font-bold">{TIERS[tier].label}</span>
            <span className="flex-1 text-[17px] font-medium text-sub max-sm:text-[15px]">{size.widthM} × {size.heightM}m</span>
            <Link href={`?size=${next}`} scroll={false} className="flex h-11 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-[14px] font-bold text-body"><IconPencil size={16} />크기 바꾸기</Link>
          </div>
        </Card>
        <Card className="flex min-h-[640px] flex-1 flex-col gap-[18px] max-lg:min-h-0">
          <ConditionFields districts={DISTRICTS} district={c.district} startDate={iso(c.startDate)} minDate={iso(addDays(new Date(), 14))} weeks={c.weeks} budget={Math.round(c.budget / 10_000)} locationLine={c.locationLine} qrUrl={c.qrUrl} />
          <div className="mt-auto flex h-[62px] items-center gap-2.5 rounded-2xl bg-brand-weak px-5 text-brand-strong">
            <IconPin size={20} />
            <span className="flex-1 text-[16px] font-medium">{TIERS[tier].label}이 걸릴 수 있는 벽</span>
            <span className="text-[22px] font-bold">{listed.length}곳</span>
          </div>
          <Button block>이 크기가 잘 보이는 벽 찾기</Button>
        </Card>
      </div>
    </form>
  );
}
