import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "VBT 풀업 지원" };
export default function Support() {
  return <main className="min-h-screen px-6 py-24"><article className="max-w-2xl mx-auto space-y-6 text-sm leading-relaxed" style={{color:"var(--c-body)"}}>
    <h1 className="text-3xl font-semibold" style={{color:"var(--c-title)"}}>VBT 풀업 지원</h1>
    <p>iPhone을 철봉 앞이나 뒤에 세로로 고정하고 추가 중량을 정한 뒤 시작을 누르세요. 준비 시간이 끝나면 매 반복의 평균 상승 속도를 소리로 알려 주고, 정한 손실률에 이르면 알림이 울립니다.</p>
    <p>측정이 되지 않으면 양 어깨, 양쪽 골반, 양 손목이 모두 화면에 보이는지, 카메라가 수평을 향하는지 확인해 주세요. 세트 도중 폰이 움직이면 다시 거치한 뒤 새 세트로 재는 것이 정확합니다.</p>
    <p><a className="underline" href="https://github.com/sunpark20/errorreport/issues/new?template=vbt-bug.yml&version=unknown&build=unknown&os=unknown&device=unknown&diagnostics=unknown">오류 신고</a> · 공개 이슈이므로 개인정보를 포함하지 마세요.</p>
    <Link className="underline" href="/privacy/vbt">개인정보처리방침</Link>
  </article></main>;
}
