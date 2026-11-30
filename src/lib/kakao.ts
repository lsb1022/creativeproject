/* eslint-disable @typescript-eslint/no-explicit-any */
/** 카카오 지도 SDK 를 한 번만 불러온다. 키가 없거나 불러오지 못하면 null 을 준다. */
let loading: Promise<any | null> | null = null;

export function loadKakao(): Promise<any | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  loading ??= (async () => {
    try {
      const { key } = await (await fetch("/api/map-key")).json();
      if (!key) return null;
      await new Promise<void>((ok, fail) => {
        const s = document.createElement("script");
        s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
        s.onload = () => ok();
        s.onerror = () => fail(new Error("kakao sdk"));
        document.head.appendChild(s);
      });
      const kakao = (window as any).kakao;
      // 본체 스크립트를 못 받으면 load 가 끝나지 않으므로, 8초를 넘기면 포기하고 기본 지도로 간다
      await new Promise<void>((ok, fail) => {
        const t = setTimeout(() => fail(new Error("kakao load timeout")), 8000);
        kakao.maps.load(() => { clearTimeout(t); ok(); });
      });
      return kakao;
    } catch {
      return null;
    }
  })();
  return loading;
}

/** 지도 확대 단계. OpenStreetMap 의 zoom 을 카카오의 level 로 바꾼다 (값이 클수록 넓게 보인다) */
export const kakaoLevel = (zoom: number) => Math.max(1, Math.min(14, 19 - zoom));
