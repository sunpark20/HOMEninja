import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "동전·던지기 개인정보처리방침", description: "동전·던지기(Flip·coin) 앱 개인정보처리방침" };
export default function Privacy() {
  return <main className="min-h-screen px-6 py-24"><article className="max-w-2xl mx-auto space-y-6 text-sm leading-relaxed" style={{color:"var(--c-body)"}}>
    <h1 className="text-3xl font-semibold" style={{color:"var(--c-title)"}}>동전·던지기 개인정보처리방침<span className="block text-xl font-normal mt-1" style={{color:"var(--c-dim)"}}>Flip·coin Privacy Policy</span></h1>
    <p>동전·던지기는 개인정보를 수집하지 않습니다. 계정, 광고, 분석 도구, 원격 서버를 사용하지 않으며 네트워크 요청을 보내지 않습니다.</p>
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>기기 내 저장</h2><p>동전 앞뒷면에 적은 문구는 기기 안에만 저장되며, 앱을 삭제하면 함께 제거됩니다.</p>
    <p>오류 신고는 공개 GitHub 이슈로 연결됩니다. 개인정보를 포함하지 않도록 확인해 주세요. 개인정보 문의: <a className="underline" href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a></p>
    <p>시행일: 2026년 12월 1일</p>
    <div style={{borderTop:"1px solid var(--c-divider)"}} />
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>English</h2>
    <p>Flip·coin does not collect personal information. It uses no accounts, ads, analytics, or remote servers, and makes no network requests.</p>
    <p>The words you write on the two sides of the coin are stored only on your device and are removed when the app is deleted.</p>
    <p>Privacy contact: <a className="underline" href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a></p>
    <p>Effective date: December 1, 2026</p>
    <Link href="/support/coinflip" className="underline">지원 페이지 / Support</Link>
  </article></main>;
}
