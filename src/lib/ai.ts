import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { HARMONY_ITEMS } from "./domain";
import { readStored } from "./storage";

/**
 * Claude API(이미지 인식)로 하는 자동 분석.
 * ANTHROPIC_API_KEY 가 없거나 호출이 실패하면 null 을 돌려주고, 부르는 쪽에서 단순 계산으로 대신한다.
 */
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5";
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

export async function loadImage(url: string) {
  if (url.startsWith("/api/files/")) {
    const buf = await readStored(path.basename(url));
    if (!buf) throw new Error("저장된 파일을 찾지 못했어요.");
    return buf;
  }
  return readFile(path.join(process.cwd(), "public", url));
}

async function toBlock(buf: Buffer) {
  const data = await sharp(buf).rotate().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  return { type: "image", source: { type: "base64", media_type: "image/jpeg", data: data.toString("base64") } };
}

type Schema = { type: "object"; properties: Record<string, unknown>; required: string[] };

async function ask<T>(images: Buffer[], prompt: string, name: string, schema: Schema): Promise<T | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL,
        // 모델이 답하기 전에 생각하는 데 토큰을 쓰므로 넉넉히 준다
        max_tokens: 12000,
        tools: [{ name, description: "분석 결과를 기록한다", input_schema: schema }],
        // 최신 모델은 도구를 강제로 지정할 수 없어서, 지시문으로 도구 호출을 요구한다
        tool_choice: { type: "auto" },
        messages: [{ role: "user", content: [...(await Promise.all(images.map(toBlock))), { type: "text", text: `${prompt}\n\n설명 없이 반드시 ${name} 도구를 한 번 호출해서 결과를 기록하라.` }] }],
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) {
      console.error("[ai]", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const json = (await res.json()) as { content: { type: string; input?: T; text?: string }[] };
    const tool = json.content.find((c) => c.type === "tool_use")?.input;
    if (tool) return tool;
    // 도구를 부르지 않고 글로 답했으면 그 안의 JSON 을 읽어 본다
    const m = json.content.map((c) => c.text ?? "").join("").match(/\{[\s\S]*\}/);
    if (!m) console.error("[ai] no structured result", JSON.stringify(json).slice(0, 300));
    return m ? (JSON.parse(m[0]) as T) : null;
  } catch (e) {
    console.error("[ai]", (e as Error).message);
    return null;
  }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, Number(v) || 0));

export type WallAnalysis = { quad: [number, number][]; wallWidthM: number; wallHeightM: number; zoneWidthM: number; zoneHeightM: number; floors: number; note: string };

