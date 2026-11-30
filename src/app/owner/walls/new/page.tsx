import Image from "next/image";
import { uploadWall } from "@/app/actions";
import { Dropzone } from "@/components/Dropzone";
import { Pending } from "@/components/Pending";
import { Card, Notice, PageHead, Stepper } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { OWNER_STEPS } from "@/lib/domain";

const GUIDE = [
  ["벽 전체가 보이게 찍어요", "바닥부터 옥상까지, 벽의 네 모서리가 다 들어오게 해주세요"],
  ["길 건너에서 조금 비스듬히", "사람들이 실제로 벽을 보는 자리에서 찍으면 가장 좋아요"],
  ["크기와 가격이 바로 나와요", "문이나 창문을 기준으로 벽 크기를 재요"],
];

export default async function NewWall({ searchParams }: PageProps<"/owner/walls/new">) {
  await requireUser("OWNER");
  const { error } = await searchParams;
  return (
    <form action={uploadWall}>
      <Pending title="사진을 분석하고 있어요" sub="1분쯤 걸려요." steps={["벽 끝 찾기", "광고 구역 찾기", "구역 다시 맞추기", "가격 계산"]} />
      <PageHead title="벽 사진을 올려주세요." sub="길에서 찍은 사진 한 장이면 돼요. 휴대폰에서 열면 바로 찍어서 올릴 수 있어요." back="/owner" right={<Stepper steps={OWNER_STEPS} current={0} />} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <div className="flex gap-6 max-lg:flex-col">
        <Card className="flex h-[640px] w-[640px] shrink-0 flex-col max-lg:h-auto max-lg:w-full">
          <Dropzone title="벽 사진을 끌어오거나 눌러서 올리기" cta="사진 고르기" className="flex-1 border-[#b0c9f5] bg-bg max-lg:h-[380px] max-lg:flex-none" />
        </Card>
        <Card className="flex h-[640px] min-w-0 flex-1 flex-col max-lg:h-auto">
          <h2 className="text-[20px] font-bold">이렇게 찍으면 끝</h2>
          <div className="relative mt-4 h-[180px] shrink-0 overflow-hidden rounded-2xl">
            <Image src="/walls/red-corner.jpg" alt="" fill sizes="(max-width: 1024px) 100vw, 600px" className="object-cover object-[50%_30%]" />
          </div>
          <ol className="mt-2 flex flex-1 flex-col divide-y divide-line">
            {GUIDE.map(([t, d], i) => (
              <li key={t} className="flex flex-1 items-center gap-3.5 py-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-[15px] font-bold text-white">{i + 1}</span>
                <div>
                  <p className="text-[18px] font-bold">{t}</p>
                  <p className="mt-0.5 text-[15px] text-sub2">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </form>
  );
}
