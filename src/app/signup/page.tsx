import Link from "next/link";
import { signup } from "@/app/actions";
import { Button, Card, Notice } from "@/components/ui";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-[440px]">
      <h1 className="mb-6 text-[28px] font-bold">가입하기</h1>
      <Card>
        {error && <div className="mb-4"><Notice tone="red">{String(error)}</Notice></div>}
        <form action={signup} className="space-y-4">
          <fieldset className="grid grid-cols-2 gap-2">
            {[["ADVERTISER", "광고할래요"], ["OWNER", "벽을 빌려줄래요"]].map(([v, l], i) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="role" value={v} defaultChecked={i === 0} className="peer sr-only" />
                <span className="grid h-12 place-items-center rounded-ctl bg-fill text-[15px] font-semibold text-sub peer-checked:bg-brand-weak peer-checked:text-brand-strong">{l}</span>
              </label>
            ))}
          </fieldset>
          <div><label className="label" htmlFor="name">이름 또는 회사</label><input id="name" name="name" required className="field" /></div>
          <div><label className="label" htmlFor="email">이메일</label><input id="email" name="email" type="email" required className="field" /></div>
          <div><label className="label" htmlFor="password">비밀번호 (8자 이상)</label><input id="password" name="password" type="password" minLength={8} required className="field" /></div>
          <Button block size="lg">가입하기</Button>
        </form>
        <p className="mt-4 text-center text-sm text-sub">이미 계정이 있나요? <Link href="/login" className="font-semibold text-brand">로그인</Link></p>
      </Card>
    </div>
  );
}
