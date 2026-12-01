# 다음 세션 핸드오프

> 갱신: 2026-12-01

## 현재 상태

홈은 Claude Design 시안(`Homepage.dc.html`)대로 단순화된 앱 목록이다
(`components/Home.tsx`). 마을 기능·TMT·`/api/tmt`는 제거되었다. 후원·사용 내역은
`data/support.ts`가 비어 있어 빈 상태 문구만 보인다.

## 남은 일

- `data/support.ts`의 `supportLinks`(Fairy, Buy me a coffee URL)와 실제 내역을 채운다.
- eatwater 1.5가 출시되면 privacy/terms의 Apple 건강 조항에 가져오기(읽기)를 반영한다.
  배포 중인 1.4는 쓰기 전용이고 스토어 이름도 아직 `물을 마시는 새`다.
- ytdi는 `0.shipping`에서 빠져 목록에서 제외했다. privacy/support 링크는
  `data/unlisted-apps.ts`로 유지한다.
- Apple Watch 필터는 레지스트리에 watch 정보가 없어 넣지 않았다.
- 375/768/1440px 시각 확인은 아직 하지 않았다.

## 검증 명령

```bash
npm run lint
npm run build
npm run test
```
