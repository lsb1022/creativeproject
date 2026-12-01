"use server";

import { renderFor } from "@/lib/renders";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { db } from "@/db";
import { bookings, campaigns, harmonyReviews, notifications, payments, payouts, users, walls, type Role, type SizeTier, type Zoning } from "@/db/schema";
import { endSession, HOME, requireUser, startSession } from "@/lib/auth";
import { addDays, adSize, DISTRICTS, estimateHarmony, exposureFor, FOOTFALL_DEFAULT_SOURCE, HARMONY_ITEMS, HARMONY_PASS, isLegal, LEGAL, PRICE_ADJ_MAX, quote, tierForArea, TIERS, ZONING } from "@/lib/domain";
import { busyWallIds } from "@/lib/availability";
import { notify } from "@/lib/notify";
import { paymentProvider } from "@/lib/payment";
import { analyzeWall, composeOnWall, loadImage, reviseToWall, scoreHarmony, type AiReview } from "@/lib/ai";
import { adCorners } from "@/lib/geometry";
import { saveBuffer, saveImage } from "@/lib/storage";
import { previewsFor, renderOnWall } from "@/lib/render-ai";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k) ?? 0);
const fail = (to: string, msg: string): never => redirect(`${to}${to.includes("?") ? "&" : "?"}error=${encodeURIComponent(msg)}`);
const hasFile = (v: FormDataEntryValue | null): v is File => v instanceof File && v.size > 0;

async function notifyAdmins(text: string, href: string) {
  const admins = await db.query.users.findMany({ where: eq(users.role, "ADMIN") });
  await Promise.all(admins.map((a) => notify(a.id, text, href)));
}

/** 자동 채점 초안. Claude 가 안 되면 색 차이로 어림한 값을 다섯 항목에 고르게 나눈다. */
async function draftReview(b: { fileUrl: string; adWidthM: number; adHeightM: number; posU: number; posV: number; estHarmony: number }, wall: typeof walls.$inferSelect, hasRequired: boolean): Promise<AiReview> {
  try {
    if (wall.adQuad) {
      const [photo, ad] = await Promise.all([loadImage(wall.photoUrl), loadImage(b.fileUrl)]);
      const corners = adCorners(wall.adQuad, Math.min(1, b.adWidthM / (wall.zoneWidthM ?? b.adWidthM)), Math.min(1, b.adHeightM / (wall.zoneHeightM ?? b.adHeightM)), b.posU, b.posV);
      const ai = await scoreHarmony(await composeOnWall(photo, ad, corners, wall.photoW, wall.photoH), ad);
      if (ai) return ai;
    }
  } catch (e) {
    console.error("[draftReview]", (e as Error).message);
  }
  const each = Math.min(5, Math.max(1, Math.round(b.estHarmony / 20)));
  return { color: each, scale: each, alignment: each, density: each, context: each, total: each * 20, required: hasRequired, note: "광고와 벽의 평균 색 차이로 어림한 점수예요.", source: "rule" };
}

