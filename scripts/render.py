"""벽 사진에 광고판을 건 사진을 만든다. public/renders/벽__광고.jpg 로 저장한다.

화면에서 겹쳐 그리는 것보다 자연스럽게 보이도록, 사진의 빛과 거칠기를 광고에 입히고
벽 앞을 지나는 전선과 나뭇가지는 광고 위로 다시 올린다.
쓰는 법: python3 scripts/render.py
"""
import json, math, os, sys
import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AREA_M = 60  # 중형

# 벽 사진, 광고 구역 네 모서리(사진 비율), 구역 크기(m), 벽 높이(m). scripts/seed.ts 와 같은 값이다.
WALLS = {
    "hongdae-main": ([[0.304, 0.059], [0.608, 0.163], [0.608, 0.449], [0.304, 0.391]], 12.8, 8.8, 21),
    "hongdae-cross": ([[0.36, 0.059], [0.608, 0.059], [0.608, 0.43], [0.36, 0.43]], 14, 14, 30),
    "yeonnam-brick": ([[0.577, 0.078], [0.816, 0.137], [0.816, 0.469], [0.577, 0.469]], 6, 6.1, 14),
    "hapjeong-concrete": ([[0.503, 0.052], [0.707, 0.052], [0.707, 0.469], [0.503, 0.469]], 7.3, 10, 21),
}
ADS = ["haeum-winter", "haeum-sale"]


def lum(img):
    return img @ np.array([0.114, 0.587, 0.299], np.float32)


def render(wall_key, ad_key, wall_h=None, scale=2):
    quad, zw, zh, wh0 = WALLS[wall_key]
    wall_h = wall_h or wh0
    photo = cv2.imread(f"{ROOT}/public/walls/{wall_key}.jpg").astype(np.float32) / 255
    photo = cv2.resize(photo, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    H, W = photo.shape[:2]
    ad = cv2.imread(f"{ROOT}/public/samples/{ad_key}.jpg").astype(np.float32) / 255
    ah, aw = ad.shape[:2]

    # 광고 크기: 앱의 adSize 와 같은 규칙
    aspect = aw / ah
    w = math.sqrt(AREA_M * aspect); h = w / aspect
    max_h = min(zh, wall_h / 2) if wall_h else zh
    k = min(1, zw / w, max_h / h)
    fw, fh = w * k / zw, h * k / zh
    u0, v0 = (1 - fw) / 2, (1 - fh) / 2

    zone = np.float32([[x * W, y * H] for x, y in quad])
    Hz = cv2.getPerspectiveTransform(np.float32([[0, 0], [1, 0], [1, 1], [0, 1]]), zone)
    corners = cv2.perspectiveTransform(np.float32([[[u0, v0], [u0 + fw, v0], [u0 + fw, v0 + fh], [u0, v0 + fh]]]), Hz)[0]

    # 광고판: 얇은 어두운 틀을 두른다
    fr = max(6, int(aw * 0.012))
    panel = cv2.copyMakeBorder(ad, fr, fr, fr, fr, cv2.BORDER_CONSTANT, value=(0.13, 0.12, 0.11))
    ph, pw = panel.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [pw, 0], [pw, ph], [0, ph]]), corners)
    warped = cv2.warpPerspective(panel, M, (W, H), flags=cv2.INTER_AREA)
    mask = cv2.warpPerspective(np.ones((ph, pw), np.float32), M, (W, H), flags=cv2.INTER_LINEAR)
    mask = cv2.GaussianBlur(mask, (0, 0), 0.8 * scale / 2)

    L = lum(photo)
    region = mask > 0.5
    # 1) 장면 밝기에 맞춘다: 인쇄물의 흰색이 벽의 밝은 곳보다 밝지 않게
    wall_hi = float(np.percentile(L[region], 90))
    sky = float(np.percentile(L, 99))
    gain = min(1.0, (wall_hi * 0.55 + sky * 0.45) / 0.93)
    g = lum(warped)[..., None]
    warped = (g + (warped - g) * 0.9) * gain
    # 주변 빛 색을 조금 섞는다
    amb = photo[region].mean(0); amb = amb / amb.mean()
    warped = warped * (1 + (amb - 1) * 0.5)
    # 2) 벽에 드리운 큰 그늘과 밝기 차이를 따라간다
    big = cv2.GaussianBlur(L, (0, 0), 28 * scale)
    shade = big / max(1e-4, float(big[region].mean()))
    warped = warped * (1 + (shade[..., None] - 1) * 0.6)
    # 위쪽이 조금 더 밝게: 하늘빛
    ys = np.linspace(1.03, 0.97, H, dtype=np.float32)[:, None, None]
    y0, y1 = corners[:, 1].min(), corners[:, 1].max()
    grad = np.clip(1.03 - 0.06 * (np.arange(H, dtype=np.float32) - y0) / max(1, y1 - y0), 0.97, 1.03)[:, None, None]
    warped = warped * grad
    # 3) 사진의 선명도와 거칠기에 맞춘다
    warped = cv2.GaussianBlur(warped, (0, 0), 0.55 * scale)
    rng = np.random.default_rng(7)
    resid = photo - cv2.GaussianBlur(photo, (0, 0), 1.5 * scale)
    sigma = float(np.clip(resid[region].std(), 0.006, 0.03))
    noise = cv2.GaussianBlur(rng.normal(0, sigma * 0.9, (H, W, 1)).astype(np.float32), (0, 0), 0.5 * scale)[..., None]
    warped = np.clip(warped + noise, 0, 1)

    # 4) 광고판이 벽에서 살짝 떠서 생기는 그림자
    off = max(2, int(0.006 * (corners[1][0] - corners[0][0]) + scale))
    sh = np.roll(np.roll(mask, off * 2, 0), off, 1)
    sh = cv2.GaussianBlur(sh, (0, 0), 2.2 * scale) * (1 - mask)
    out = photo * (1 - 0.42 * sh[..., None])
    out = out * (1 - mask[..., None]) + warped * mask[..., None]

    # 5) 벽 앞에 있는 것(전선, 나뭇가지, 기둥)은 광고 위로 다시 올린다
    med = cv2.GaussianBlur(L, (0, 0), 9 * scale)
    ratio = L / np.maximum(med, 1e-4)
    occ = np.clip((0.72 - ratio) / 0.12, 0, 1)
    occ = cv2.GaussianBlur(occ, (0, 0), 0.6 * scale)
    occ = np.clip(occ * 1.25, 0, 1) * mask
    out = out * (1 - occ[..., None]) + photo * occ[..., None]

    out = cv2.resize(out, (W // scale, H // scale), interpolation=cv2.INTER_AREA)
    os.makedirs(f"{ROOT}/public/renders", exist_ok=True)
    path = f"{ROOT}/public/renders/{wall_key}__{ad_key}.jpg"
    cv2.imwrite(path, np.clip(out * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
    return path


if __name__ == "__main__":
    heights = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    for wk in WALLS:
        for ak in ADS:
            print(render(wk, ak, heights.get(wk)))
