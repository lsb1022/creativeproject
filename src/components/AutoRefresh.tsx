"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 뒤에서 만드는 것이 끝났는지 몇 초마다 다시 불러와 확인한다 */
export function AutoRefresh({ every = 4000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), every);
    return () => clearInterval(t);
  }, [router, every]);
  return null;
}
