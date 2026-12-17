# potential-labs.com

회사 홈페이지. GitHub Pages가 `main` 브랜치의 루트를 그대로 서비스한다(빌드 없음).

- 페이지: `<주소>.html` (`/homekr` → `homekr.html`). 2026-12-17에 Figma Sites 게시본에서 옮겼다.
- 홈과 AI 윤리 페이지(한국어 · 영문 4개): 스타일은 `assets/main.css`, 디자인 기준은 `DESIGN.md`. 문구는 한 곳만 고치면 된다.
- 홈의 움직이는 장면(한국어 · 영문 공통): 스타일은 `assets/drop.css`, 앞부분(물방울, 비전 · 미션, 제품, 플라이휠)은 `assets/drop.js`, 연혁부터 Why We Exist까지는 `assets/flow.js`, 3D 로고 플라스크는 `assets/flask.js`. 이 스크립트가 안 돌거나 "동작 줄이기"를 켠 기기에서는 정지 화면이 보인다.
- 연혁에 새 달을 넣을 때는 `homekr.html`과 `index.html`을 함께 고친다.
- 블로그 등 나머지 페이지: Figma 마크업 그대로다. 화면 폭별 마크업이 한 파일에 따로 있으니 같은 문장을 모두 찾아 바꾼다. 추가 스타일은 `assets/site.css`.
- 모바일 메뉴: `assets/site.js` (모든 페이지 공통)
- `.nojekyll`과 `CNAME`은 지우지 않는다.
