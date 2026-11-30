import { relations, sql } from "drizzle-orm";
import { blob, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

export type Role = "ADVERTISER" | "OWNER" | "ADMIN";
export type Zoning = "CENTRAL" | "GENERAL" | "NEIGHBORHOOD" | "OTHER";
export type WallStatus = "DRAFT" | "REVIEW" | "LISTED" | "REJECTED" | "PAUSED";
export type SizeTier = "S" | "M" | "L";
export type BookingStatus =
  | "HARMONY_REVIEW"
  | "REVISION_PROPOSED"
  | "OWNER_REVIEW"
  | "PERMIT"
  | "INSTALL"
  | "LIVE"
  | "ENDED"
  | "REJECTED"
  | "CANCELLED";

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").$type<Role>().notNull(),
  passwordHash: text("password_hash").notNull(),
  bankAccount: text("bank_account"),
  createdAt: createdAt(),
});

export const walls = sqliteTable("walls", {
  id: id(),
  ownerId: text("owner_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  address: text("address").notNull(),
  district: text("district").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  photoUrl: text("photo_url").notNull(),
  photoW: integer("photo_w").notNull(),
  photoH: integer("photo_h").notNull(),
  floors: integer("floors").notNull(),
  wallWidthM: real("wall_width_m").notNull(),
  wallHeightM: real("wall_height_m").notNull(),
  facing: text("facing").notNull(),
  toneHex: text("tone_hex").notNull().default("#8a5a48"),
  /** 광고 구역의 네 모서리. 사진 크기에 대한 비율, 왼쪽 위부터 시계 방향 */
  adQuad: text("ad_quad", { mode: "json" }).$type<[number, number][]>(),
  zoneWidthM: real("zone_width_m"),
  zoneHeightM: real("zone_height_m"),
  zoning: text("zoning").$type<Zoning>().notNull(),
  condCommercial: integer("cond_commercial", { mode: "boolean" }).notNull().default(false),
  condFloors: integer("cond_floors", { mode: "boolean" }).notNull().default(false),
  condNoRoofSign: integer("cond_no_roof_sign", { mode: "boolean" }).notNull().default(false),
  condNoViolation: integer("cond_no_violation", { mode: "boolean" }).notNull().default(false),
  condConsent: integer("cond_consent", { mode: "boolean" }).notNull().default(false),
  categories: text("categories").notNull().default(""),
  dailyFootfall: integer("daily_footfall").notNull(),
  footfallSource: text("footfall_source").notNull(),
  /** 건물주가 추천 가격에서 올리거나 내린 비율 (-0.125 ~ 0.125) */
  priceAdj: real("price_adj").notNull().default(0),
  status: text("status").$type<WallStatus>().notNull().default("REVIEW"),
  reviewNote: text("review_note"),
  /** 자동 분석이 남긴 말. 무엇을 기준으로 쟀는지 */
  aiNote: text("ai_note"),
  aiSource: text("ai_source").$type<"ai" | "rule">(),
  createdAt: createdAt(),
});

export const campaigns = sqliteTable("campaigns", {
  id: id(),
  advertiserId: text("advertiser_id").notNull().references(() => users.id),
  brand: text("brand").notNull(),
  category: text("category").notNull(),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileW: integer("file_w").notNull(),
  fileH: integer("file_h").notNull(),
  toneHex: text("tone_hex").notNull(),
  sizeTier: text("size_tier").$type<SizeTier>().notNull(),
  /** 크기를 직접 넣었을 때의 면적(㎡). 비어 있으면 상품 크기 그대로다 */
  customAreaM2: real("custom_area_m2"),
  /** 지도에 그린 범위. 가운데와 반경(m). 비어 있으면 동네 이름만 쓴다 */
  areaLat: real("area_lat"),
  areaLng: real("area_lng"),
  areaRadiusM: real("area_radius_m"),
  locationLine: text("location_line").notNull(),
  qrUrl: text("qr_url").notNull(),
  district: text("district").notNull(),
  startDate: integer("start_date", { mode: "timestamp_ms" }).notNull(),
  weeks: integer("weeks").notNull().default(4),
  budget: integer("budget").notNull(),
  createdAt: createdAt(),
});

export const bookings = sqliteTable("bookings", {
  id: id(),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  wallId: text("wall_id").notNull().references(() => walls.id),
  status: text("status").$type<BookingStatus>().notNull().default("HARMONY_REVIEW"),
  fileUrl: text("file_url").notNull(),
  adWidthM: real("ad_width_m").notNull(),
  adHeightM: real("ad_height_m").notNull(),
  posU: real("pos_u").notNull().default(0.5),
  posV: real("pos_v").notNull().default(0.5),
  /** 이 신청을 위해 따로 만들어 둔 "광고가 걸린 사진". 있으면 겹쳐 그리지 않고 이 사진을 보여준다 */
  renderUrl: text("render_url"),
  total: integer("total").notNull(),
  spaceFee: integer("space_fee").notNull(),
  productionFee: integer("production_fee").notNull(),
  permitFee: integer("permit_fee").notNull(),
  serviceFee: integer("service_fee").notNull(),
  exposure: integer("exposure").notNull(),
  estHarmony: integer("est_harmony").notNull(),
  harmonyScore: integer("harmony_score"),
  /** 자동 채점 초안. 운영자가 확인하고 확정한다 */
  aiReview: text("ai_review", { mode: "json" }).$type<{ color: number; scale: number; alignment: number; density: number; context: number; total: number; required: boolean; note: string; source: "ai" | "rule" }>(),
  ownerDeadline: integer("owner_deadline", { mode: "timestamp_ms" }),
  ownerNote: text("owner_note"),
  rejectReason: text("reject_reason"),
  installer: text("installer"),
  startDate: integer("start_date", { mode: "timestamp_ms" }).notNull(),
  endDate: integer("end_date", { mode: "timestamp_ms" }).notNull(),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`)
    .$onUpdate(() => new Date()),
});

export const harmonyReviews = sqliteTable("harmony_reviews", {
  id: id(),
  bookingId: text("booking_id").notNull().references(() => bookings.id),
  reviewer: text("reviewer").notNull(),
  color: integer("color").notNull(),
  scale: integer("scale").notNull(),
  alignment: integer("alignment").notNull(),
  density: integer("density").notNull(),
  context: integer("context").notNull(),
  total: integer("total").notNull(),
  required: integer("required", { mode: "boolean" }).notNull(),
  note: text("note"),
  revisedFileUrl: text("revised_file_url"),
  createdAt: createdAt(),
});

export const payments = sqliteTable("payments", {
  id: id(),
  bookingId: text("booking_id").notNull().references(() => bookings.id),
  amount: integer("amount").notNull(),
  method: text("method").notNull(),
  status: text("status").$type<"PAID" | "REFUNDED">().notNull(),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref").notNull(),
  createdAt: createdAt(),
});

export const payouts = sqliteTable("payouts", {
  id: id(),
  bookingId: text("booking_id").notNull().references(() => bookings.id),
  ownerId: text("owner_id").notNull().references(() => users.id),
  amount: integer("amount").notNull(),
  status: text("status").$type<"SCHEDULED" | "PAID" | "CANCELLED">().notNull(),
  dueDate: integer("due_date", { mode: "timestamp_ms" }).notNull(),
  createdAt: createdAt(),
});

/** 올린 파일. 서버 디스크는 다시 켜질 때 지워질 수 있어서 DB 에 같이 둔다. */
export const files = sqliteTable("files", {
  name: text("name").primaryKey(),
  data: blob("data", { mode: "buffer" }).notNull(),
  createdAt: createdAt(),
});

/** 신청 전 미리보기용 "걸린 모습" 사진. 벽, 광고 파일, 크기가 같으면 다시 만들지 않는다. url 이 비어 있으면 만드는 중이다. */
export const previews = sqliteTable("previews", {
  key: text("key").primaryKey(),
  url: text("url"),
  createdAt: createdAt(),
});

export const notifications = sqliteTable("notifications", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id),
  text: text("text").notNull(),
  href: text("href").notNull(),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const wallsRelations = relations(walls, ({ one, many }) => ({
  owner: one(users, { fields: [walls.ownerId], references: [users.id] }),
  bookings: many(bookings),
}));
export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  advertiser: one(users, { fields: [campaigns.advertiserId], references: [users.id] }),
  bookings: many(bookings),
}));
export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  campaign: one(campaigns, { fields: [bookings.campaignId], references: [campaigns.id] }),
  wall: one(walls, { fields: [bookings.wallId], references: [walls.id] }),
  reviews: many(harmonyReviews),
  payments: many(payments),
  payouts: many(payouts),
}));
export const harmonyReviewsRelations = relations(harmonyReviews, ({ one }) => ({
  booking: one(bookings, { fields: [harmonyReviews.bookingId], references: [bookings.id] }),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, { fields: [payments.bookingId], references: [bookings.id] }),
}));
export const payoutsRelations = relations(payouts, ({ one }) => ({
  booking: one(bookings, { fields: [payouts.bookingId], references: [bookings.id] }),
}));

export type User = typeof users.$inferSelect;
export type Wall = typeof walls.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type HarmonyReview = typeof harmonyReviews.$inferSelect;