/** 벽 사진을 분석해서 광고 구역을 제안한다. Claude 가 안 되면 벽 가운데 위쪽을 기본 구역으로 둔다. */
/** measure 가 참이면 벽 크기와 층수도 사진에서 어림한 값으로 채운다 (건물주가 아직 아무것도 적지 않았을 때). */
async function proposeZone(wall: typeof walls.$inferSelect, measure = false) {
  let a = null;
  try {
    a = await analyzeWall(await loadImage(wall.photoUrl), measure ? {} : { floors: wall.floors, wallWidthM: wall.wallWidthM, wallHeightM: wall.wallHeightM });
  } catch (e) {
    console.error("[proposeZone]", (e as Error).message);
  }
  if (a) {
    const size = measure && a.wallWidthM > 0 && a.wallHeightM > 0 ? { wallWidthM: a.wallWidthM, wallHeightM: a.wallHeightM, floors: Math.max(1, a.floors || wall.floors) } : {};
    const maxH = (size.wallHeightM ?? wall.wallHeightM) * LEGAL.maxHeightRatio;
    await db.update(walls).set({ ...size, adQuad: a.quad, zoneWidthM: a.zoneWidthM, zoneHeightM: Math.min(a.zoneHeightM, maxH), aiNote: a.note, aiSource: "ai" }).where(eq(walls.id, wall.id));
    return true;
  }
  await db.update(walls).set({
    adQuad: [[0.3, 0.14], [0.7, 0.14], [0.7, 0.5], [0.3, 0.5]], zoneWidthM: Math.round(wall.wallWidthM * 6) / 10, zoneHeightM: Math.round(wall.wallHeightM * 4) / 10,
    aiNote: "자동 분석을 쓸 수 없어서 벽 가운데 위쪽을 기본 구역으로 잡았어요. 모서리를 직접 맞춰주세요.", aiSource: "rule",
  }).where(eq(walls.id, wall.id));
  return false;
}

/* ───────── 계정 ───────── */

/** 시연용 시작. 로그인 없이 역할별 예시 계정으로 바로 들어간다. */
const DEMO: Record<Role, { email: string; name: string }> = {
  ADVERTISER: { email: "advertiser@wallit.kr", name: "해움 마케팅팀" },
  OWNER: { email: "owner@wallit.kr", name: "김벽산" },
  ADMIN: { email: "admin@wallit.kr", name: "WALLIT 운영" },
};
export async function enter(f: FormData) {
  const role = (str(f, "role") in DEMO ? str(f, "role") : "ADVERTISER") as Role;
  let user = await db.query.users.findFirst({ where: eq(users.email, DEMO[role].email) });
  if (!user) [user] = await db.insert(users).values({ ...DEMO[role], role, passwordHash: "-" }).returning();
  await startSession(user.id);
  redirect(HOME[role]);
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function markAllRead() {
  const user = await requireUser();
  await db.update(notifications).set({ read: true }).where(eq(notifications.userId, user.id));
  revalidatePath("/", "layout");
}

/* ───────── 광고주 ───────── */

/** 파일을 올리면 기본 조건으로 캠페인을 만들고 조건 화면으로 넘긴다 */
export async function uploadAd(f: FormData) {
  const user = await requireUser("ADVERTISER");
  const file = f.get("file");
  let img;
  try {
    if (!hasFile(file)) throw new Error("광고 파일을 올려주세요.");
    img = await saveImage(file);
  } catch (e) {
    return fail("/ad/new", (e as Error).message);
  }
  const replace = str(f, "campaignId");
  if (replace) {
    const own = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, replace), eq(campaigns.advertiserId, user.id)) });
    if (own) {
      await db.update(campaigns).set({ fileUrl: img.url, fileName: img.name, fileW: img.width, fileH: img.height, toneHex: img.toneHex }).where(eq(campaigns.id, own.id));
      redirect(`/ad/campaigns/${own.id}`);
    }
  }
  const brand = (img.name.replace(/\.[^.]+$/, "").split(/[-_ ]/)[0] || "새 광고").toUpperCase();
  const [c] = await db
    .insert(campaigns)
    .values({
      advertiserId: user.id, brand, category: "패션, 뷰티", fileUrl: img.url, fileName: img.name, fileW: img.width, fileH: img.height, toneHex: img.toneHex,
      sizeTier: "M", locationLine: "", qrUrl: "", district: "홍대입구역", startDate: addDays(new Date(new Date().toDateString()), 21), weeks: 4, budget: 9_000_000,
    })
    .returning();
  redirect(`/ad/campaigns/${c.id}`);
}

