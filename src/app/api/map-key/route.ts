import { connection } from "next/server";

/** 카카오 지도 JavaScript 키. 브라우저에서 쓰는 공개 키라서 그대로 내려준다. 없으면 기본 지도(OpenStreetMap)를 쓴다. */
export async function GET() {
  await connection();
  return Response.json({ key: process.env.KAKAO_MAP_KEY ?? null });
}
