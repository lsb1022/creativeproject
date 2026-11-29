# 미리 만든 사진

`python3 scripts/render.py` 로 "같은 건물에 광고판을 건" 사진을 만들어 여기에 둔다. 사진의 빛과 거칠기를 광고에 입히고, 벽 앞의 전선과 나뭇가지는 광고 위로 다시 올린다.
파일 이름이 `벽사진이름__광고파일이름.jpg` 이면 그 벽과 그 광고의 조합에서 이 사진이 대신 보인다.

예: `hongdae-main__haeum-winter.jpg` 는 `public/walls/hongdae-main.jpg` 벽에 `haeum-winter.*` 광고를 걸었을 때 쓴다.

없는 조합은 화면에서 실시간으로 겹쳐 그린다.
