import Image from "next/image";
import type { ReactNode } from "react";
import { IconCamera, IconCheck, IconImage, IconPin, IconSpark, IconWon } from "@/components/icons";
import { enter } from "@/app/actions";
import { Button } from "@/components/ui";

const SIDES: { title: string; img: string; steps: [ReactNode, string][]; cta: string; role: "ADVERTISER" | "OWNER" }[] = [
  { title: "광고하기", img: "/samples/landing-ad-2.jpg", steps: [[<IconImage key="a" size={18} />, "광고 파일 올리기"], [<IconPin key="b" size={18} />, "잘 보이고 잘 어울리는 벽 추천받기"], [<IconCheck key="c" size={18} />, "신청하면 허가와 설치까지"]], cta: "광고주로 시작하기", role: "ADVERTISER" },
  { title: "벽 빌려주기", img: "/samples/landing-wall-2.jpg", steps: [[<IconCamera key="a" size={18} />, "휴대폰으로 벽 찍기"], [<IconSpark key="b" size={18} />, "어울리는 광고만 골라서 승인"], [<IconWon key="c" size={18} />, "건물은 돋보이고 수익도 받기"]], cta: "건물주로 시작하기", role: "OWNER" },
];

export default function Home() {
  return (
    <div className="pt-2">
      <div className="mb-8 text-center">
        <h1 className="text-balance text-[34px] font-bold max-lg:text-[24px] max-lg:leading-snug">광고는 더 잘 보이게. 건물은 더 돋보이게.</h1>
        <p className="mt-2 text-[18px] font-medium text-sub">무엇을 할까요?</p>
      </div>
      <div className="mx-auto flex max-w-[1232px] gap-8 max-lg:flex-col max-lg:gap-5">
        {SIDES.map((s) => (
          <div key={s.title} className="flex flex-1 flex-col gap-[18px] rounded-3xl bg-white p-7 max-sm:p-5">
            <div className="relative h-[300px] overflow-hidden max-sm:h-[200px] rounded-2xl">
              <Image src={s.img} alt="" fill sizes="(max-width: 1024px) 100vw, 544px" className="object-cover object-top" priority />
            </div>
            <h2 className="text-[26px] font-bold">{s.title}</h2>
            <ol className="flex flex-col gap-3">
              {s.steps.map(([icon, t], i) => (
                <li key={t} className="flex items-center gap-3 text-[17px] font-medium max-sm:text-[15px]">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-weak text-brand-strong">{icon}</span>
                  {i + 1}. {t}
                </li>
              ))}
            </ol>
            <form action={enter}>
              <input type="hidden" name="role" value={s.role} />
              <Button size="lg" block>{s.cta}</Button>
            </form>
          </div>
        ))}
      </div>
      <form action={enter} className="mt-6 text-center">
        <input type="hidden" name="role" value="ADMIN" />
        <button className="text-[15px] font-medium text-sub2 underline underline-offset-4 hover:text-ink">운영자 화면 보기</button>
      </form>
    </div>
  );
}
