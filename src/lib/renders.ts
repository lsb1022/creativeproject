import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";

const key = (s: string) => path.basename(s).replace(/\.[^.]+$/, "");

/**
 * 이 벽과 이 광고의 조합으로 미리 만들어 둔 사진이 있으면 그 주소를 준다.
 * public/renders/벽사진이름__광고파일이름.jpg 를 찾는다. 광고는 원래 파일 이름으로 맞춘다.
 */
export function renderFor(wallPhotoUrl: string, adFileName: string) {
  const name = `${key(wallPhotoUrl)}__${key(adFileName)}.jpg`;
  return existsSync(path.join(process.cwd(), "public", "renders", name)) ? `/renders/${name}` : null;
}