export async function updateCampaign(f: FormData) {
  const user = await requireUser("ADVERTISER");
  const c = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, str(f, "campaignId")), eq(campaigns.advertiserId, user.id)) });
  if (!c) redirect("/ad");
  const back = `/ad/campaigns/${c.id}`;
  const locationLine = str(f, "locationLine");
  let qrUrl = str(f, "qrUrl");
  if (qrUrl && !/^https?:\/\//.test(qrUrl)) qrUrl = "https://" + qrUrl;
  const startDate = new Date(str(f, "startDate"));
  let tier = str(f, "sizeTier") as SizeTier;
  // 크기를 직접 넣었으면 가로(m)와 파일 비율로 면적을 구하고, 가장 가까운 상품 이름을 붙인다
  const customW = num(f, "customWidthM");
  const customAreaM2 = customW > 0 ? Math.min(LEGAL.maxAreaM2, Math.max(4, Math.round(customW * customW * (c.fileH / c.fileW) * 10) / 10)) : null;
  if (customAreaM2) tier = tierForArea(customAreaM2);
  const lat = num(f, "areaLat"), lng = num(f, "areaLng"), radius = num(f, "areaRadiusM");
  const area = lat && lng && radius > 0 ? { areaLat: lat, areaLng: lng, areaRadiusM: Math.round(radius) } : { areaLat: null, areaLng: null, areaRadiusM: null };
  if (qrUrl && !/^https?:\/\/[^\s.]+\.[^\s]+/.test(qrUrl)) fail(back, "QR 주소를 다시 확인해주세요. 예: haeum.kr/map");
  if (!(tier in TIERS) || Number.isNaN(startDate.getTime())) fail(back, "크기와 시작일을 골라주세요.");
  if (startDate < addDays(new Date(), 19)) fail(back, "허가와 제작에 3주가 걸려요. 더 뒤의 날짜를 골라주세요.");
  await db.update(campaigns).set({ locationLine, qrUrl, startDate, sizeTier: tier, customAreaM2, ...area, district: str(f, "district"), weeks: Math.min(12, Math.max(4, Math.round(num(f, "weeks")) || 4)), budget: Math.max(100, num(f, "budget")) * 10_000 }).where(eq(campaigns.id, c.id));
  redirect(`${back}/walls`);
}

export async function createBooking(f: FormData) {
  const user = await requireUser("ADVERTISER");
  const campaign = await db.query.campaigns.findFirst({ where: and(eq(campaigns.id, str(f, "campaignId")), eq(campaigns.advertiserId, user.id)) });
  const wall = await db.query.walls.findFirst({ where: eq(walls.id, str(f, "wallId")) });
  if (!campaign || !wall) redirect("/ad");
  const back = `/ad/campaigns/${campaign.id}/apply/${wall.id}`;
  if (wall.status !== "LISTED" || !isLegal(wall) || !wall.adQuad) fail(back, "지금은 신청할 수 없는 벽이에요.");
  const end = addDays(campaign.startDate, campaign.weeks * 7 - 1);
  if ((await busyWallIds(campaign.startDate, end)).has(wall.id)) fail(back, "그 기간에는 이미 다른 광고가 잡혀 있어요.");

  const size = adSize(campaign.sizeTier, campaign.fileW, campaign.fileH, wall, campaign.customAreaM2);
  const q = quote(campaign.sizeTier, campaign.weeks, wall.dailyFootfall, size.shrunk || campaign.customAreaM2 ? size.areaM2 : undefined, wall.priceAdj);
  const method = str(f, "method") || "카드";
  const paid = await paymentProvider.charge({ amount: q.total, method, orderName: `${wall.name} ${TIERS[campaign.sizeTier].label} 벽면 광고` });
  if (!paid.ok) return fail(back, "결제가 되지 않았어요. 다른 수단으로 다시 해주세요.");

  const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0.5));
  const [b] = await db
    .insert(bookings)
    .values({
      campaignId: campaign.id, wallId: wall.id, status: "HARMONY_REVIEW", fileUrl: campaign.fileUrl,
      adWidthM: size.widthM, adHeightM: size.heightM, posU: clamp01(num(f, "posU")), posV: clamp01(num(f, "posV")), ...q,
      exposure: exposureFor(wall.dailyFootfall, campaign.weeks * 7), estHarmony: estimateHarmony(campaign.toneHex, wall.toneHex, size.shrunk),
      startDate: campaign.startDate, endDate: addDays(campaign.startDate, campaign.weeks * 7 - 1),
    })
    .returning();
  await db.insert(payments).values({ bookingId: b.id, amount: q.total, method, status: "PAID", provider: paid.provider, providerRef: paid.ref });
  // 어울림 초안 채점과 "걸린 모습" 사진 만들기를 같이 돌린다
  // 가운데 자리로 이미 만들어 둔 사진이나 미리보기가 있으면 그대로 쓰고, 없으면 지금 그린다
  const centered = b.posU === 0.5 && b.posV === 0.5;
  const ready = centered ? renderFor(wall.photoUrl, campaign.fileName) ?? (await previewsFor([{ wall, ad: b }], false)).done.get(wall.id) : undefined;
  const [aiReview, renderUrl] = await Promise.all([draftReview(b, wall, true), ready ?? renderOnWall(wall, b)]);
  await db.update(bookings).set({ aiReview, renderUrl }).where(eq(bookings.id, b.id));
  await notifyAdmins(`${campaign.brand} 광고가 ${wall.name}에 신청됐어요. 어울림 심사가 필요해요.`, `/admin/harmony/${b.id}`);
  redirect(`/ad/bookings/${b.id}?done=1`);
}

