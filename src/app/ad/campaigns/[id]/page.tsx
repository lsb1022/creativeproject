import { SizeDialog } from "@/components/SizeDialog";
import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCampaign } from "@/app/actions";
import { ConditionFields } from "@/components/ConditionFields";
import { IconPin } from "@/components/icons";
import { Button, Card, Notice, PageHead, Stepper } from "@/components/ui";
import { db } from "@/db";
import { campaigns, walls, type SizeTier } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { AD_STEPS, addDays, DISTRICT_CENTER, isLegal, LEGAL, tierForArea, TIERS, tierSize } from "@/lib/domain";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function ConditionsPage({ params, searchParams }: PageProps<"/ad/campaigns/[id]">) {
  const user = await requireUser("ADVERTISER");
  const { id } = await params;
  const sp = await searchParams;
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, id), eq(campaigns.advertiserId, user.id)) });
  if (!c) notFound();
  let tier = (typeof sp.size === "string" && sp.size in TIERS ? sp.size : c.sizeTier) as SizeTier;
  // 크기를 직접 넣었으면 그 가로로, 아니면 상품 크기로 계산한다
  const customW = typeof sp.w === "string" ? Number(sp.w) : sp.size ? 0 : c.customAreaM2 ? Math.sqrt(c.customAreaM2 * (c.fileW / c.fileH)) : 0;
  const customArea = customW > 0 ? Math.min(LEGAL.maxAreaM2, customW * customW * (c.fileH / c.fileW)) : null;
  if (customArea) tier = tierForArea(customArea);
  const size = tierSize(tier, c.fileW, c.fileH, customArea);
  const listed = (await db.query.walls.findMany({ where: eq(walls.status, "LISTED") })).filter((w) => isLegal(w) && w.adQuad);
  const tiers = Object.keys(TIERS) as SizeTier[];
  return (
    <form action={updateCampaign}>
      <input type="hidden" name="campaignId" value={c.id} />
      <input type="hidden" name="sizeTier" value={tier} />
      <input type="hidden" name="customWidthM" value={customArea ? size.widthM : ""} />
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
            <SizeDialog tiers={tiers.map((k) => ({ key: k, label: TIERS[k].label, ...tierSize(k, c.fileW, c.fileH) }))} current={tier} customWidthM={customArea ? size.widthM : null} fileUrl={c.fileUrl} aspect={c.fileW / c.fileH} maxAreaM2={LEGAL.maxAreaM2} />
          </div>
        </Card>
        <Card className="relative flex min-h-[640px] min-w-0 flex-1 flex-col gap-[18px] max-lg:min-h-[560px]">
          <ConditionFields centers={DISTRICT_CENTER} points={listed.map((w) => ({ id: w.id, lat: w.lat, lng: w.lng, label: w.name }))} area={c.areaLat && c.areaLng && c.areaRadiusM ? { lat: c.areaLat, lng: c.areaLng, radiusM: c.areaRadiusM } : null} district={c.district} startDate={iso(c.startDate)} minDate={iso(addDays(new Date(), 21))} weeks={c.weeks} budget={Math.round(c.budget / 10_000)} locationLine={c.locationLine} qrUrl={c.qrUrl} />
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
