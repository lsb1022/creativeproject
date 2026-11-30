import { IconBell } from "@/components/icons";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { markAllRead } from "@/app/actions";
import { Button, Empty, PageHead } from "@/components/ui";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/domain";

export default async function NotificationsPage() {
  const user = await requireUser();
  const list = await db.query.notifications.findMany({ where: eq(notifications.userId, user.id), orderBy: desc(notifications.createdAt), limit: 50 });
  return (
    <div className="mx-auto max-w-[720px]">
      <PageHead title="알림" right={list.some((n) => !n.read) ? <form action={markAllRead}><Button kind="ghost" size="sm">모두 읽음</Button></form> : undefined} />
      {list.length === 0 ? (
        <Empty title="아직 알림이 없어요" icon={<IconBell size={26} />}>신청, 심사, 승인 소식이 여기에 쌓여요.</Empty>
      ) : (
        <ul className="space-y-2">
          {list.map((n) => (
            <li key={n.id}>
              <Link href={n.href} className="flex items-center gap-4 rounded-card bg-white px-6 py-5 hover:bg-bg">
                <span className={`size-2 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-brand"}`} />
                <span className="flex-1 text-[15px] text-body">{n.text}</span>
                <span className="text-sm text-mute">{fmtDate(n.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
