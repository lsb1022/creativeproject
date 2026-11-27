/** 네 점을 잇는 투영 변환. 광고를 벽의 기울기에 맞춰 눕히는 데 쓴다. */
export type Pt = [number, number];

function adj(m: number[]) {
  return [
    m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
  ];
}
function mul(a: number[], b: number[]) {
  const c = Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) c[3 * i + j] += a[3 * i + k] * b[3 * k + j];
  return c;
}
function mulv(m: number[], v: number[]) {
  return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}
function basis(p: Pt[]) {
  const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const v = mulv(adj(m), [p[3][0], p[3][1], 1]);
  return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
/** src 네 점을 dst 네 점으로 보내는 3x3 행렬 */
export function homography(src: Pt[], dst: Pt[]) {
  return mul(basis(dst), adj(basis(src)));
}
export function project(h: number[], [x, y]: Pt): Pt {
  const v = mulv(h, [x, y, 1]);
  return [v[0] / v[2], v[1] / v[2]];
}
/** CSS matrix3d 문자열. 요소의 왼쪽 위를 원점으로 둔다. */
export function matrix3d(h: number[]) {
  const t = h.map((v) => v / h[8]);
  return `matrix3d(${[t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(",")})`;
}

const UNIT: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

/**
 * 벽 구역(quad, 사진 비율 좌표) 안에서 광고가 차지하는 네 모서리를 구한다.
 * fracW, fracH: 구역 폭과 높이에 대한 광고의 비율. posU, posV: 구역 안에서의 위치(0~1).
 */
export function adCorners(quad: Pt[], fracW: number, fracH: number, posU: number, posV: number): Pt[] {
  const h = homography(UNIT, quad);
  const u0 = (1 - fracW) * posU;
  const v0 = (1 - fracH) * posV;
  return ([[u0, v0], [u0 + fracW, v0], [u0 + fracW, v0 + fracH], [u0, v0 + fracH]] as Pt[]).map((p) => project(h, p));
}
