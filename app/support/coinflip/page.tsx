import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "동전·던지기 지원", description: "동전·던지기(Flip·coin) 앱 지원 및 문의" };
export default function Support() {
  return <main className="min-h-screen px-6 py-24"><article className="max-w-2xl mx-auto space-y-6 text-sm leading-relaxed" style={{color:"var(--c-body)"}}>
    <h1 className="text-3xl font-semibold" style={{color:"var(--c-title)"}}>동전·던지기 지원<span className="block text-xl font-normal mt-1" style={{color:"var(--c-dim)"}}>Flip·coin Support</span></h1>
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>사용법</h2>
    <p>캐릭터의 손을 눌러 동전을 준비합니다. 위로 쓸어올려 튕기고, 내려오는 동전에 맞춰 화면을 눌러 손등으로 받으세요. 덮은 손을 옆으로 밀면 결과가 보입니다. 캐릭터의 얼굴을 누르면 동전 앞뒷면에 선택지를 적을 수 있습니다.</p>
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>How to use</h2>
    <p>Tap the character’s hand to get the coin ready. Swipe up to flip it, then tap in time to catch it on the back of the hand. Slide the covering hand aside to see the result. Tap the character’s face to write a choice on each side of the coin.</p>
    <p><a className="underline" href="https://github.com/sunpark20/errorreport/issues/new?template=coinflip-bug.yml&version=unknown&build=unknown&os=unknown&device=unknown&diagnostics=unknown">오류 신고 / Report a problem</a> · 공개 이슈이므로 개인정보를 포함하지 마세요. Issues are public, so please leave out personal information.</p>
    <Link className="underline" href="/privacy/coinflip">개인정보처리방침 / Privacy Policy</Link>
  </article></main>;
}