async function ownBooking(userId: string, bookingId: string) {
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, bookingId), with: { campaign: true, wall: true } });
  return b && b.campaign.advertiserId === userId ? b : null;
}

async function refund(bookingId: string) {
  const paid = await db.query.payments.findMany({ where: and(eq(payments.bookingId, bookingId), eq(payments.status, "PAID")) });
  for (const p of paid) {
    await paymentProvider.refund(p.providerRef, p.amount);
    await db.update(payments).set({ status: "REFUNDED" }).where(eq(payments.id, p.id));
  }
  await db.update(payouts).set({ status: "CANCELLED" }).where(eq(payouts.bookingId, bookingId));
}

export async function respondRevision(f: FormData) {
  const user = await requireUser("ADVERTISER");
  const b = await ownBooking(user.id, str(f, "bookingId"));
  if (!b || b.status !== "REVISION_PROPOSED") redirect("/ad");
  const href = `/ad/bookings/${b.id}`;
  if (str(f, "decision") === "accept") {
    const last = await db.query.harmonyReviews.findFirst({ where: eq(harmonyReviews.bookingId, b.id), orderBy: desc(harmonyReviews.createdAt) });
    if (!last?.revisedFileUrl) fail(href, "받은 수정 시안이 없어요. 파일을 다시 올려주세요.");
    // 운영자가 고친 시안은 채점 기준에 맞춰 만든 것이라 바로 건물주 확인으로 넘긴다
    const renderUrl = await renderOnWall(b.wall, { ...b, fileUrl: last!.revisedFileUrl! });
    await db.update(bookings).set({ fileUrl: last!.revisedFileUrl!, renderUrl, status: "OWNER_REVIEW", harmonyScore: Math.max(HARMONY_PASS, last!.total), ownerDeadline: addDays(new Date(), 3) }).where(eq(bookings.id, b.id));
    await notify(b.wall.ownerId, `${b.campaign.brand} 광고 요청이 도착했어요.`, `/owner/requests/${b.id}`);
  } else {
    const file = f.get("file");
    try {
      if (!hasFile(file)) throw new Error("새 파일을 올려주세요.");
      const img = await saveImage(file);
      const [aiReview, renderUrl] = await Promise.all([draftReview({ ...b, fileUrl: img.url }, b.wall, true), renderOnWall(b.wall, { ...b, fileUrl: img.url })]);
      await db.update(bookings).set({ fileUrl: img.url, renderUrl, status: "HARMONY_REVIEW", aiReview }).where(eq(bookings.id, b.id));
    } catch (e) {
      return fail(href, (e as Error).message);
    }
    await notifyAdmins(`${b.campaign.brand} 광고가 새 시안으로 다시 올라왔어요.`, `/admin/harmony/${b.id}`);
  }
  revalidatePath(href);
  redirect(href);
}

