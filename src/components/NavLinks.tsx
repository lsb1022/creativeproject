"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ items }: { items: { href: string; label: string; match: string[] }[] }) {
  const path = usePathname();
  // 가장 길게 맞는 메뉴 하나만 굵게 보인다
  const score = (m: string[]) => Math.max(0, ...m.filter((x) => path === x || path.startsWith(x + "/")).map((x) => x.length));
  const best = Math.max(...items.map((i) => score(i.match)));
  return (
    <nav className="absolute left-1/2 flex -translate-x-1/2 gap-10 text-[17px] max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:left-0 max-lg:z-40 max-lg:translate-x-0 max-lg:justify-around max-lg:gap-0 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:pb-[env(safe-area-inset-bottom)] max-lg:text-[15px]">
      {items.map((n) => {
        const on = best > 0 && score(n.match) === best;
        return <Link key={n.href} href={n.href} className={`max-lg:flex-1 max-lg:py-[18px] max-lg:text-center ${on ? "font-bold text-ink max-lg:text-brand-strong" : "text-sub hover:text-ink"}`}>{n.label}</Link>;
      })}
    </nav>
  );
}
