import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "VBT 풀업 개인정보처리방침" };
export default function Privacy() {
  return <main className="min-h-screen px-6 py-24"><article className="max-w-2xl mx-auto space-y-6 text-sm leading-relaxed" style={{color:"var(--c-body)"}}>
    <h1 className="text-3xl font-semibold" style={{color:"var(--c-title)"}}>VBT 풀업 개인정보처리방침</h1>
    <p>VBT 풀업은 회원가입, 광고, 제3자 분석 도구를 사용하지 않으며 측정 영상과 기록을 외부 서버로 보내지 않습니다.</p>
    <h2 className="text-lg font-medium">카메라와 동작 센서</h2><p>카메라 영상은 기기 안에서 골격을 인식해 골반의 상승 거리와 속도를 재는 데만 사용합니다. 동작 센서는 촬영 중 폰 거치가 움직였는지 확인하는 데 사용합니다.</p>
    <h2 className="text-lg font-medium">마이크와 사진</h2><p>세트 영상 저장을 켠 경우에만 영상에 현장 소리를 함께 녹음합니다. 사진 보관함에는 사용자가 저장 버튼을 누른 영상만 추가하며, 보관함의 다른 사진은 읽지 않습니다.</p>
    <h2 className="text-lg font-medium">저장과 삭제</h2><p>세트 기록, 영상, 골격 기록은 기기에만 저장됩니다. 앱에서 세트를 삭제할 수 있고, 앱을 삭제하면 기기에 저장된 데이터도 함께 제거됩니다.</p>
    <p>오류 신고는 공개 GitHub 이슈로 연결됩니다. 개인정보를 포함하지 않도록 확인해 주세요. 개인정보 문의: <a className="underline" href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a></p>
    <p>시행일: 2026년 12월 5일</p><Link href="/support/vbt" className="underline">지원 페이지</Link>
  </article></main>;
}
