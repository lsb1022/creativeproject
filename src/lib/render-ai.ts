import "server-only";
import sharp from "sharp";
import { composeOnWall, loadImage } from "./ai";
import { adCorners } from "./geometry";
import { saveBuffer } from "./storage";

/**
 * 이미지 생성 모델(Gemini)로 "광고가 실제로 걸린 사진"을 만든다.
 * GEMINI_API_KEY 가 없거나 실패하면 null 을 돌려주고, 화면은 겹쳐 그리는 미리보기로 대신한다.
 */
const MODEL = process.env.GEMINI_IMAGE_MODEL ?? "gemini-nano-banana-2.1";
export const renderEnabled = () => Boolean(process.env.GEMINI_API_KEY);

const RATIOS: [string, number][] = [["1:1", 1], ["4:3", 4 / 3], ["3:2", 1.5], ["16:9", 16 / 9], ["3:4", 0.75], ["2:3", 2 / 3], ["9:16", 9 / 16]];

const PROMPT = `The first image is a real street photo on which a flat mockup of an advertisement has been pasted to show exactly where and how large the ad should be. The second image is the ad artwork itself.

Re-create the first image as one natural, unedited-looking photograph in which that advertisement is physically installed on the building wall:
- It is a printed banner stretched in a thin dark aluminium frame, standing a few centimetres off the wall on small brackets, at exactly the same position, size and perspective as the mockup.
- It must read as rented advertising space: an ad panel hung on the wall, not a mural painted on it and not the building's own shop sign.
- Reproduce the artwork faithfully. Do not change, add or remove any text, logo, QR code, colours or layout in it.
- Match the scene's light, colour temperature, sharpness and noise. Add the soft shadow the panel would cast. Anything in front of the wall in the photo (wires, branches, poles, people) stays in front of the panel.
- Keep everything else in the photo exactly as it is: same framing, building, signs, street, sky and people. Do not add any other advertisement.`;

type Wall = { photoUrl: string; photoW: number; photoH: number; adQuad: [number, number][] | null; zoneWidthM: number | null; zoneHeightM: number | null };
type Placed = { fileUrl: string; adWidthM: number; adHeightM: number; posU: number; posV: number };

function findImage(json: unknown): string | null {
  // 응답 모양이 버전마다 달라서, 어디에 있든 가장 마지막 이미지 블록을 찾는다
  let found: string | null = null;
  const walk = (v: unknown) => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) return v.forEach(walk);
    const o = v as Record<string, unknown>;
    const data = (o.type === "image" && typeof o.data === "string" && o.data) || (o.inlineData as { data?: string } | undefined)?.data || (o.inline_data as { data?: string } | undefined)?.data;
    if (typeof data === "string" && data.length > 1000) found = data;
    Object.values(o).forEach(walk);
  };
  walk(json);
  return found;
}

/** 만든 사진의 주소를 돌려준다. 안 되면 null. */
export async function renderOnWall(wall: Wall, b: Placed): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !wall.adQuad) return null;
  try {
    const [photo, ad] = await Promise.all([loadImage(wall.photoUrl), loadImage(b.fileUrl)]);
    const corners = adCorners(wall.adQuad, Math.min(1, b.adWidthM / (wall.zoneWidthM ?? b.adWidthM)), Math.min(1, b.adHeightM / (wall.zoneHeightM ?? b.adHeightM)), b.posU, b.posV);
    const guide = await sharp(await composeOnWall(photo, ad, corners, wall.photoW, wall.photoH)).resize(1536, 1536, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
    const art = await sharp(ad).rotate().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
    const want = wall.photoW / wall.photoH;
    const ratio = RATIOS.reduce((a, r) => (Math.abs(r[1] - want) < Math.abs(a[1] - want) ? r : a))[0];

    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        model: MODEL,
        input: [
          { type: "text", text: PROMPT },
          { type: "image", mime_type: "image/jpeg", data: guide.toString("base64") },
          { type: "image", mime_type: "image/jpeg", data: art.toString("base64") },
        ],
        response_format: { type: "image", mime_type: "image/jpeg", aspect_ratio: ratio },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) {
      console.error("[render]", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = findImage(await res.json());
    if (!data) {
      console.error("[render] no image in response");
      return null;
    }
    // 화면이 벽 사진 비율로 그리므로 같은 크기로 맞춘다
    const out = await sharp(Buffer.from(data, "base64")).resize(wall.photoW, wall.photoH, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
    return await saveBuffer(out);
  } catch (e) {
    console.error("[render]", (e as Error).message);
    return null;
  }
}

const queued = new Set<string>();

/**
 * 걸린 모습 사진이 아직 없는 신청이면 뒤에서 만들어 둔다. 화면을 기다리게 하지 않고, 다음에 열 때 보인다.
 * 페이지에서 after() 안에 넣어 부른다.
 */
export async function fillRender(bookingId: string) {
  if (!renderEnabled() || queued.has(bookingId)) return;
  queued.add(bookingId);
  const { db } = await import("@/db");
  const { bookings } = await import("@/db/schema");
  const { eq } = await import("drizzle-orm");
  const b = await db.query.bookings.findFirst({ where: eq(bookings.id, bookingId), with: { wall: true } });
  if (!b || b.renderUrl) return;
  const url = await renderOnWall(b.wall, b);
  if (url) await db.update(bookings).set({ renderUrl: url }).where(eq(bookings.id, bookingId));
  else queued.delete(bookingId);
}

/* ───────── 신청 전 미리보기 ───────── */

type Sized = { fileUrl: string; adWidthM: number; adHeightM: number };
const previewKey = (wallId: string, b: Sized) => `${wallId}|${b.fileUrl}|${b.adWidthM}x${b.adHeightM}`;
const failed = new Set<string>();

/**
 * 벽 여러 곳에 이 광고가 걸린 모습(가운데 자리)을 찾아 준다.
 * done 은 다 만든 사진, pending 은 만드는 중이다. 아직 시작하지 않은 것은 start 로 돌려주니 after() 안에서 불러 만든다.
 */
export async function previewsFor(items: { wall: Wall & { id: string }; ad: Sized }[], create = true) {
  const { db } = await import("@/db");
  const { previews } = await import("@/db/schema");
  const { eq, inArray } = await import("drizzle-orm");
  const keys = items.map((i) => previewKey(i.wall.id, i.ad));
  const rows = keys.length ? await db.query.previews.findMany({ where: inArray(previews.key, keys) }) : [];
  const done = new Map<string, string>(), pending = new Set<string>();
  const todo: (() => Promise<void>)[] = [];
  for (const [n, item] of items.entries()) {
    const key = keys[n], row = rows.find((r) => r.key === key);
    // 10분 넘게 "만드는 중"이면 서버가 중간에 꺼진 것이므로 다시 만든다
    const stale = row && !row.url && Date.now() - row.createdAt.getTime() > 10 * 60_000;
    if (row?.url) done.set(item.wall.id, row.url);
    else if (row && !stale) pending.add(item.wall.id);
    else if (create && renderEnabled() && !failed.has(key)) {
      if (stale) await db.delete(previews).where(eq(previews.key, key));
      await db.insert(previews).values({ key }).onConflictDoNothing();
      pending.add(item.wall.id);
      todo.push(async () => {
        const url = await renderOnWall(item.wall, { ...item.ad, posU: 0.5, posV: 0.5 });
        if (url) await db.update(previews).set({ url }).where(eq(previews.key, key));
        else {
          failed.add(key);
          await db.delete(previews).where(eq(previews.key, key));
        }
      });
    }
  }
  return { done, pending, start: () => Promise.all(todo.map((t) => t())) };
}