/** 벽 사진에서 광고 구역의 네 모서리와 크기를 찾는다 */
export async function analyzeWall(photo: Buffer, hint: { floors?: number; wallWidthM?: number; wallHeightM?: number }): Promise<WallAnalysis | null> {
  const r = await ask<{ corners: number[][]; wall_width_m: number; wall_height_m: number; zone_width_m: number; zone_height_m: number; floors: number; note: string }>(
    [photo],
    `건물 외벽 사진이다. 벽면 광고를 걸 구역을 찾아라.
규칙:
- 창문, 출입구, 배관, 간판이 없는 빈 벽면만 고른다.
- 그 빈 벽면 안에서 잡을 수 있는 가장 큰 사각형을 고른다. 벽 폭을 거의 다 쓰되 가장자리와 배관에서 조금 띄운다.
- 2층 높이부터 위쪽으로 잡는다 (1층은 피한다). 구역의 높이는 건물 높이의 절반을 넘지 않는다.
- 여러 면이 보이면 창문이 없는 옆벽을 고른다.
- 벽이 기울어 보이면 그 기울기대로 네 모서리를 잡는다 (직사각형으로 펴지 않는다).
- corners 는 [x, y] 네 개. 사진 폭과 높이에 대한 비율(0~1)이고 순서는 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래다.
- 크기는 사진 속 출입문(높이 약 2.1m), 창문(높이 약 1.5m), 층 높이(약 3m), 자동차(길이 약 4.5m)를 기준으로 어림한다.
- wall_width_m, wall_height_m 는 고른 벽면 전체의 크기다. 폭은 벽의 왼쪽 끝에서 오른쪽 끝까지, 높이는 땅에서 옥상 난간 아래까지다 (층수 × 약 3m 와 비슷해야 한다).
- zone_width_m, zone_height_m 는 corners 로 잡은 구역의 실제 크기다. 벽 전체보다 작다.
- floors 는 건물의 지상 층수다.
${hint.floors ? `- 건물주가 적은 층수: ${hint.floors}층` : ""}${hint.wallWidthM ? `\n- 건물주가 적은 벽 크기: 폭 ${hint.wallWidthM}m, 높이 ${hint.wallHeightM}m` : ""}
note 에는 어느 벽을 골랐고 무엇을 기준으로 크기를 쟀는지, 건물주가 읽기 쉬운 한국어 한 문장(60자 이내, 해요체)으로 적는다.`,
    "record_wall",
    {
      type: "object",
      properties: {
        corners: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 }, minItems: 4, maxItems: 4 },
        wall_width_m: { type: "number" }, wall_height_m: { type: "number" }, zone_width_m: { type: "number" }, zone_height_m: { type: "number" },
        floors: { type: "integer" }, note: { type: "string" },
      },
      required: ["corners", "wall_width_m", "wall_height_m", "zone_width_m", "zone_height_m", "floors", "note"],
    },
  );
  if (!r) return null;
  // 모서리가 문자열이나 한 줄 배열로 올 때가 있어서 모양을 맞춘다
  let corners: unknown = r.corners;
  if (typeof corners === "string") { try { corners = JSON.parse(corners); } catch { corners = null; } }
  if (Array.isArray(corners) && corners.length === 8 && corners.every((v) => typeof v === "number")) corners = [0, 1, 2, 3].map((i) => [(corners as number[])[i * 2], (corners as number[])[i * 2 + 1]]);
  if (!Array.isArray(corners) || corners.length !== 4 || !corners.every((p) => Array.isArray(p) && p.length >= 2)) {
    console.error("[ai] unexpected corners", JSON.stringify(r).slice(0, 300));
    return null;
  }
  r.corners = corners as number[][];
  // 2차: 잡은 구역을 사진에 그려서 다시 보여주고, 어긋난 모서리를 고치게 한다
  try {
    const meta = await sharp(photo).rotate().metadata();
    const W = meta.width ?? 0, H = meta.height ?? 0;
    if (W && H) {
      const pts = r.corners.map((p) => `${clamp01(p[0]) * W},${clamp01(p[1]) * H}`).join(" ");
      const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><polygon points="${pts}" fill="rgba(255,0,0,0.12)" stroke="#ff2d2d" stroke-width="${Math.max(3, W / 300)}"/>${r.corners.map((p, i) => `<circle cx="${clamp01(p[0]) * W}" cy="${clamp01(p[1]) * H}" r="${W / 90}" fill="#ff2d2d"/><text x="${clamp01(p[0]) * W}" y="${clamp01(p[1]) * H + W / 220}" font-size="${W / 70}" fill="#fff" text-anchor="middle" font-family="sans-serif" font-weight="bold">${i + 1}</text>`).join("")}</svg>`;
      const marked = await sharp(photo).rotate().composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 85 }).toBuffer();
      const fix = await ask<{ corners: number[][]; ok: boolean }>(
        [marked],
        `건물 사진에 광고 구역 후보를 빨간 사각형으로 그렸다. 모서리 번호는 1 왼쪽 위, 2 오른쪽 위, 3 오른쪽 아래, 4 왼쪽 아래다.
이 사각형을 점검하고 고쳐라.
- 사각형이 창문, 출입구, 배관, 간판, 다른 건물, 하늘에 걸치면 그만큼 안으로 줄인다.
- 빈 벽이 사각형 바깥으로 더 남아 있으면 벽 가장자리 가까이까지 넓힌다 (가장자리에서 조금 띄운다).
- 위아래 변은 그 벽의 줄눈, 처마, 창 줄과 같은 기울기여야 한다. 좌우 변은 벽의 수직선을 따른다.
- 이미 잘 맞으면 그대로 돌려준다.
corners 는 고친 네 모서리 [x, y] 이고, 사진 폭과 높이에 대한 비율(0~1)이다. 순서는 1, 2, 3, 4 그대로다.`,
        "record_fix",
        { type: "object", properties: { corners: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 }, minItems: 4, maxItems: 4 }, ok: { type: "boolean" } }, required: ["corners", "ok"] },
      );
      const c2 = fix?.corners;
      const area = (q: number[][]) => Math.abs(q.reduce((a, p, i) => a + p[0] * q[(i + 1) % 4][1] - q[(i + 1) % 4][0] * p[1], 0)) / 2;
      // 터무니없이 작아지거나 뒤집힌 답은 버린다
      if (Array.isArray(c2) && c2.length === 4 && c2.every((p) => Array.isArray(p) && p.length >= 2 && p.every((v) => typeof v === "number")) && area(c2) > area(r.corners) * 0.4 && c2[0][0] < c2[1][0] && c2[0][1] < c2[3][1]) {
        const k = Math.sqrt(area(c2) / area(r.corners));
        r.zone_width_m *= k;
        r.zone_height_m *= k;
        r.corners = c2;
      }
    }
  } catch (e) {
    console.error("[ai] refine", (e as Error).message);
  }
  const round = (v: number) => Math.round(Number(v) * 10) / 10;
  // 벽 높이를 구역 높이로 잘못 적는 경우가 있어서, 층수로 본 높이보다 턱없이 낮으면 층수 기준으로 바로잡는다
  const floors = Math.max(1, Math.round(r.floors) || hint.floors || 1);
  if (r.wall_height_m < floors * 2.4) r.wall_height_m = floors * 3.2;
  if (r.wall_width_m < r.zone_width_m) r.wall_width_m = r.zone_width_m / 0.8;
  return {
    quad: r.corners.map((p) => [Number(clamp01(p[0]).toFixed(4)), Number(clamp01(p[1]).toFixed(4))] as [number, number]),
    wallWidthM: round(r.wall_width_m), wallHeightM: round(r.wall_height_m), zoneWidthM: round(r.zone_width_m), zoneHeightM: round(r.zone_height_m),
    floors, note: String(r.note).slice(0, 200),
  };
}

export type AiReview = { color: number; scale: number; alignment: number; density: number; context: number; total: number; required: boolean; note: string; source: "ai" | "rule" };

/** 광고가 벽에 걸린 모습을 합성해서 다섯 항목을 채점한다 */
export async function scoreHarmony(composite: Buffer, ad: Buffer): Promise<AiReview | null> {
  const r = await ask<Record<string, number | boolean | string>>(
    [composite, ad],
    `첫 사진은 건물 벽에 광고를 걸었을 때의 모습이고, 둘째 사진은 광고 시안이다.
이 광고가 건물과 거리에 어울리는지 다섯 항목을 1~5점으로 채점하라 (5가 가장 좋다).
${HARMONY_ITEMS.map((i) => `- ${i.key}: ${i.label}. ${i.hint}`).join("\n")}
required 는 광고가 건물 자체 간판으로 오해되지 않고, 하나의 광고판 틀 안에 들어가는 시안이면 true 다. 위치 문구나 QR 코드는 없어도 된다.
note 에는 가장 아쉬운 점과 고칠 방법을 한국어 한 문장으로 적는다. 엄격하게 채점한다. 원색 세일 전단처럼 건물을 가리는 광고는 낮게 준다.`,
    "record_harmony",
    {
      type: "object",
      properties: { ...Object.fromEntries(HARMONY_ITEMS.map((i) => [i.key, { type: "integer", minimum: 1, maximum: 5 }])), required: { type: "boolean" }, note: { type: "string" } },
      required: [...HARMONY_ITEMS.map((i) => i.key), "required", "note"],
    },
  );
  if (!r) return null;
  const s = Object.fromEntries(HARMONY_ITEMS.map((i) => [i.key, Math.min(5, Math.max(1, Math.round(Number(r[i.key]) || 3)))])) as Pick<AiReview, "color" | "scale" | "alignment" | "density" | "context">;
  return { ...s, total: Object.values(s).reduce((a, v) => a + v, 0) * 4, required: Boolean(r.required), note: String(r.note ?? "").slice(0, 200), source: "ai" };
}

/** 광고를 벽 구역에 얹은 그림 (채점용). 구역을 감싸는 네모에 그대로 붙인다. */
export async function composeOnWall(photo: Buffer, ad: Buffer, corners: [number, number][], photoW: number, photoH: number) {
  const xs = corners.map((p) => p[0] * photoW), ys = corners.map((p) => p[1] * photoH);
  const left = Math.max(0, Math.round(Math.min(...xs))), top = Math.max(0, Math.round(Math.min(...ys)));
  const width = Math.max(8, Math.min(photoW - left, Math.round(Math.max(...xs)) - left)), height = Math.max(8, Math.min(photoH - top, Math.round(Math.max(...ys)) - top));
  const patch = await sharp(ad).resize(width, height, { fit: "fill" }).toBuffer();
  return sharp(photo).composite([{ input: patch, left, top }]).jpeg({ quality: 85 }).toBuffer();
}

/** 광고 색을 벽 색 쪽으로 눌러서 고친 시안을 만든다 (채도를 낮추고 벽 색을 엷게 덮는다) */
export async function reviseToWall(ad: Buffer, wallTone: string) {
  const n = parseInt(wallTone.replace("#", ""), 16);
  const meta = await sharp(ad).metadata();
  const overlay = await sharp({ create: { width: meta.width!, height: meta.height!, channels: 4, background: { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, alpha: 0.34 } } }).png().toBuffer();
  return sharp(ad).modulate({ saturation: 0.45, brightness: 1.04 }).composite([{ input: overlay, blend: "over" }]).jpeg({ quality: 90 }).toBuffer();
}
