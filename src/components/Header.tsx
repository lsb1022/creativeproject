import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { logout, markAllRead } from "@/app/actions";
import { db } from "@/db";
import { notifications, type Role } from "@/db/schema";
import { currentUser, HOME } from "@/lib/auth";
import { IconBell, IconUser } from "./icons";
import { fmtDate } from "@/lib/domain";
import { NavLinks } from "./NavLinks";
import { Popover } from "./Popover";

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
  const notes = user ? await db.query.notifications.findMany({ where: eq(notifications.userId, user.id), orderBy: desc(notifications.createdAt), limit: 8 }) : [];
  const unread = notes.filter((n) => !n.read).length;
  return (
    <header className="sticky top-0 z-40 h-14 bg-white lg:h-20">
      <div className="relative mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 md:px-10 lg:px-16">
        <Link href={user ? HOME[user.role] : "/"} className="text-[24px] font-bold text-brand lg:text-[30px]">WALLIT</Link>
        {user && <NavLinks items={NAV[user.role]} />}
        {user ? (
          <div className="flex items-center gap-3 lg:gap-5">
            <div className="max-sm:hidden">
              <Popover trigger="고객센터" triggerClass="px-2 py-3 text-[15px] font-medium text-sub hover:text-ink" panelClass="right-0 top-12 w-72 p-5">
                <p className="text-[17px] font-bold text-ink">고객센터</p>
                <p className="mt-1 text-[14px] text-sub">신청, 허가, 설치, 정산을 물어보세요.</p>
                <div className="mt-4 rounded-xl bg-bg px-4 py-3">
                  <p className="text-[16px] font-bold text-ink">help@wallit.kr</p>
                  <p className="mt-0.5 text-[13px] text-sub">평일 10시부터 18시</p>
                </div>
              </Popover>
            </div>
            <Popover
              label="알림"
              triggerClass="relative grid size-7 place-items-center text-sub hover:text-ink"
              trigger={<><IconBell size={24} />{unread > 0 && <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-danger" />}</>}
              panelClass="right-[-52px] top-11 w-[360px] max-w-[calc(100vw-24px)] p-2"
            >
              <div className="flex items-center justify-between px-3 pb-1 pt-2">
                <p className="text-[17px] font-bold text-ink">알림</p>
                {unread > 0 && <form action={markAllRead}><button className="text-[13px] font-medium text-brand-strong">모두 읽음</button></form>}
              </div>
              {notes.length === 0 ? (
                <p className="px-3 py-8 text-center text-[14px] text-sub">아직 알림이 없어요</p>
              ) : (
                <ul className="max-h-[420px] overflow-y-auto">
                  {notes.map((n) => (
                    <li key={n.id}>
                      <Link href={n.href} className="flex items-start gap-3 rounded-xl px-3 py-3 hover:bg-bg">
                        <span className={`mt-[7px] size-2 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-brand"}`} />
                        <span className="min-w-0 flex-1 text-[14px] leading-snug text-body">{n.text}</span>
                        <span className="shrink-0 text-[12px] text-mute">{fmtDate(n.createdAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Popover>
            <Popover label="내 계정" triggerClass="grid size-10 place-items-center rounded-full bg-fill text-sub" trigger={<IconUser size={22} strokeWidth={1.8} />}>
              <p className="px-3 py-2 text-[15px] font-bold text-ink">{user.name}</p>
              <p className="px-3 pb-2 text-[13px] text-mute">{ROLE_LABEL[user.role]}로 보는 중</p>
              <form action={logout}><button className="w-full rounded-lg px-3 py-2.5 text-left text-[15px] font-medium text-sub hover:bg-fill">처음 화면으로</button></form>
            </Popover>
          </div>
        ) : (
          <span />
        )}
      </div>
    </header>
  );
}
