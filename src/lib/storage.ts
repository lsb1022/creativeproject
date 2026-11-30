import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { files } from "@/db/schema";
import sharp from "sharp";

/**
 * 올린 파일 저장소. DB 의 files 표에 두고 /api/files 로 내보낸다.
 * DB 를 외부(Turso)에 두면 서버가 다시 켜져도 사진이 남는다.
 */
const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export type StoredImage = { url: string; name: string; width: number; height: number; toneHex: string };

export async function imageMeta(buf: Buffer) {
  const meta = await sharp(buf).metadata();
  const { data } = await sharp(buf).resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const toneHex = "#" + [data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  return { width: meta.width ?? 0, height: meta.height ?? 0, toneHex };
}

/** 너무 큰 사진은 긴 변 3200px 로 줄여서 둔다 (DB 한 줄이 지나치게 커지지 않게) */
const STORE_MAX_PX = 3200;
const STORE_MAX_BYTES = 4 * 1024 * 1024;

async function put(buf: Buffer, ext: string) {
  const name = `${crypto.randomUUID()}.${ext}`;
  await db.insert(files).values({ name, data: buf });
  return `/api/files/${name}`;
}

/** 저장해 둔 파일을 읽는다. 없으면 null */
export async function readStored(name: string) {
  const row = await db.query.files.findFirst({ where: eq(files.name, name) });
  return row ? Buffer.from(row.data) : null;
}

export async function saveImage(file: File): Promise<StoredImage> {
  if (!ALLOWED.has(file.type)) throw new Error("JPG, PNG, WEBP 파일만 올릴 수 있어요.");
  if (file.size > MAX_BYTES) throw new Error("50MB까지 올릴 수 있어요.");
  let buf: Buffer = Buffer.from(await file.arrayBuffer());
  let meta = await imageMeta(buf);
  if (!meta.width || !meta.height) throw new Error("이미지를 읽지 못했어요.");
  let ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  if (buf.length > STORE_MAX_BYTES || Math.max(meta.width, meta.height) > STORE_MAX_PX) {
    buf = await sharp(buf).rotate().resize(STORE_MAX_PX, STORE_MAX_PX, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer();
    meta = await imageMeta(buf);
    ext = "jpg";
  }
  return { url: await put(buf, ext), name: file.name, ...meta };
}

/** 서버에서 만든 이미지를 저장한다 */
export async function saveBuffer(buf: Buffer, ext: "jpg" | "png" = "jpg") {
  return put(buf, ext);
}