export async function cancelBooking(f: FormData) {
  const user = await requireUser("ADVERTISER");
  const b = await ownBooking(user.id, str(f, "bookingId"));
  if (!b) redirect("/ad");
  if (!["HARMONY_REVIEW", "REVISION_PROPOSED", "OWNER_REVIEW"].includes(b.status)) fail(`/ad/bookings/${b.id}`, "허가 신청이 시작된 뒤에는 고객센터로 문의해주세요.");
  await refund(b.id);
  await db.update(bookings).set({ status: "CANCELLED" }).where(eq(bookings.id, b.id));
  redirect(`/ad/bookings/${b.id}`);
}

/* ───────── 건물주 ───────── */

async function ownWall(userId: string, wallId: string) {
  const w = await db.query.walls.findFirst({ where: eq(walls.id, wallId) });
  return w && w.ownerId === userId ? w : null;
}

/** 1단계. 사진만 올리면 임시 벽을 만들고 사진에서 크기와 광고 구역을 잰다. */
export async function uploadWall(f: FormData) {
  const user = await requireUser("OWNER");
  const file = f.get("file");
  let img;
  try {
    if (!hasFile(file)) throw new Error("벽 사진을 올려주세요.");
    img = await saveImage(file);
  } catch (e) {
    return fail("/owner/walls/new", (e as Error).message);
  }
  const [created] = await db.insert(walls).values({
    ownerId: user.id, name: "새 벽", address: "", district: DISTRICTS[0], lat: 37.5563, lng: 126.9236,
    photoUrl: img.url, photoW: img.width, photoH: img.height, floors: 4, wallWidthM: 10, wallHeightM: 12,
    facing: "길에서 보여요", toneHex: img.toneHex, zoning: "GENERAL",
    dailyFootfall: ZONING.GENERAL.footfall, footfallSource: FOOTFALL_DEFAULT_SOURCE, status: "DRAFT",
  }).returning();
  await proposeZone(created, true);
  redirect(`/owner/walls/${created.id}`);
}

/** 2단계. 사진에서 잰 벽 크기를 건물주가 고친다. 광고 구역도 같은 비율로 따라간다. */
export async function updateWallSize(f: FormData) {
  const user = await requireUser("OWNER");
  const w = await ownWall(user.id, str(f, "wallId"));
  if (!w || w.status !== "DRAFT") redirect("/owner");
  const href = `/owner/walls/${w.id}`;
  const width = num(f, "wallWidthM"), height = num(f, "wallHeightM");
  if (!(width >= 2 && width <= 80) || !(height >= 4 && height <= 80)) fail(`${href}?edit=1`, "폭은 2m, 높이는 4m부터 넣을 수 있어요.");
  const r1 = (v: number) => Math.round(v * 10) / 10;
  await db.update(walls).set({
    wallWidthM: r1(width), wallHeightM: r1(height),
    zoneWidthM: r1(Math.min(width, ((w.zoneWidthM ?? w.wallWidthM * 0.6) * width) / w.wallWidthM)),
    zoneHeightM: r1(Math.min(height * LEGAL.maxHeightRatio, ((w.zoneHeightM ?? w.wallHeightM * 0.4) * height) / w.wallHeightM)),
  }).where(eq(walls.id, w.id));
  redirect(`${href}?ok=1`);
}

