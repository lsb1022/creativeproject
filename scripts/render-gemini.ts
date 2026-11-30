/**
 * 예시 벽마다 샘플 광고가 걸린 사진을 Gemini 로 만들어 public/renders 에 둔다.
 * 쓰는 법: GEMINI_API_KEY 를 .env 에 넣고  npx tsx --env-file=.env scripts/render-gemini.ts [벽이름 일부] [광고이름 일부]
 * 앱이 신청 때 하는 일(src/lib/render-ai.ts)과 같은 요청을 미리 해 두는 것이다.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { db } from "../src/db";
import * as s from "../src/db/schema";
import { adSize } from "../src/lib/domain";
import { adCorners } from "../src/lib/geometry";

const MODEL = process.env.GEMINI_IMAGE_MODEL ?? "gemini-nano-banana-2.1";
const PUB = path.join(process.cwd(), "public");
// 미리 만들어 둘 조합. 벽 사진 이름 → 광고 파일 이름들
const PAIRS: Record<string, string[]> = {
  "hongdae-main": ["haeum-winter"], "hongdae-cross": ["haeum-winter", "moru-coffee"], "yeonnam-brick": ["haeum-winter", "mare-summer"],
  "hapjeong-concrete": ["haeum-winter", "pado-sneakers"], "sangsu-white": ["haeum-winter", "dalbit-bakery", "soom-earbuds"], "mangwon-tile": ["haeum-winter", "ganda-quick", "onda-pilates"],
};
const PROMPT = `The first image is a real street photo on which a flat mockup of an advertisement has been pasted to show exactly where and how large the ad should be. The second image is the ad artwork itself.

Re-create the first image as one natural, unedited-looking photograph in which that advertisement is physically installed on the building wall:
- It is a printed banner stretched in a thin dark aluminium frame, standing a few centimetres off the wall on small brackets, at exactly the same position, size and perspective as the mockup.
- It must read as rented advertising space: an ad panel hung on the wall, not a mural painted on it and not the building's own shop sign.
- Reproduce the artwork faithfully. Do not change, add or remove any text, logo, QR code, colours or layout in it.
- Match the scene's light, colour temperature, sharpness and noise. Add the soft shadow the panel would cast. Anything in front of the wall in the photo (wires, branches, poles, people) stays in front of the panel.
- Keep everything else in the photo exactly as it is: same framing, building, signs, street, sky and people. Do not add any other advertisement.`;

function findImage(v: unknown): string | null {
  let found: string | null = null;
  const walk = (x: unknown) => {
    if (!x || typeof x !== "object") return;
    if (Array.isArray(x)) return x.forEach(walk);
    const o = x as Record<string, unknown>;
    if (o.type === "image" && typeof o.data === "string" && o.data.length > 1000) found = o.data;
    Object.values(o).forEach(walk);
  };
  walk(v);
  return found;
}

async function one(w: s.Wall, adKey: string) {
  const out = path.join(PUB, "renders", `${path.basename(w.photoUrl).replace(/\.[^.]+$/, "")}__${adKey}.jpg`);
  const photo = await readFile(path.join(PUB, w.photoUrl));
  const ad = await readFile(path.join(PUB, "samples", `${adKey}.jpg`));
  const meta = await sharp(ad).metadata();
  const size = adSize("M", meta.width!, meta.height!, w);
  const c = adCorners(w.adQuad!, Math.min(1, size.widthM / w.zoneWidthM!), Math.min(1, size.heightM / w.zoneHeightM!), 0.5, 0.5);
  const xs = c.map((p) => p[0] * w.photoW), ys = c.map((p) => p[1] * w.photoH);
  const left = Math.round(Math.min(...xs)), top = Math.round(Math.min(...ys));
  const patch = await sharp(ad).resize(Math.round(Math.max(...xs)) - left, Math.round(Math.max(...ys)) - top, { fit: "fill" }).toBuffer();
  const guide = await sharp(photo).composite([{ input: patch, left, top }]).jpeg({ quality: 88 }).toBuffer();
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      model: MODEL,
      input: [{ type: "text", text: PROMPT }, { type: "image", mime_type: "image/jpeg", data: guide.toString("base64") }, { type: "image", mime_type: "image/jpeg", data: ad.toString("base64") }],
      response_format: { type: "image", mime_type: "image/jpeg", aspect_ratio: "3:2" },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) return console.error("FAIL", out, res.status, (await res.text()).slice(0, 200));
  const data = findImage(await res.json());
  if (!data) return console.error("FAIL no image", out);
  await writeFile(out, await sharp(Buffer.from(data, "base64")).resize(w.photoW, w.photoH, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer());
  console.log("ok", out);
}

async function main() {
  const [wf, af] = process.argv.slice(2);
  const walls = (await db.query.walls.findMany({ where: eq(s.walls.status, "LISTED") })).filter((w) => w.photoUrl.startsWith("/walls/") && w.adQuad && (!wf || w.photoUrl.includes(wf)));
  const jobs = walls.flatMap((w) => (PAIRS[path.basename(w.photoUrl).replace(/\.[^.]+$/, "")] ?? []).filter((a) => !af || a.includes(af)).map((a) => () => one(w, a)));
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => j().catch((e) => console.error("FAIL", (e as Error).message))));
}
main();
