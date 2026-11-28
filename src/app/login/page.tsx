import Link from "next/link";
import { login } from "@/app/actions";
import { Button, Card, Notice } from "@/components/ui";

const DEMO = [
  { label: "광고주로 둘러보기", email: "advertiser@wallit.kr" },
  { label: "건물주로 둘러보기", email: "owner@wallit.kr" },
  { label: "운영자로 둘러보기", email: "admin@wallit.kr" },
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-[440px]">
      <h1 className="mb-6 text-[28px] font-bold">로그인</h1>
      <Card>
        {error && <div className="mb-4"><Notice tone="red">{String(error)}</Notice></div>}
        <form action={login} className="space-y-4">
          <div><label className="label" htmlFor="email">이메일</label><input id="email" name="email" type="email" required className="field" autoComplete="email" /></div>
          <div><label className="label" htmlFor="password">비밀번호</label><input id="password" name="password" type="password" required className="field" autoComplete="current-password" /></div>
          <Button block size="lg">로그인</Button>
        </form>
        <p className="mt-4 text-center text-sm text-sub">처음이신가요? <Link href="/signup" className="font-semibold text-brand">가입하기</Link></p>
      </Card>
      {(process.env.NODE_ENV !== "production" || process.env.DEMO_ACCOUNTS === "1") && (
        <Card className="mt-4">
          <p className="mb-3 text-sm text-sub">시연용 계정 (비밀번호 wallit1234)</p>
          <div className="space-y-2">
            {DEMO.map((d) => (
              <form key={d.email} action={login}>
                <input type="hidden" name="email" value={d.email} />
                <input type="hidden" name="password" value="wallit1234" />
                <Button kind="ghost" block>{d.label}</Button>
              </form>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