/** 2단계. 추천 가격에서 조금 올리거나 내린다. */
export async function setWallPrice(f: FormData) {
  const user = await requireUser("OWNER");
  const w = await ownWall(user.id, str(f, "wallId"));
  if (!w) redirect("/owner");
  const adj = Math.min(PRICE_ADJ_MAX, Math.max(-PRICE_ADJ_MAX, num(f, "adj")));
  await db.update(walls).set({ priceAdj: Math.round(adj * 1000) / 1000 }).where(eq(walls.id, w.id));
  redirect(`/owner/walls/${w.id}${f.get("ok") ? "?ok=1" : ""}`);
}

/** 3단계. 건물 정보와 조건을 채워 검토를 신청한다. */
export async function submitWall(f: FormData) {
  const user = await requireUser("OWNER");
  const w = await ownWall(user.id, str(f, "wallId"));
  if (!w || (w.status !== "DRAFT" && w.status !== "REJECTED")) redirect("/owner");
  const href = `/owner/walls/${w.id}/register`;
  const zoning = (str(f, "zoning") in ZONING ? str(f, "zoning") : "OTHER") as Zoning;
  const floors = num(f, "floors");
  const name = str(f, "name"), address = str(f, "address");
  const lat = num(f, "lat"), lng = num(f, "lng");
  if (!name || !address) fail(href, "건물 이름과 주소를 넣어주세요.");
  if (!lat || !lng) fail(href, "지도를 눌러 건물 위치를 찍어주세요.");
  if (!(floors >= 1)) fail(href, "층수를 넣어주세요.");
  if (f.get("agree") !== "on") fail(href, "약관에 동의해주세요.");
  await db.update(walls).set({
    name, address, district: str(f, "district") || w.district, lat, lng, floors, zoning,
    facing: str(f, "facing") || w.facing,
    condCommercial: ZONING[zoning].commercial, condFloors: floors >= LEGAL.minFloor,
    condNoRoofSign: f.get("condNoRoofSign") === "on", condNoViolation: f.get("condNoViolation") === "on", condConsent: f.get("condConsent") === "on",
    categories: f.getAll("categories").map(String).join(","), dailyFootfall: ZONING[zoning].footfall, footfallSource: FOOTFALL_DEFAULT_SOURCE,
    status: "REVIEW", reviewNote: null,
  }).where(eq(walls.id, w.id));
  await notifyAdmins(`${name} 벽이 등록 검토를 기다려요.`, `/admin/walls/${w.id}`);
  redirect(`/owner/walls/${w.id}/done`);
}

export async function ownerDecide(f: FormData) {
  const user = await requireUser("OWNER");
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, str(f, "bookingId")), with: { campaign: true, wall: true } });
  if (!b || b.wall.ownerId !== user.id || b.status !== "OWNER_REVIEW") redirect("/owner");
  const decision = str(f, "decision");
  const adHref = `/ad/bookings/${b.id}`;
  if (decision === "approve") {
    await db.update(bookings).set({ status: "PERMIT" }).where(eq(bookings.id, b.id));
    await db.insert(payouts).values({ bookingId: b.id, ownerId: user.id, amount: b.spaceFee, status: "SCHEDULED", dueDate: addDays(b.endDate, 7) });
    await notify(b.campaign.advertiserId, `${b.wall.name} 건물주가 승인했어요. 구청 허가를 신청할게요.`, adHref);
    await notifyAdmins(`${b.wall.name} 광고가 승인됐어요. 허가 신청과 설치 업체 배정이 필요해요.`, "/admin/install");
  } else if (decision === "design") {
    const note = str(f, "note") || "디자인을 건물 색에 맞게 바꿔주세요.";
    await db.update(bookings).set({ status: "HARMONY_REVIEW", ownerNote: note }).where(eq(bookings.id, b.id));
    await notify(b.campaign.advertiserId, `${b.wall.name} 건물주가 디자인 수정을 요청했어요.`, adHref);
    await notifyAdmins(`${b.wall.name} 건물주가 디자인 수정을 요청했어요.`, `/admin/harmony/${b.id}`);
  } else {
    await refund(b.id);
    await db.update(bookings).set({ status: "REJECTED", rejectReason: str(f, "reason") || "건물주 사정" }).where(eq(bookings.id, b.id));
    await notify(b.campaign.advertiserId, `${b.wall.name} 건물주가 거절했어요. 결제한 금액은 전부 돌려드려요.`, adHref);
  }
  redirect("/owner");
}

