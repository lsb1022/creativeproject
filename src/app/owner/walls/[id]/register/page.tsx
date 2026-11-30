import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { submitWall } from "@/app/actions";
import { Map } from "@/components/Map";
import { Button, Card, Notice, PageHead, Stepper } from "@/components/ui";
import { WallPreview } from "@/components/WallPreview";
import { db } from "@/db";
import { walls } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, DISTRICTS, OWNER_STEPS, TIERS, wallOffer, won, ZONING } from "@/lib/domain";

const chip = "inline-flex h-10 cursor-pointer items-center rounded-[10px] bg-fill px-3.5 text-[15px] font-medium text-body peer-checked:bg-ink peer-checked:text-white";

/** 3단계. 건물 정보와 조건을 채워 검토를 신청한다. */
export default async function RegisterWall({ params, searchParams }: PageProps<"/owner/walls/[id]/register">) {
  const user = await requireUser("OWNER");
  const { id } = await params;
  const { error } = await searchParams;
  const w = await db.query.walls.findFirst({ where: eq(walls.id, id) });
  if (!w || w.ownerId !== user.id) notFound();
  if (w.status !== "DRAFT" && w.status !== "REJECTED") redirect(`/owner/walls/${w.id}`);
  const o = wallOffer(w);
  const fresh = w.status === "DRAFT";
  const cats = w.categories.split(",");
  return (
    <form action={submitWall}>
      <input type="hidden" name="wallId" value={w.id} />
      <PageHead title="이대로 등록할게요." sub="건물 정보와 조건을 확인한 뒤 등록하세요." back={`/owner/walls/${w.id}?ok=1`} right={<Stepper steps={OWNER_STEPS} current={2} />} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <div className="flex items-start gap-6 max-lg:flex-col max-lg:items-stretch">
        <Card className="flex w-[560px] shrink-0 flex-col max-lg:w-full">
          <WallPreview photoUrl={w.photoUrl} photoW={w.photoW} photoH={w.photoH} quad={w.adQuad} showZone className="!aspect-auto h-[360px] rounded-2xl max-lg:h-[56vw]" />
          <dl className="mt-5 flex flex-col gap-4 text-[16px]">
            <div className="flex justify-between"><dt className="text-sub">벽 크기</dt><dd className="font-bold">{w.wallWidthM} × {w.wallHeightM}m</dd></div>
            <div className="flex justify-between"><dt className="text-sub">걸 수 있는 크기</dt><dd className="font-bold">{TIERS[o.tier].label}까지</dd></div>
            <div className="flex justify-between"><dt className="text-sub">가격</dt><dd className="font-bold">{won(o.total)} / 4주</dd></div>
            <div className="flex justify-between"><dt className="text-sub">받을 돈</dt><dd className="font-bold text-brand-strong">{won(o.spaceFee)}</dd></div>
          </dl>
          <h2 className="mt-6 text-[18px] font-bold">건물 위치</h2>
          <Map className="mt-3 h-[220px]" pick center={[w.lat, w.lng]} picked={fresh ? undefined : [w.lat, w.lng]} />
        </Card>
        <Card className="flex min-w-0 flex-1 flex-col gap-6">
          <section>
            <h2 className="text-[20px] font-bold">건물 정보</h2>
            <div className="mt-3 flex flex-col gap-3">
              <div><label className="label" htmlFor="name">건물 이름</label><input id="name" name="name" required defaultValue={fresh ? "" : w.name} className="field" placeholder="상수동 붉은 벽돌 건물" /></div>
              <div><label className="label" htmlFor="address">주소</label><input id="address" name="address" required defaultValue={w.address} className="field" placeholder="서울 마포구 와우산로 00" /></div>
              <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
                <div><label className="label" htmlFor="district">동네</label><select id="district" name="district" defaultValue={w.district} className="field">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
                <div><label className="label" htmlFor="zoning">용도지역</label><select id="zoning" name="zoning" defaultValue={w.zoning} className="field">{Object.entries(ZONING).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
                <div><label className="label" htmlFor="floors">층수</label><input id="floors" name="floors" type="number" min={1} max={60} required defaultValue={w.floors} className="field" /></div>
              </div>
            </div>
          </section>
          <section>
            <h2 className="flex items-baseline gap-2 text-[20px] font-bold">건물 조건<span className="text-[14px] font-normal text-sub2">상업지역의 4층 이상 건물만 허가를 받을 수 있어요</span></h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {[["condNoRoofSign", "옥상간판 없음", w.condNoRoofSign], ["condNoViolation", "위반건축물 아님", w.condNoViolation], ["condConsent", "소유자 또는 관리단 동의", w.condConsent]].map(([k, l, on]) => (
                <label key={String(k)}>
                  <input type="checkbox" name={String(k)} defaultChecked={Boolean(on)} className="peer sr-only" />
                  <span className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] bg-fill px-3.5 text-[15px] font-medium text-body peer-checked:bg-[#f0faf6] peer-checked:font-bold peer-checked:text-[#029359]"><span className="text-[13px]">✓</span>{l}</span>
                </label>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-[20px] font-bold">받고 싶은 광고</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <label key={c}><input type="checkbox" name="categories" value={c} defaultChecked={fresh ? c === CATEGORIES[0] : cats.includes(c)} className="peer sr-only" /><span className={chip}>{c}</span></label>
              ))}
            </div>
          </section>
          <div className="mt-auto flex flex-col gap-3">
            <label className="flex items-center gap-3 text-[16px] font-bold"><input type="checkbox" name="agree" required className="size-6 accent-brand" />이용 약관과 정산 기준에 동의해요</label>
            <Button size="lg" block>등록하기</Button>
          </div>
        </Card>
      </div>
    </form>
  );
}
