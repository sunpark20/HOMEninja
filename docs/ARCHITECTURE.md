# 아키텍처

```
app/[locale]/[[...slug]]/page.tsx   # "/" → Home, 나머지는 법적 페이지
app/[locale]/layout.tsx             # html lang, 메타데이터
app/globals.css                     # 토큰, 법적/about 규칙, 홈 .h-* 규칙
components/
├── Home.tsx                        # Server: 헤더·앱·후원·사용 조립
├── AppList.tsx                     # Server: Mac/iPhone/개인용 이름 목록
├── Reviews.tsx                     # Client: 리뷰 창, 크게 보기, 관리자 답글 칸(iframe)
├── SupportSection.tsx              # Server: SupportSection, SpendSection
└── LocalizedLegalPage.tsx          # 법적 페이지
data/
├── apps.generated.ts               # sync-apps.mjs 산출물(직접 편집 금지)
├── apps.ts                         # 레지스트리 조회 계층
├── get-reviews.ts                  # 리뷰 조회(10분마다), 빌드 때 못 받으면 reviews.snapshot.json
├── reviews.ts                      # 리뷰 형식과 주소
└── support.ts                      # 후원·사용 내역, 후원 링크
i18n/                               # ko/en 사전 (HomeDictionary)
```

## 데이터 흐름

```
0.shipping/*/shipping.yml → scripts/sync-apps.mjs → data/apps.generated.ts
                                                        └─ data/apps.ts → Home → AppList
data/support.ts → SupportSection / SpendSection
asc-reviews(Cloudflare) /public/reviews.json → data/get-reviews.ts → Home → Reviews
```

공개 정보는 정적 HTML로 포함된다. 홈은 10분마다 다시 만들고, 리뷰를 받지 못하면 마지막 페이지를 계속 준다.