/* ───────── 운영 ───────── */

export async function reanalyzeWall(f: FormData) {
  await requireUser("ADMIN");
  const wall = await db.query.walls.findFirst({ where: eq(walls.id, str(f, "wallId")) });
  if (!wall) redirect("/admin");
  const ok = await proposeZone(wall);
  redirect(`/admin/walls/${wall.id}${ok ? "" : "?error=" + encodeURIComponent("자동 분석을 쓸 수 없어요. ANTHROPIC_API_KEY 를 확인해주세요.")}`);
}

export async function adminReviewWall(f: FormData) {
  await requireUser("ADMIN");
  const wall = await db.query.walls.findFirst({ where: eq(walls.id, str(f, "wallId")) });
  if (!wall) redirect("/admin");
  const href = `/admin/walls/${wall.id}`;
  if (str(f, "decision") === "reject") {
    await db.update(walls).set({ status: "REJECTED", reviewNote: str(f, "note") || "등록 조건을 채우지 못했어요." }).where(eq(walls.id, wall.id));
    await notify(wall.ownerId, `${wall.name} 등록이 반려됐어요.`, "/owner");
    redirect("/admin");
  }
  let quad: [number, number][];
  try {
    quad = JSON.parse(str(f, "quad"));
    if (!Array.isArray(quad) || quad.length !== 4) throw new Error();
  } catch {
    return fail(href, "사진에서 광고 구역의 네 모서리를 찍어주세요.");
  }
  if (!isLegal(wall)) fail(href, "합법 조건을 모두 채운 벽만 등록할 수 있어요.");
  const zoneWidthM = num(f, "zoneWidthM"), zoneHeightM = num(f, "zoneHeightM");
  if (zoneWidthM <= 0 || zoneHeightM <= 0) fail(href, "광고 구역의 실제 크기를 넣어주세요.");

  // 구역 안의 평균 색을 벽 색으로 쓴다
  let toneHex = wall.toneHex;
  try {
    const xs = quad.map((p) => p[0] * wall.photoW), ys = quad.map((p) => p[1] * wall.photoH);
    const left = Math.max(0, Math.round(Math.min(...xs))), top = Math.max(0, Math.round(Math.min(...ys)));
    const width = Math.min(wall.photoW - left, Math.round(Math.max(...xs)) - left), height = Math.min(wall.photoH - top, Math.round(Math.max(...ys)) - top);
    const { data } = await sharp(await loadImage(wall.photoUrl)).extract({ left, top, width, height }).resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    toneHex = "#" + [data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  } catch {}

  const footfall = num(f, "dailyFootfall");
  await db.update(walls).set({
    status: "LISTED", adQuad: quad, zoneWidthM, zoneHeightM, toneHex, reviewNote: null,
    ...(footfall > 0 ? { dailyFootfall: footfall, footfallSource: str(f, "footfallSource") || "현장 계수" } : {}),
  }).where(eq(walls.id, wall.id));
  await notify(wall.ownerId, `${wall.name}이 등록됐어요. 이제 광고 요청을 받을 수 있어요.`, "/owner");
  redirect("/admin");
}

export async function submitHarmony(f: FormData) {
  const admin = await requireUser("ADMIN");
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, str(f, "bookingId")), with: { campaign: true, wall: true } });
  if (!b || b.status !== "HARMONY_REVIEW") redirect("/admin/harmony");
  const href = `/admin/harmony/${b.id}`;
  const scores = Object.fromEntries(HARMONY_ITEMS.map((i) => [i.key, Math.min(5, Math.max(1, num(f, i.key)))])) as Record<(typeof HARMONY_ITEMS)[number]["key"], number>;
  if (HARMONY_ITEMS.some((i) => !f.get(i.key))) fail(href, "다섯 항목을 모두 채점해주세요.");
  const total = Object.values(scores).reduce((a, v) => a + v, 0) * 4;
  const required = f.get("required") === "on";
  const pass = total >= HARMONY_PASS && required;

  let revisedFileUrl: string | undefined;
  const file = f.get("revised");
  if (!pass && hasFile(file)) {
    try {
      revisedFileUrl = (await saveImage(file)).url;
    } catch (e) {
      return fail(href, (e as Error).message);
    }
  }
  if (!pass && !revisedFileUrl && f.get("autoRevise") === "on") {
    try {
      revisedFileUrl = await saveBuffer(await reviseToWall(await loadImage(b.fileUrl), b.wall.toneHex));
    } catch (e) {
      console.error("[autoRevise]", (e as Error).message);
    }
  }
  await db.insert(harmonyReviews).values({ bookingId: b.id, reviewer: admin.name, ...scores, total, required, note: str(f, "note") || null, revisedFileUrl });
  const adHref = `/ad/bookings/${b.id}`;
  if (pass) {
    await db.update(bookings).set({ status: "OWNER_REVIEW", harmonyScore: total, ownerDeadline: addDays(new Date(), 3) }).where(eq(bookings.id, b.id));
    await notify(b.campaign.advertiserId, `어울림 심사를 ${total}점으로 통과했어요. 건물주 확인을 기다려요.`, adHref);
    await notify(b.wall.ownerId, `${b.campaign.brand} 광고 요청이 도착했어요. 어울림 심사 ${total}점으로 통과했어요.`, `/owner/requests/${b.id}`);
  } else {
    await db.update(bookings).set({ status: "REVISION_PROPOSED", harmonyScore: total }).where(eq(bookings.id, b.id));
    await notify(b.campaign.advertiserId, revisedFileUrl ? "건물에 맞게 고친 시안이 도착했어요. 이건 어때요?" : "어울림 심사에서 수정 요청이 왔어요.", adHref);
  }
  redirect("/admin/harmony");
}

