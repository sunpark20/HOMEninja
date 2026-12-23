import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "AirMouse 개인정보처리방침", description: "AirMouse 앱 개인정보처리방침" };
export default function Privacy() {
  return <main className="min-h-screen px-6 py-24"><article className="max-w-2xl mx-auto space-y-6 text-sm leading-relaxed" style={{color:"var(--c-body)"}}>
    <h1 className="text-3xl font-semibold" style={{color:"var(--c-title)"}}>AirMouse 개인정보처리방침<span className="block text-xl font-normal mt-1" style={{color:"var(--c-dim)"}}>AirMouse Privacy Policy</span></h1>
    <p>AirMouse는 개인정보를 수집하지 않습니다. 계정, 광고 식별자, 분석 도구, 원격 서버를 사용하지 않으며 네트워크 요청을 보내지 않습니다.</p>
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>카메라</h2><p>카메라 영상은 Mac 안에서만 처리합니다. 손 추적은 앱에 포함된 MediaPipe 기반 Core ML 모델로 하며, 모델을 읽지 못하면 Apple Vision을 대신 사용합니다. 연습 화면의 자세 확인과 머리 가이드 잡기에서는 Apple Vision으로 얼굴 위치를 찾습니다. 영상은 저장하지 않으며, 영상과 손·얼굴 위치를 기기 밖으로 보내지 않습니다. 사용자가 손 가이드나 머리 가이드를 잡으면 그때의 위치와 크기만 Mac에 설정값으로 저장합니다.</p>
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>손쉬운 사용 권한</h2><p>사용자의 손 동작에 따라 커서를 움직이고 클릭·우클릭하기 위해 이벤트 보내기(PostEvent) 권한만 사용합니다. 키보드 입력이나 다른 앱의 내용은 읽거나 기록하지 않습니다.</p>
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>기기 내 설정</h2><p>감도, 클릭 소리, 언어, 창과 모니터 선택, 손·머리 가이드의 위치와 크기 같은 설정은 Mac의 앱 샌드박스 안 UserDefaults에만 저장됩니다.</p>
    <p>오류 신고는 공개 GitHub 이슈로 연결됩니다. 개인정보를 포함하지 않도록 확인해 주세요. 개인정보 문의: <a className="underline" href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a></p>
    <p>시행일: 2026년 12월 23일</p>
    <div style={{borderTop:"1px solid var(--c-divider)"}} />
    <h2 className="text-lg font-medium" style={{color:"var(--c-heading)"}}>English</h2>
    <p>AirMouse does not collect personal information. It uses no accounts, advertising identifiers, analytics, or remote servers, and makes no network requests.</p>
    <p>Camera frames are processed only on your Mac. Hand tracking uses a MediaPipe-based Core ML model bundled with the app, with Apple Vision as a fallback if the model cannot be loaded. During the practice posture check and when you set the head guide, Apple Vision locates your face. Video is never stored, and neither video nor hand or face positions are sent off the device. If you set the hand or head guide, only its position and size are saved on your Mac as settings. The Accessibility (PostEvent) permission is used only to move the cursor and click as your hand directs; no keyboard input or other app content is read or recorded. Settings, including sensitivity, sounds, language, window and display choices, and the position and size of the hand and head guides, are stored only locally in the app&apos;s sandbox.</p>
    <p>Effective date: December 23, 2026</p>
    <Link href="/support/airmouse" className="underline">지원 페이지 / Support</Link>
  </article></main>;
}
