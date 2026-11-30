# 미리 만든 사진

`npx tsx --env-file=.env scripts/render-gemini.ts` 로 "같은 건물에 광고판을 건" 사진을 만들어 여기에 둔다. Gemini 이미지 모델이 벽 사진과 광고 파일을 받아 실제로 걸린 모습으로 다시 그린다. (키 없이 만들 때는 `python3 scripts/render.py` 로 합성한다.)
파일 이름이 `벽사진이름__광고파일이름.jpg` 이면 그 벽과 그 광고의 조합에서 이 사진이 대신 보인다.

예: `hongdae-main__haeum-winter.jpg` 는 `public/walls/hongdae-main.jpg` 벽에 `haeum-winter.*` 광고를 걸었을 때 쓴다.

없는 조합은 화면에서 실시간으로 겹쳐 그린다.
