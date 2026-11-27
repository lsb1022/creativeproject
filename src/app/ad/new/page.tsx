import { createCampaign } from "@/app/actions";
import { ImageInput } from "@/components/ImageInput";
import { Button, Card, Notice, PageHead, Stepper } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { AD_STEPS, addDays, CATEGORIES, DISTRICTS, manwon, TIERS } from "@/lib/domain";


export default async function NewCampaign({ searchParams }: PageProps<"/ad/new">) {
  await requireUser("ADVERTISER");
  const { error } = await searchParams;
  const minDate = addDays(new Date(), 14).toISOString().slice(0, 10);
  return (
    <form action={createCampaign}>
      <PageHead title="광고 파일을 올려주세요" sub="파일과 조건을 넣으면 맞는 벽을 찾아드려요." right={<Stepper steps={AD_STEPS} current={0} />} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card>
          <ImageInput name="file" hint="JPG, PNG, WEBP 50MB까지" tall />
        </Card>
        <div className="space-y-6">
          <Card className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label" htmlFor="brand">브랜드 이름</label><input id="brand" name="brand" required className="field" placeholder="HAEUM" /></div>
              <div>
                <label className="label" htmlFor="category">업종</label>
                <select id="category" name="category" className="field">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
            </div>
            <fieldset>
              <legend className="label">크기</legend>
              <div className="grid grid-cols-3 gap-3">
                {(Object.keys(TIERS) as (keyof typeof TIERS)[]).map((k) => (
                  <label key={k} className="cursor-pointer">
                    <input type="radio" name="sizeTier" value={k} defaultChecked={k === "M"} className="peer sr-only" />
                    <span className="block rounded-ctl border-2 border-line p-4 peer-checked:border-brand peer-checked:bg-brand-weak">
                      <b className="block text-base">{TIERS[k].label}</b>
                      <span className="text-sm text-sub">{TIERS[k].note}</span>
                      <span className="mt-2 block text-sm font-semibold text-body">4주 {manwon(TIERS[k].price4w)}부터</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <div>
                <label className="label" htmlFor="district">동네</label>
                <select id="district" name="district" className="field">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
              </div>
              <div><label className="label" htmlFor="startDate">시작일</label><input id="startDate" name="startDate" type="date" min={minDate} defaultValue={addDays(new Date(), 21).toISOString().slice(0, 10)} required className="field" /></div>
              <div>
                <label className="label" htmlFor="weeks">기간</label>
                <select id="weeks" name="weeks" className="field" defaultValue="4">{[4, 8, 12].map((w) => <option key={w} value={w}>{w}주</option>)}</select>
              </div>
              <div><label className="label" htmlFor="budget">예산 (만원)</label><input id="budget" name="budget" type="number" min={100} step={10} defaultValue={900} required className="field" /></div>
            </div>
          </Card>
          <Card className="space-y-4">
            <div>
              <h2 className="text-lg font-bold">가게 위치 안내</h2>
              <p className="mt-1 text-sm text-sub">광고가 걸린 건물에 가게가 있다고 오해하지 않게, 광고 안에 꼭 들어가요.</p>
            </div>
            <div><label className="label" htmlFor="locationLine">위치 문구</label><input id="locationLine" name="locationLine" required className="field" placeholder="홍대입구역 3번 출구, 도보 3분" /></div>
            <div><label className="label" htmlFor="qrUrl">QR로 열 주소</label><input id="qrUrl" name="qrUrl" type="url" required className="field" placeholder="https://" /></div>
          </Card>
          <Button size="lg" block>맞는 벽 찾기</Button>
        </div>
      </div>
    </form>
  );
}
