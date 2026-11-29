import { Pending } from "@/components/Pending";
import { registerWall } from "@/app/actions";
import { ImageInput } from "@/components/ImageInput";
import { Map } from "@/components/Map";
import { Button, Card, Notice, PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, DISTRICTS, ZONING } from "@/lib/domain";

export default async function NewWall({ searchParams }: PageProps<"/owner/walls/new">) {
  await requireUser("OWNER");
  const { error } = await searchParams;
  return (
    <form action={registerWall}>
      <Pending title="벽을 분석하고 있어요" sub="사진에서 광고 구역을 찾는 중이에요. 30초쯤 걸려요." />
      <PageHead title="벽을 등록해주세요" sub="길에서 벽 전체가 보이게 찍은 사진 한 장이면 돼요." back="/owner" />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card><ImageInput name="photo" hint="벽 정면에서, 바닥부터 옥상까지" tall /></Card>
          <Card>
            <h2 className="mb-3 text-lg font-bold">건물 위치</h2>
            <Map className="h-72" pick />
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="space-y-4">
            <div><label className="label" htmlFor="name">건물 이름</label><input id="name" name="name" required className="field" placeholder="홍대입구역 앞 7층 건물" /></div>
            <div><label className="label" htmlFor="address">주소</label><input id="address" name="address" required className="field" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label" htmlFor="district">동네</label><select id="district" name="district" className="field">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
              <div><label className="label" htmlFor="zoning">용도지역</label><select id="zoning" name="zoning" className="field">{Object.entries(ZONING).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div><label className="label" htmlFor="floors">층수</label><input id="floors" name="floors" type="number" min={1} max={60} required className="field" /></div>
              <div><label className="label" htmlFor="wallWidthM">벽 폭 (m)</label><input id="wallWidthM" name="wallWidthM" type="number" step="0.1" min={1} required className="field" /></div>
              <div><label className="label" htmlFor="wallHeightM">벽 높이 (m)</label><input id="wallHeightM" name="wallHeightM" type="number" step="0.1" min={1} required className="field" /></div>
            </div>
            <div><label className="label" htmlFor="facing">어디서 보이나요</label><input id="facing" name="facing" className="field" placeholder="큰길 건너편에서 잘 보여요" /></div>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">건물 조건</h2>
            <p className="mt-1 text-sm text-sub">벽면 광고는 상업지역의 4층 이상 건물에서 허가를 받아야 해요. 용도지역은 토지이음에서 볼 수 있어요.</p>
            <div className="mt-4 space-y-3 text-[15px]">
              {[["condNoRoofSign", "옥상간판이 없어요"], ["condNoViolation", "위반건축물이 아니에요"], ["condConsent", "소유자 전원 또는 관리단이 동의했어요"]].map(([k, l]) => (
                <label key={k} className="flex items-center gap-3"><input type="checkbox" name={k} className="size-5 accent-brand" />{l}</label>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 text-lg font-bold">받고 싶은 광고</h2>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <label key={c} className="cursor-pointer">
                  <input type="checkbox" name="categories" value={c} className="peer sr-only" />
                  <span className="inline-block rounded-full bg-fill px-4 py-2.5 text-sm font-medium text-sub peer-checked:bg-brand-weak peer-checked:text-brand-strong">{c}</span>
                </label>
              ))}
            </div>
          </Card>
          <Button size="lg" block>등록 신청</Button>
        </div>
      </div>
    </form>
  );
}
