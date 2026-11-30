/**
 * 예시 광고 시안과 예시 건물 사진을 Gemini 로 만든다. 브랜드는 모두 지어낸 것이다.
 * 쓰는 법: npx tsx --env-file=.env scripts/gen-samples.ts [ads|walls] [이름 일부]
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const MODEL = process.env.GEMINI_IMAGE_MODEL ?? "gemini-nano-banana-2.1";
const PUB = path.join(process.cwd(), "public");
const AD = (body: string) => `Design one finished print advertisement, as flat full-bleed artwork only (no mockup, no frame, no border, no wall, no hands, no drop shadow around it). Art-directed like an award-winning agency campaign: one strong idea, a single hero subject, generous empty space, a restrained palette, crisp studio photography. All brands are fictional. Render the text exactly as written, correctly spelled, and add no other text, no QR code, no website, no phone number.\n${body}`;
export const ADS: { key: string; ratio: "2:3" | "3:2"; prompt: string }[] = [
  { key: "haeum-winter", ratio: "2:3", prompt: AD(`Fashion brand "HAEUM". Warm camel background. A woman in a long camel wool coat seen from the side, soft window light. Small serif wordmark "HAEUM" at the top and the line "WINTER 2026" in small letters under it.`) },
  { key: "moru-coffee", ratio: "2:3", prompt: AD(`Coffee brand "MORU". Deep forest green background. A single white cup of black coffee seen from directly above, a thin crescent of light on the surface, a few roasted beans scattered. Small white wordmark "MORU" at the bottom right and the Korean line "오늘의 첫 잔" at the bottom left.`) },
  { key: "soom-earbuds", ratio: "2:3", prompt: AD(`Audio brand "SOOM" wireless earbuds. Soft lilac background. Two glossy white earbuds floating in the air like seeds, with a tiny shadow below. Wordmark "SOOM" at the top left in black sans-serif and the Korean line "숨 쉬듯 가볍게" in small letters near the bottom.`) },
  { key: "ganda-quick", ratio: "3:2", prompt: AD(`Delivery service "GANDA". Vivid orange background. A neatly taped cardboard parcel that has tiny motion lines behind it as if it is speeding to the right. Bold white wordmark "GANDA" at the bottom right and the Korean line "지금 갑니다" in white at the left.`) },
  { key: "dalbit-bakery", ratio: "2:3", prompt: AD(`Bakery "달빛제과". Deep navy background like a night sky with a few tiny stars. A golden croissant placed like a crescent moon. Korean wordmark "달빛제과" at the bottom centre in cream serif letters and the line "새벽 6시에 굽습니다" in small letters under it.`) },
  { key: "pado-sneakers", ratio: "2:3", prompt: AD(`Sneaker brand "PADO". Cobalt blue background. One white running shoe in mid-air with a splash of water curling under the sole like a wave. Large white wordmark "PADO" at the top and the Korean line "파도처럼 달린다" in small letters at the bottom.`) },
  { key: "onda-pilates", ratio: "3:2", prompt: AD(`Pilates studio "ONDA". Warm beige background. A rolled sage-green yoga mat and a cork block arranged calmly at the right with a long soft shadow. Thin black wordmark "ONDA PILATES" at the left and the Korean line "첫 수업 무료" in small letters under it.`) },
  { key: "mare-summer", ratio: "3:2", prompt: AD(`Clothing store "MARE" summer sale. Fresh mint background. Three clear ice cubes with a slice of lime, tiny water drops. Huge coral Korean headline "여름 세일" and the small line "7.1 – 7.31" under it, small wordmark "MARE" at the bottom right.`) },
];
const WALL = (body: string) => `A realistic, unedited-looking smartphone photograph taken at eye level from across the street in the Hongdae area of Seoul, South Korea, on a bright overcast day. ${body} The side wall is one large, flat, completely empty surface with no windows, no signs, no murals, no pipes, no air conditioners and no advertisement, and it fills roughly a third of the picture and is clearly visible, seen slightly at an angle. The building's front facade has ordinary shop windows and small Korean shop signs with plausible made-up shop names. Around it: neighbouring low-rise buildings, overhead utility wires, a utility pole, a few pedestrians, a parked car or scooter. Natural colours, slight noise, nothing staged.`;
export const WALLS: { key: string; prompt: string }[] = [
  { key: "hongdae-main", prompt: WALL(`A four-storey grey stucco commercial building on a main street next to a pedestrian crossing, with a wide blank light-grey side wall facing the camera.`) },
  { key: "hongdae-cross", prompt: WALL(`A nine-storey office building at a busy intersection near a subway exit, clad in pale stone panels, with a tall blank side wall facing the camera.`) },
  { key: "yeonnam-brick", prompt: WALL(`A four-storey red brick building on the corner of a quiet alley lined with cafes, with a wide blank brick side wall facing the camera.`) },
  { key: "hapjeong-concrete", prompt: WALL(`A five-storey exposed-concrete building across a two-lane road, with a wide smooth blank concrete side wall facing the camera.`) },
  { key: "sangsu-white", prompt: WALL(`A five-storey white painted building on a sloping side street with a small parking lot beside it, so its very wide blank white side wall is fully visible to the camera.`) },
  { key: "mangwon-tile", prompt: WALL(`A six-storey building covered in small beige tiles next to a low single-storey market building, so its large blank beige side wall rises above the neighbour and faces the camera.`) },
];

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
async function make(prompt: string, ratio: string, out: string, w: number, h: number) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({ model: MODEL, input: [{ type: "text", text: prompt }], response_format: { type: "image", mime_type: "image/jpeg", aspect_ratio: ratio } }),
    signal: AbortSignal.timeout(150_000),
  });
  if (!res.ok) return console.error("FAIL", out, res.status, (await res.text()).slice(0, 200));
  const data = findImage(await res.json());
  if (!data) return console.error("FAIL no image", out);
  await writeFile(out, await sharp(Buffer.from(data, "base64")).resize(w, h, { fit: "cover" }).jpeg({ quality: 90 }).toBuffer());
  console.log("ok", out);
}
async function main() {
  const [kind, filter] = process.argv.slice(2);
  const outDir = process.env.GEN_OUT;
  const jobs: (() => Promise<void>)[] = [];
  if (!kind || kind === "ads") for (const a of ADS) if (!filter || a.key.includes(filter)) jobs.push(() => make(a.prompt, a.ratio, path.join(outDir ?? path.join(PUB, "samples"), `${a.key}.jpg`), a.ratio === "2:3" ? 1024 : 1536, a.ratio === "2:3" ? 1536 : 1024));
  if (!kind || kind === "walls") for (const w of WALLS) if (!filter || w.key.includes(filter)) jobs.push(() => make(w.prompt, "3:2", path.join(outDir ?? path.join(PUB, "walls"), `${w.key}.jpg`), 1536, 1024));
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => j().catch((e) => console.error("FAIL", (e as Error).message))));
}
if (process.argv[1]?.includes("gen-samples")) main();
