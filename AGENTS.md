# HOMEninja (닌자거북의홈)

게시판에서 온 방문자가 앱을 빠르게 이해하고 자기 플랫폼의 다운로드 링크와 GitHub
신고 링크를 찾는 공개 앱 카탈로그. Next.js 15 App Router, TypeScript strict,
Tailwind CSS v4. 헤더와 단일 컬럼 점 목록(앱 → 후원 현황 → 사용 내역), 화면 아래의 리뷰 창으로 구성한다.

## 데이터

- 앱 사실 데이터는 `/Users/sunguk/0.code/0.shipping/*/shipping.yml` →
  `scripts/sync-apps.mjs` → `data/apps.generated.ts` 한 경로로만 온다. 생성 파일은 직접
  편집하지 않고, 조회는 `data/apps.ts`로 한다.
- 다운로드 링크를 임의로 복제하지 않는다.
- 후원·사용 내역은 `data/support.ts`가 유일한 원천이다. 실제 내역이 없으면 빈 배열로 두고
  빈 상태 문구만 보여준다. 가짜 금액·이름을 넣지 않는다.
- App Store 리뷰는 `asc-reviews`(Cloudflare Worker)의 공개 주소에서만 온다(`data/get-reviews.ts`, ADR-025). 작성자 별명은 받지도
  보여주지도 않는다. 배포할 때 쓸 사본은 `node scripts/sync-reviews.mjs`로 받는다.

## 불변 규칙

- Server Component를 사용한다. 홈의 Client Component는 `Reviews`와 `SupportDrawer`뿐이다.
- 모든 공개 라우트는 정적이다. 홈만 10분마다 다시 만든다. 운영 API는 고양이 행성의 `/api/planet/*`뿐이다(ADR-023).
- 방문자 정보를 수집하지 않는다. 계정, 서버 전송, localStorage 저장이 없다. 고양이 행성에
  고양이를 만든 후원자의 자료만 예외다.
- 리뷰 답글을 등록하는 코드와 권한을 이 저장소에 두지 않는다. 답글 칸은 `reviews.ninjaturtle.win`의 iframe이고, 방문자의
  브라우저는 그 주소에 요청하지 않는다.
- 이메일 신고 경로와 `mailto:`를 만들지 않는다. 신고는 레지스트리에서 파생한 GitHub Issue
  Form 링크만 쓴다. 법적 페이지(privacy/support)에 필요한 연락처만 예외다.
- 새 의존성과 외부 런타임 요청(CDN, Iconify, jsDelivr, 외부 폰트), GSAP, Three.js를 추가하지
  않는다(`lib/planet`의 Apple 결제 검증 라이브러리와 저장소는 예외). 웹폰트 없이 system-ui를 쓴다.

## 화면

UI를 바꾸기 전에 `docs/UI_GUIDE.md`를 읽는다.

- Mac / iPhone 그룹으로 나누고, 스토어 밖에서 나누는 앱은 기기와 상관없이 맨 아래 `개인용`에 모은다.
  미출시 앱도 처음부터 보여준다(`예정`). 퇴역(retired)
  앱은 뺀다. 목록은 키보드로 접근 가능해야 한다.
- 앱 목록에는 이름과 언어 국기만 둔다. 설명·앱별 신고/privacy/support 링크, 다운로드·후원 수치는 두지 않는다.
- 국기는 앱 화면이 지원하는 언어다(스토어 문안 언어가 아니다). `shipping.yml`의 `app.languages`에서 온다.
  순서는 `data/languages.json`이 유일한 원천이고 앞 여섯 자리(App Store 상위 다섯 언어와 한국어)는 모든
  앱에서 고정이다. 없는 언어는 빈칸으로 둔다.
- 홈은 그 여섯 언어로만 번역한다. 더 늘리지 않는다. 법적 페이지는 한국어와 영어만 둔다.
  첫 화면의 언어는 접속한 나라로 정하고(`i18n/country.ts`), 모르는 나라는 영어다.
- 흰 배경(`oklch(0.995 0 0)`), 파란 굵은 링크, 최대 폭 640px 단일 컬럼.
  홈 스타일은 `app/globals.css`의 `.h-*`만 쓰고 법적·about 페이지 규칙은 그대로 둔다.
- 색상은 OKLCH 토큰을 쓰고 순수 `#000`/`#fff`를 쓰지 않는다. 모션은 리뷰 창과 후원 서랍에만 쓰고,
  `prefers-reduced-motion`이면 끈다.
  고양이 행성(`public/planet`)은 별도 디자인이라 이 절의 규칙을 따르지 않는다.
- 모바일 먼저 설계하고 320px 이상에서 가로 스크롤이 없어야 한다.
- 금지: `background-clip: text` 그라디언트 텍스트, 1px 초과 좌우 컬러 스트라이프,
  `backdrop-filter` 유리 효과, 네온 글로우, 보라·인디고·시안 클리셰 그라디언트, 흐린 배경
  오브, 카드 안 카드, 의미 없는 장식 반복.

## 검증

`npm run lint`, `npm run build`, `npm run test`를 모두 통과시킨다. 광범위한 UI 변경은 375px,
768px, 1440px에서 렌더와 가로 스크롤을 확인한다.

커밋은 conventional commits(`feat:`, `fix:`, `docs:`, `refactor:`)를 쓴다.

요구사항 `docs/PRD.md` · 구조 `docs/ARCHITECTURE.md` · 결정 `docs/ADR.md`
