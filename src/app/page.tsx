import Image from "next/image";
import { LinkButton } from "@/components/ui";

const SIDES = [
  { title: "광고하기", img: "/samples/mural-brick.jpg", steps: ["광고 파일 올리기", "잘 보이고 잘 어울리는 벽 추천받기", "신청하면 허가와 설치까지"], cta: "광고 시작하기", href: "/ad/new" },
  { title: "벽 빌려주기", img: "/samples/mural-cutout.jpg", steps: ["벽 사진 올리기", "어울리는 광고만 골라서 승인", "건물은 돋보이고 수익도 받기"], cta: "벽 등록하기", href: "/owner/walls/new" },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-[1080px]">
      <div className="mb-10 text-center">
        <h1 className="text-[34px] font-bold">광고는 더 잘 보이게. 건물은 더 돋보이게.</h1>
        <p className="mt-2 text-lg text-sub">무엇을 할까요?</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {SIDES.map((s) => (
          <div key={s.title} className="rounded-[28px] bg-white p-6">
            <div className="relative aspect-[16/9] overflow-hidden rounded-card">
              <Image src={s.img} alt="" fill sizes="520px" className="object-cover" priority />
            </div>
            <h2 className="mt-5 text-2xl font-bold">{s.title}</h2>
            <ol className="mt-4 space-y-3">
              {s.steps.map((t, i) => (
                <li key={t} className="flex items-center gap-3 text-[15px] text-body">
                  <span className="grid size-8 place-items-center rounded-full bg-brand-weak text-sm font-bold text-brand">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
            <LinkButton href={s.href} size="lg" block className="mt-6">{s.cta}</LinkButton>
          </div>
        ))}
      </div>
    </div>
  );
}
