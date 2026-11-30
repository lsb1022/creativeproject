/* 개발용 초기 데이터. `npm run db:seed` 로 실행하면 기존 데이터를 지우고 다시 넣는다. */
import { eq } from "drizzle-orm";
import path from "node:path";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { db } from "../src/db";
import * as s from "../src/db/schema";
import { addDays, adSize, estimateHarmony, exposureFor, FOOTFALL_DEFAULT_SOURCE, quote, ZONING } from "../src/lib/domain";

async function tone(file: string, quad?: [number, number][]) {
  const img = sharp(path.join(process.cwd(), "public", file));
  const meta = await img.metadata();
  const W = meta.width!, H = meta.height!;
  let pipe = img;
  if (quad) {
    const xs = quad.map((p) => p[0] * W), ys = quad.map((p) => p[1] * H);
    const left = Math.round(Math.min(...xs)), top = Math.round(Math.min(...ys));
    pipe = img.extract({ left, top, width: Math.round(Math.max(...xs)) - left, height: Math.round(Math.max(...ys)) - top });
  }
  const { data } = await pipe.resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { W, H, hex: "#" + [data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, "0")).join("") };
}

async function main() {
  // --if-empty: 이미 사용자가 있으면 건드리지 않는다 (배포 서버가 켜질 때 쓴다)
  if (process.argv.includes("--if-empty") && (await db.select().from(s.users).limit(1)).length) {
    console.log("seed skipped: data exists");
    return;
  }
  for (const t of [s.notifications, s.payouts, s.payments, s.harmonyReviews, s.bookings, s.campaigns, s.walls, s.users, s.previews, s.files]) await db.delete(t);

  // 예시 계정 비밀번호. 배포할 때는 SEED_PASSWORD 로 바꿔 둔다 (운영자 계정도 이 비밀번호를 쓴다)
  const passwordHash = await bcrypt.hash(process.env.SEED_PASSWORD || "wallit1234", 10);
  const [advertiser, owner, owner2, admin] = await db
    .insert(s.users)
    .values([
      { email: "advertiser@wallit.kr", name: "해움 마케팅팀", role: "ADVERTISER", passwordHash },
      { email: "owner@wallit.kr", name: "김벽산", role: "OWNER", passwordHash, bankAccount: "국민 000-00-000000" },
      { email: "owner2@wallit.kr", name: "이담", role: "OWNER", passwordHash },
      { email: "admin@wallit.kr", name: "WALLIT 운영", role: "ADMIN", passwordHash },
    ])
    .returning();

  const wallSeeds = [
    {
      ownerId: owner.id, name: "홍대입구역 앞 4층 상가", address: "서울 마포구 양화로 일대", district: "홍대입구역",
      lat: 37.5568, lng: 126.9237, photo: "/walls/hongdae-main.jpg", floors: 4, wallWidthM: 14.8, wallHeightM: 15,
      facing: "큰길 횡단보도에서 잘 보여요", zoning: "GENERAL" as const, zoneWidthM: 11.8, zoneHeightM: 7.5,
      quad: [[0.336, 0.3], [0.531, 0.169], [0.531, 0.678], [0.336, 0.622]] as [number, number][], categories: "패션, 뷰티,문화, 전시",
    },
    {
      ownerId: owner.id, name: "홍대입구역 교차로 건물", address: "서울 마포구 홍익로 일대", district: "홍대입구역",
      lat: 37.5559, lng: 126.9226, photo: "/walls/hongdae-cross.jpg", floors: 6, wallWidthM: 24, wallHeightM: 20,
      facing: "역 출구 앞 횡단보도에서 정면으로 보여요", zoning: "CENTRAL" as const, zoneWidthM: 19, zoneHeightM: 10,
      quad: [[0.294, 0.248], [0.569, 0.068], [0.566, 0.49], [0.288, 0.668]] as [number, number][], categories: "패션, 뷰티,식음료,문화, 전시",
    },
    {
      ownerId: owner2.id, name: "연남동 골목 벽돌 건물", address: "서울 마포구 동교로 일대", district: "연남동",
      lat: 37.5625, lng: 126.9258, photo: "/walls/yeonnam-brick.jpg", floors: 4, wallWidthM: 16.5, wallHeightM: 13,
      facing: "골목 모퉁이에서 잘 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 13, zoneHeightM: 6.5,
      quad: [[0.319, 0.234], [0.562, 0.082], [0.562, 0.662], [0.313, 0.682]] as [number, number][], categories: "식음료,생활, 리빙,문화, 전시",
    },
    {
      ownerId: owner2.id, name: "합정역 콘크리트 건물", address: "서울 마포구 독막로 일대", district: "합정역",
      lat: 37.5496, lng: 126.9139, photo: "/walls/hapjeong-concrete.jpg", floors: 4, wallWidthM: 17.5, wallHeightM: 13,
      facing: "길 건너편에서 정면으로 보여요", zoning: "GENERAL" as const, zoneWidthM: 14, zoneHeightM: 6.5,
      quad: [[0.473, 0.129], [0.73, 0.273], [0.73, 0.701], [0.473, 0.682]] as [number, number][], categories: "패션, 뷰티,문화, 전시",
    },
    {
      ownerId: owner2.id, name: "상수동 흰 건물", address: "서울 마포구 와우산로 일대", district: "상수동",
      lat: 37.5482, lng: 126.9222, photo: "/walls/sangsu-white.jpg", floors: 4, wallWidthM: 14, wallHeightM: 13,
      facing: "주차장 너머로 옆벽이 통째로 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 11.2, zoneHeightM: 6.5,
      quad: [[0.285, 0.229], [0.512, 0.096], [0.512, 0.647], [0.285, 0.627]] as [number, number][], categories: "식음료,패션, 뷰티,생활, 리빙",
    },
    {
      ownerId: owner2.id, name: "망원시장 옆 타일 건물", address: "서울 마포구 망원로 일대", district: "합정역",
      lat: 37.5557, lng: 126.9062, photo: "/walls/mangwon-tile.jpg", floors: 4, wallWidthM: 19.9, wallHeightM: 13,
      facing: "시장 지붕 위로 옆벽이 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 15.9, zoneHeightM: 5.8,
      quad: [[0.481, 0.114], [0.688, 0.235], [0.688, 0.633], [0.481, 0.647]] as [number, number][], categories: "식음료,생활, 리빙",
    },
    // 실제 건물. 사진과 주소는 당근부동산 매물, 유동인구는 가장 가까운 서울시 조사 지점 값이다
    {
      ownerId: owner2.id, name: "망원동 방울내로7길 42", address: "서울 마포구 방울내로7길 42", district: "합정역",
      lat: 37.56167, lng: 126.90168, photo: "/walls/real-1.jpg", floors: 5, wallWidthM: 12.4, wallHeightM: 15,
      facing: "골목 모퉁이에서 옆벽이 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 9.9, zoneHeightM: 7.5,
      quad: [[0.315, 0.258], [0.599, 0.191], [0.599, 0.439], [0.304, 0.508]] as [number, number][], categories: "패션, 뷰티,식음료,문화, 전시", footfall: 1025,
    },
    {
      ownerId: owner2.id, name: "동교동 월드컵북로4길 72", address: "서울 마포구 월드컵북로4길 72", district: "연남동",
      lat: 37.55897, lng: 126.92277, photo: "/walls/real-2.jpg", floors: 6, wallWidthM: 19.5, wallHeightM: 18,
      facing: "주차장 위 벽이 길에서 정면으로 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 15.6, zoneHeightM: 9,
      quad: [[0.213, 0.162], [0.714, 0.162], [0.714, 0.553], [0.213, 0.553]] as [number, number][], categories: "패션, 뷰티,식음료,문화, 전시", footfall: 763,
    },
    {
      ownerId: owner2.id, name: "동교동 양화로19길 4", address: "서울 마포구 양화로19길 4", district: "홍대입구역",
      lat: 37.55798, lng: 126.92459, photo: "/walls/real-3.jpg", floors: 8, wallWidthM: 4, wallHeightM: 24,
      facing: "건물 앞 길에서 올려다보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 3.2, zoneHeightM: 12,
      quad: [[0.44, 0.236], [0.575, 0.236], [0.627, 0.752], [0.401, 0.752]] as [number, number][], categories: "패션, 뷰티,식음료,문화, 전시",
    },
    {
      ownerId: owner2.id, name: "동교동 월드컵북로2길 19", address: "서울 마포구 월드컵북로2길 19", district: "홍대입구역",
      lat: 37.55636, lng: 126.92193, photo: "/walls/real-4.jpg", floors: 12, wallWidthM: 14, wallHeightM: 36,
      facing: "건물 아래쪽 벽이 길에서 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 7, zoneHeightM: 8,
      quad: [[0.14, 0.57], [0.345, 0.545], [0.335, 0.8], [0.13, 0.83]] as [number, number][], categories: "패션, 뷰티,식음료,문화, 전시", footfall: 1637,
    },
    {
      ownerId: owner2.id, name: "동교동 BLDG 43", address: "서울 마포구 동교로 183-7", district: "홍대입구역",
      lat: 37.55723, lng: 126.92138, photo: "/walls/real-5.jpg", floors: 5, wallWidthM: 3.4, wallHeightM: 15,
      facing: "골목에서 정면으로 보여요", zoning: "NEIGHBORHOOD" as const, zoneWidthM: 2.2, zoneHeightM: 7.5,
      quad: [[0.367, 0.08], [0.502, 0.08], [0.502, 0.734], [0.367, 0.734]] as [number, number][], categories: "패션, 뷰티,식음료,문화, 전시", footfall: 1637,
    },
  ];

  const walls: s.Wall[] = [];
  for (const w of wallSeeds) {
    const t = await tone(w.photo, w.quad);
    const [row] = await db
      .insert(s.walls)
      .values({
        ownerId: w.ownerId, name: w.name, address: w.address, district: w.district, lat: w.lat, lng: w.lng,
        photoUrl: w.photo, photoW: t.W, photoH: t.H, floors: w.floors, wallWidthM: w.wallWidthM, wallHeightM: w.wallHeightM,
        facing: w.facing, toneHex: t.hex, adQuad: w.quad, zoneWidthM: w.zoneWidthM, zoneHeightM: w.zoneHeightM, zoning: w.zoning,
        condCommercial: true, condFloors: true, condNoRoofSign: true, condNoViolation: true, condConsent: true,
        categories: w.categories, dailyFootfall: (w as { footfall?: number }).footfall ?? ZONING[w.zoning].footfall, footfallSource: (w as { footfall?: number }).footfall ? "서울시 유동인구 조사, 가장 가까운 조사 지점" : FOOTFALL_DEFAULT_SOURCE, status: "LISTED",
      })
      .returning();
    walls.push(row);
  }
  const pending = await tone("/walls/red-corner.jpg");
  await db.insert(s.walls).values({
    ownerId: owner.id, name: "상수동 붉은 벽돌 건물", address: "서울 마포구 와우산로 일대", district: "상수동", lat: 37.5479, lng: 126.9229,
    photoUrl: "/walls/red-corner.jpg", photoW: pending.W, photoH: pending.H, floors: 4, wallWidthM: 12, wallHeightM: 14,
    facing: "골목 모퉁이에서 보여요", toneHex: pending.hex, zoning: "NEIGHBORHOOD",
    condCommercial: true, condFloors: true, condNoRoofSign: true, condNoViolation: true, condConsent: false,
    categories: "식음료", dailyFootfall: ZONING.NEIGHBORHOOD.footfall, footfallSource: FOOTFALL_DEFAULT_SOURCE, status: "REVIEW",
  });

  // 예시 광고. 브랜드는 모두 지어낸 것이고 시안은 scripts/gen-samples.ts 로 만들었다
  const start = addDays(new Date(new Date().toDateString()), 49);
  const AD_SEEDS = [
    ["haeum-winter", "HAEUM", "패션, 뷰티", "홍대입구역", "홍대입구역 3번 출구, 도보 3분", "https://haeum.kr/map"],
    ["moru-coffee", "MORU", "식음료", "홍대입구역", "", ""],
    ["pado-sneakers", "PADO", "패션, 뷰티", "합정역", "", ""],
    ["mare-summer", "MARE", "패션, 뷰티", "연남동", "", ""],
    ["dalbit-bakery", "달빛제과", "식음료", "상수동", "상수역 1번 출구 앞", ""],
    ["ganda-quick", "GANDA", "생활, 리빙", "합정역", "", ""],
  ] as const;
  const made: s.Campaign[] = [];
  for (const [key, brand, category, district, locationLine, qrUrl] of AD_SEEDS) {
    const t = await tone(`/samples/${key}.jpg`);
    const [c] = await db.insert(s.campaigns).values({
      advertiserId: advertiser.id, brand, category, fileUrl: `/samples/${key}.jpg`, fileName: `${key}.jpg`, fileW: t.W, fileH: t.H, toneHex: t.hex,
      sizeTier: "M", locationLine, qrUrl, district, startDate: start, weeks: 4, budget: 9_000_000,
    }).returning();
    made.push(c);
  }
  const [haeum, moru, pado, mare, dalbit, ganda] = made;

  async function book(c: s.Campaign, w: s.Wall, status: s.BookingStatus, opts: { startDate?: Date; harmonyScore?: number; renderUrl?: string } = {}) {
    const size = adSize(c.sizeTier, c.fileW, c.fileH, w);
    const q = quote(c.sizeTier, c.weeks, w.dailyFootfall, size.shrunk ? size.areaM2 : undefined);
    const startDate = opts.startDate ?? c.startDate;
    const [b] = await db
      .insert(s.bookings)
      .values({
        campaignId: c.id, wallId: w.id, status, fileUrl: c.fileUrl, adWidthM: size.widthM, adHeightM: size.heightM, ...q,
        exposure: exposureFor(w.dailyFootfall, c.weeks * 7), estHarmony: estimateHarmony(c.toneHex, w.toneHex, size.shrunk),
        harmonyScore: opts.harmonyScore, renderUrl: opts.renderUrl, ownerDeadline: status === "OWNER_REVIEW" ? addDays(new Date(), 3) : null,
        startDate, endDate: addDays(startDate, c.weeks * 7 - 1),
      })
      .returning();
    await db.insert(s.payments).values({ bookingId: b.id, amount: q.total, method: "카드", status: "PAID", provider: "test", providerRef: `seed_${b.id.slice(0, 8)}` });
    return b;
  }

  const today = new Date(new Date().toDateString());
  const review = async (id: string, n: [number, number, number, number, number], total: number) => { await db.insert(s.harmonyReviews).values({ bookingId: id, reviewer: admin.name, color: n[0], scale: n[1], alignment: n[2], density: n[3], context: n[4], total, required: true }); };
  const b1 = await book(haeum, walls[0], "OWNER_REVIEW", { harmonyScore: 92, renderUrl: "/renders/hongdae-main__haeum-winter.jpg" });
  await review(b1.id, [5, 4, 5, 5, 4], 92);
  await book(pado, walls[3], "HARMONY_REVIEW", { renderUrl: "/renders/hapjeong-concrete__pado-sneakers.jpg" });
  // 광고 중인 것 셋
  const live: [s.Campaign, number, string, number, number][] = [[moru, 1, "hongdae-cross__moru-coffee", -10, 88], [dalbit, 4, "sangsu-white__dalbit-bakery", -5, 90], [ganda, 5, "mangwon-tile__ganda-quick", -17, 86]];
  let b3 = b1;
  for (const [c, wi, r, d, score] of live) {
    const b = await book(c, walls[wi], "LIVE", { startDate: addDays(today, d), harmonyScore: score, renderUrl: `/renders/${r}.jpg` });
    await review(b.id, [4, 5, 4, 5, 4], score);
    await db.update(s.bookings).set({ installer: "마포광고산업" }).where(eq(s.bookings.id, b.id));
    await db.insert(s.payouts).values({ bookingId: b.id, ownerId: walls[wi].ownerId, amount: b.spaceFee, status: "SCHEDULED", dueDate: addDays(b.endDate, 7) });
    if (wi === 1) b3 = b;
  }
  // 끝난 광고: 6주 전에 시작해 2주 전에 끝났고, 철거와 정산까지 마쳤다
  const b4 = await book(mare, walls[2], "ENDED", { startDate: addDays(today, -42), harmonyScore: 84, renderUrl: "/renders/yeonnam-brick__mare-summer.jpg" });
  await review(b4.id, [4, 4, 4, 5, 4], 84);
  await db.update(s.bookings).set({ installer: "마포광고산업" }).where(eq(s.bookings.id, b4.id));
  await db.insert(s.payouts).values({ bookingId: b4.id, ownerId: walls[2].ownerId, amount: b4.spaceFee, status: "PAID", dueDate: addDays(b4.endDate, 7) });

  await db.insert(s.notifications).values([
    { userId: owner.id, text: "HAEUM 광고 요청이 도착했어요. 어울림 심사 92점으로 통과했어요.", href: `/owner/requests/${b1.id}` },
    { userId: advertiser.id, text: "홍대입구역 교차로 건물에서 MORU 광고가 시작됐어요.", href: `/ad/bookings/${b3.id}` },
  ]);
  console.log("seeded: users 4, walls 12, campaigns 6, bookings 6");
}

main().then(() => process.exit(0));
