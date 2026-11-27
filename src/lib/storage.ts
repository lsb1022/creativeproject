import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * 올린 파일 저장소. 지금은 서버 디스크(storage/uploads)에 두고 /api/files 로 내보낸다.
 * 운영에서는 이 파일만 S3 같은 객체 저장소로 바꾸면 된다.
 */
export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export type StoredImage = { url: string; name: string; width: number; height: number; toneHex: string };

export async function imageMeta(buf: Buffer) {
  const meta = await sharp(buf).metadata();
  const { data } = await sharp(buf).resize(1, 1, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const toneHex = "#" + [data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  return { width: meta.width ?? 0, height: meta.height ?? 0, toneHex };
}

export async function saveImage(file: File): Promise<StoredImage> {
  if (!ALLOWED.has(file.type)) throw new Error("JPG, PNG, WEBP 파일만 올릴 수 있어요.");
  if (file.size > MAX_BYTES) throw new Error("50MB까지 올릴 수 있어요.");
  const buf = Buffer.from(await file.arrayBuffer());
  const meta = await imageMeta(buf);
  if (!meta.width || !meta.height) throw new Error("이미지를 읽지 못했어요.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const name = `${crypto.randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return { url: `/api/files/${name}`, name: file.name, ...meta };
}

/** 서버에서 만든 이미지를 저장한다 */
export async function saveBuffer(buf: Buffer, ext: "jpg" | "png" = "jpg") {
  const name = `${crypto.randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return `/api/files/${name}`;
}
