import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { users, type Role } from "@/db/schema";

const COOKIE = "wallit_session";
const secret = () => process.env.SESSION_SECRET ?? "dev-only-secret";
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export async function startSession(userId: string) {
  // 한 번 로그인하면 30일 동안 유지한다
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const body = `${userId}.${exp}`;
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(exp),
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const currentUser = cache(async () => {
  // 로그인 확인은 요청마다 새로 한다 (미리 만들어 두지 않는다)
  await connection();
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [userId, exp, mac] = raw.split(".");
  if (!userId || !exp || !mac) return null;
  const expected = sign(`${userId}.${exp}`);
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  return user ?? null;
});

export const HOME: Record<Role, string> = { ADVERTISER: "/ad", OWNER: "/owner", ADMIN: "/admin" };

/** 로그인과 역할을 확인한다. 서버 액션과 페이지 양쪽에서 부른다. */
export async function requireUser(role?: Role) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (role && user.role !== role) redirect(HOME[user.role]);
  return user;
}
