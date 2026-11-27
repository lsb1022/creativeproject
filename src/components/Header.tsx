import { and, count, eq } from "drizzle-orm";
import Link from "next/link";
import { logout } from "@/app/actions";
import { db } from "@/db";
import { notifications, type Role } from "@/db/schema";
import { currentUser, HOME } from "@/lib/auth";

const NAV: Record<Role, { href: string; label: string }[]> = {
  ADVERTISER: [
    { href: "/ad", label: "홈" },
    { href: "/ad/new", label: "광고 올리기" },
    { href: "/walls", label: "벽 탐색" },
  ],
  OWNER: [
    { href: "/owner", label: "홈" },
    { href: "/owner/walls/new", label: "벽 등록" },
    { href: "/owner/revenue", label: "수익" },
  ],
  ADMIN: [
    { href: "/admin", label: "벽 검토" },
    { href: "/admin/harmony", label: "어울림 심사" },
    { href: "/admin/install", label: "설치 진행" },
  ],
};

export async function Header() {
  const user = await currentUser();
  const unread = user
    ? (await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, user.id), eq(notifications.read, false))))[0].n
    : 0;
  return (
    <header className="sticky top-0 z-40 h-20 bg-white">
      <div className="mx-auto flex h-full max-w-[1312px] items-center justify-between px-6">
        <Link href={user ? HOME[user.role] : "/"} className="text-[26px] font-bold tracking-tight text-brand">WALLIT</Link>
        {user && (
          <nav className="flex gap-10 text-[15px]">
            {NAV[user.role].map((n) => (
              <Link key={n.href} href={n.href} className="font-medium text-sub hover:text-ink">{n.label}</Link>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link href="/notifications" aria-label="알림" className="relative grid size-10 place-items-center rounded-full hover:bg-fill">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z" stroke="#333d4b" strokeWidth="1.8" strokeLinejoin="round" /><path d="M10 19a2 2 0 0 0 4 0" stroke="#333d4b" strokeWidth="1.8" strokeLinecap="round" /></svg>
                {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-danger" />}
              </Link>
              <span className="font-medium text-body">{user.name}</span>
              <form action={logout}><button className="text-mute hover:text-ink">로그아웃</button></form>
            </>
          ) : (
            <Link href="/login" className="font-semibold text-body">로그인</Link>
          )}
        </div>
      </div>
    </header>
  );
}
