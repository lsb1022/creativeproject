/**
 * 예시 건물 사진을 Gemini 로 만든다.
 * 쓰는 법: npx tsx --env-file=.env scripts/gen-samples.ts [ads|walls] [이름 일부]
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const MODEL = process.env.GEMINI_IMAGE_MODEL ?? "gemini-nano-banana-2.1";
const PUB = path.join(process.cwd(), "public");
// 예시 광고는 만들지 않는다. public/samples 의 광고는 받은 파일을 그대로 쓴다
export const ADS: { key: string; ratio: "2:3" | "3:2"; prompt: string }[] = [];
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
