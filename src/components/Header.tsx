import { and, count, eq } from "drizzle-orm";
import Link from "next/link";
import { logout } from "@/app/actions";
import { db } from "@/db";
import { notifications, type Role } from "@/db/schema";
import { currentUser, HOME } from "@/lib/auth";
import { IconBell, IconUser } from "./icons";
import { NavLinks } from "./NavLinks";

const ROLE_LABEL: Record<Role, string> = { ADVERTISER: "광고주", OWNER: "건물주", ADMIN: "운영자" };

const NAV: Record<Role, { href: string; label: string; match: string[] }[]> = {
  ADVERTISER: [
    { href: "/ad", label: "홈", match: ["/ad"] },
    { href: "/ad/new", label: "광고 올리기", match: ["/ad/new", "/ad/campaigns"] },
    { href: "/walls", label: "벽 탐색", match: ["/walls"] },
  ],
  OWNER: [
    { href: "/owner", label: "홈", match: ["/owner"] },
    { href: "/owner/walls/new", label: "벽 등록", match: ["/owner/walls"] },
    { href: "/owner/revenue", label: "수익", match: ["/owner/revenue"] },
  ],
  ADMIN: [
    { href: "/admin", label: "벽 검토", match: ["/admin"] },
    { href: "/admin/harmony", label: "어울림 심사", match: ["/admin/harmony"] },
    { href: "/admin/install", label: "설치 진행", match: ["/admin/install"] },
  ],
};

export async function Header() {
  const user = await currentUser();
  const unread = user
    ? (await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, user.id), eq(notifications.read, false))))[0].n
    : 0;
  return (
    <header className="sticky top-0 z-40 h-14 bg-white lg:h-20">
      <div className="relative mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 md:px-10 lg:px-16">
        <Link href={user ? HOME[user.role] : "/"} className="text-[24px] font-bold text-brand lg:text-[30px]">WALLIT</Link>
        {user && <NavLinks items={NAV[user.role]} />}
        {user ? (
          <div className="flex items-center gap-3 lg:gap-5">
            <Link href="/support" className="max-sm:hidden px-2 py-3 text-[15px] font-medium text-sub hover:text-ink">고객센터</Link>
            <Link href="/notifications" aria-label="알림" className="relative grid size-7 place-items-center text-sub hover:text-ink">
              <IconBell size={24} />
              {unread > 0 && <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-danger" />}
            </Link>
            <details className="relative">
              <summary aria-label="내 계정" className="grid size-10 cursor-pointer list-none place-items-center rounded-full bg-fill text-sub [&::-webkit-details-marker]:hidden"><IconUser size={22} strokeWidth={1.8} /></summary>
              <div className="absolute right-0 top-12 w-56 rounded-2xl bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
                <p className="px-3 py-2 text-[15px] font-bold text-ink">{user.name}</p>
                <p className="px-3 pb-2 text-[13px] text-mute">{ROLE_LABEL[user.role]}로 보는 중</p>
                <form action={logout}><button className="w-full rounded-lg px-3 py-2.5 text-left text-[15px] font-medium text-sub hover:bg-fill">처음 화면으로</button></form>
              </div>
            </details>
          </div>
        ) : (
          <span />
        )}
      </div>
    </header>
  );
}