export async function advanceBooking(f: FormData) {
  await requireUser("ADMIN");
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, str(f, "bookingId")), with: { campaign: true, wall: true } });
  if (!b) redirect("/admin/install");
  const adHref = `/ad/bookings/${b.id}`;
  if (b.status === "PERMIT") {
    const installer = str(f, "installer");
    if (!installer) fail("/admin/install", "등록된 옥외광고사업자를 배정해주세요.");
    await db.update(bookings).set({ status: "INSTALL", installer }).where(eq(bookings.id, b.id));
    await notify(b.campaign.advertiserId, "구청 허가가 났어요. 제작과 설치를 시작해요.", adHref);
  } else if (b.status === "INSTALL") {
    await db.update(bookings).set({ status: "LIVE" }).where(eq(bookings.id, b.id));
    await notify(b.campaign.advertiserId, `${b.wall.name} 광고가 시작됐어요.`, adHref);
    await notify(b.wall.ownerId, `${b.wall.name}에 광고 설치가 끝났어요.`, "/owner");
  } else if (b.status === "LIVE") {
    await db.update(bookings).set({ status: "ENDED" }).where(eq(bookings.id, b.id));
    await db.update(payouts).set({ status: "PAID" }).where(and(eq(payouts.bookingId, b.id), eq(payouts.status, "SCHEDULED")));
    await notify(b.campaign.advertiserId, `${b.wall.name} 광고가 끝났어요. 철거를 마쳤어요.`, adHref);
    await notify(b.wall.ownerId, `${b.wall.name} 광고가 끝나 공간 이용료를 보냈어요.`, "/owner/revenue");
  }
  revalidatePath("/admin/install");
}
