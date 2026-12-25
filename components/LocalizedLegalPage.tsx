import Link from "next/link";
import type { ReactNode } from "react";
import { appByID, type AppRegistryEntry } from "@/data/apps";
import { ytdi } from "@/data/unlisted-apps";
import { localePath, localizedAppName, type Locale } from "@/i18n";

type LegalSection = {
  title: string;
  paragraphs?: ReactNode[];
  bullets?: ReactNode[];
};

type LegalAction = {
  href: string;
  label: string;
  external?: boolean;
};

type LegalPageProps = {
  locale: Locale;
  routePath: string;
  title: string;
  subtitle?: string;
  sections: LegalSection[];
  actions?: LegalAction[];
  effectiveDate?: string;
};

type LegalLabels = {
  language: string;
  korean: string;
  english: string;
  home: string;
  privacy: string;
  support: string;
  terms: string;
  report: string;
};

const labels: Record<Locale, LegalLabels> = {
  ko: {
    language: "언어 선택",
    korean: "한글",
    english: "EN",
    home: "← 앱마을로 돌아가기",
    privacy: "개인정보처리방침",
    support: "지원",
    terms: "이용약관",
    report: "GitHub Issue Form",
  },
  en: {
    language: "Language",
    korean: "한글",
    english: "EN",
    home: "← Back to home",
    privacy: "Privacy policy",
    support: "Support",
    terms: "Terms",
    report: "GitHub Issue Form",
  },
};

function pick<T>(locale: Locale, korean: T, english: T) {
  return locale === "ko" ? korean : english;
}

function reportLink(app: { reporting: Pick<AppRegistryEntry["reporting"], "url"> }, text: string) {
  return <a href={app.reporting.url} rel="noreferrer" target="_blank">{text}</a>;
}

export function LocalizedLegalPage({ actions = [], effectiveDate, locale, routePath, sections, subtitle, title }: LegalPageProps) {
  const copy = labels[locale];
  const alternateLocale = locale === "ko" ? "en" : "ko";
  return (
    <main className="legal-page">
      <article className="legal-card" lang={locale}>
        <nav aria-label={copy.language} className="legal-language-switcher">
          <Link aria-current={locale === "ko" ? "page" : undefined} className={locale === "ko" ? "is-current" : ""} href={localePath("ko", routePath)} lang="ko">{copy.korean}</Link>
          <span aria-hidden="true">/</span>
          <Link aria-current={locale === "en" ? "page" : undefined} className={locale === "en" ? "is-current" : ""} href={localePath("en", routePath)} lang="en">{copy.english}</Link>
        </nav>
        <h1>{title}{subtitle && <span className="legal-subtitle">{subtitle}</span>}</h1>
        {sections.map((section, index) => (
          <section key={`${section.title}-${index}`}>
            <h2>{section.title}</h2>
            {section.paragraphs?.map((paragraph, paragraphIndex) => <p key={`${section.title}-p-${paragraphIndex}`}>{paragraph}</p>)}
            {section.bullets && <ul>{section.bullets.map((bullet, bulletIndex) => <li key={`${section.title}-b-${bulletIndex}`}>{bullet}</li>)}</ul>}
          </section>
        ))}
        {effectiveDate && <p className="legal-meta">{effectiveDate}</p>}
        <div className="legal-actions">
          <Link className="legal-back" href={localePath(locale)}>{copy.home}</Link>
          {actions.map((action) => action.external ? <a className="legal-back" href={action.href} key={action.href} rel="noreferrer" target="_blank">{action.label}</a> : <Link className="legal-back" href={action.href} key={action.href}>{action.label}</Link>)}
        </div>
        <div className="legal-related" aria-label={copy.language}>
          <Link href={localePath(locale, "/privacy")}>{copy.privacy}</Link>
          <span aria-hidden="true">·</span>
          <Link href={localePath(locale, "/support")}>{copy.support}</Link>
          <span aria-hidden="true">·</span>
          <Link href={localePath(locale, "/terms/eatwater")}>{copy.terms}</Link>
          <span className="sr-only">{alternateLocale}</span>
        </div>
      </article>
    </main>
  );
}

function homePrivacy(locale: Locale) {
  return {
    title: pick(locale, "개인정보처리방침", "Privacy Policy"),
    subtitle: pick(locale, "Privacy Policy", "HOMEninja and app privacy details"),
    effectiveDate: pick(locale, "시행일: 2026년 12월 24일", "Effective date: December 24, 2026"),
    sections: locale === "ko" ? [
      { title: "1. 수집하는 개인정보", paragraphs: ["본 서비스는 최소한의 개인정보만을 수집합니다. 수집 항목과 목적은 각 앱의 기능에 따라 아래에 안내합니다."] },
      { title: "2. 이용 목적", paragraphs: ["수집된 정보는 관련 서비스 제공, 보안 및 개선 목적으로만 사용합니다."] },
      { title: "3. 보관과 삭제", paragraphs: ["정보는 명시한 목적에 더 이상 필요하지 않을 때 파기합니다. 법령상 보관이 필요한 경우 해당 기간 동안만 보관합니다."] },
      { title: "4. 문의", paragraphs: [<>개인정보 관련 문의는 <a href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a>으로 연락해 주세요.</>] },
      { title: "5. 앱별 안내", paragraphs: ["SnapCart(찰칵 장값 계산기): 카메라 접근 권한을 사용하여 매장의 가격표를 촬영합니다.", "가격표를 찍으면 사진을 당사 서버(Cloudflare)를 거쳐 Google Gemini API로 보내 상품명과 가격을 읽습니다. 당사 서버는 사진을 저장하지 않습니다. Google은 부정 사용을 확인하기 위해 요청 내용을 55일 동안 보관합니다.", "하루 사용 횟수를 세기 위해, 앱이 만든 무작위 값과 IP 주소를 해시한 값으로 횟수와 날짜만 당사 서버에 저장하고 약 25시간 뒤 지웁니다.", "음성 입력을 켜면 녹음을 사용자가 넣은 Groq 키로 Groq에 보내 글자로 바꿉니다. 그 글자는 당사 서버를 거쳐 Google Gemini API로 보내 품목을 나눕니다.", "장바구니와 찍은 사진은 기기에 저장됩니다. 사진은 계속 보관하도록 설정하지 않으면 30일 뒤 지워지며, 앱을 지우면 함께 지워집니다.", <>YT Chita의 자세한 내용은 <a href="https://sunpark20.github.io/YT-Chita/?lang=ko#privacy" rel="noreferrer" target="_blank">제품 정책 페이지</a>에서 확인할 수 있습니다.</>] },
    ] : [
      { title: "1. Information we collect", paragraphs: ["This service collects only the minimum information needed for each app. App-specific practices are described below."] },
      { title: "2. How information is used", paragraphs: ["Information is used only to provide, secure, and improve the relevant service."] },
      { title: "3. Retention and deletion", paragraphs: ["Information is deleted when it is no longer reasonably necessary for the stated purpose. Legally required retention lasts only for the required period."] },
      { title: "4. Contact", paragraphs: [<>For privacy inquiries, contact <a href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a>.</>] },
      { title: "5. App-specific details", paragraphs: ["SnapCart: Camera access is used to photograph retail price tags.", "When you take a photo, it is sent through our server (Cloudflare) to the Google Gemini API to read the product name and price. Our server does not store the photo. Google keeps requests for 55 days to detect abuse.", "To count daily use, our server stores only a count and a date under a hashed form of a random value created by the app and your IP address. These are deleted after about 25 hours.", "If you turn on voice input, the recording is sent to Groq with your own Groq key to be turned into text. That text is sent through our server to the Google Gemini API to identify the items.", "Cart items and photos you took are stored on your device. Photos are deleted after 30 days unless you choose to keep them, and are removed when you delete the app.", <>For YT Chita, see the <a href="https://sunpark20.github.io/YT-Chita/?lang=en#privacy" rel="noreferrer" target="_blank">product policy page</a>.</>] },
    ],
  };
}

function appPrivacy(locale: Locale, id: string) {
  const app = id === "tidekeep" || id === "ytdi" ? ytdi : appByID(id);
  const copy = {
    callninja: {
      title: pick(locale, "콜닌자 개인정보처리방침", "CallNinja Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "수집하지 않는 정보", paragraphs: ["콜닌자는 통화 내용, 연락처, 통화 기록을 수집하지 않습니다. 차단은 기기에서 처리됩니다."] },
        { title: "전화번호와 iCloud 동기화", paragraphs: ["전화번호 패턴은 기기의 iOS App Group에 저장됩니다. iCloud 동기화를 켜면 선택한 국가와 모든 국가에 저장한 번호 패턴이 사용자의 비공개 CloudKit 데이터베이스에 저장되어 같은 Apple 계정의 기기 간 동기화됩니다. 이 데이터베이스는 사용자만 접근할 수 있고 개발자는 내용을 볼 수 없습니다. 동기화를 꺼도 기기 데이터는 유지됩니다. 앱을 삭제해도 iCloud 사본은 남을 수 있습니다. 동기화를 켠 상태에서 앱 안의 저장된 패턴을 삭제하면 다른 기기에도 삭제가 반영됩니다. 동기화 과정에서 삭제를 전달하기 위한 표식은 남을 수 있습니다."] },
        { title: "연락처 접근", paragraphs: ["콜닌자는 연락처에 접근하지 않습니다. 다만 연락처 번호라도 사용자가 켠 차단 범위에 포함되면 차단될 수 있으니 패턴을 확인해 주세요."] },
        { title: "문제 신고", paragraphs: [<>신고를 선택하면 앱·빌드·기기·OS 및 진단 정보가 포함된 <a href={app.reporting.url} rel="noreferrer" target="_blank">{labels.ko.report}</a> 초안이 열립니다. 내용을 검토하고 제출하는 것은 사용자 선택입니다. 제출한 이슈는 GitHub에서 프로젝트 관리자가 확인할 수 있습니다.</>] },
        { title: "개발자 후원", paragraphs: ["앱에서 개발자를 후원할 수 있는 버전에서는 결제를 Apple이 처리합니다. 개발자는 구매자의 이름이나 결제 수단 정보를 받지 않습니다.", "후원자 특전을 열기 위한 후원 기록은 기기에서만 확인합니다. 아래의 고양이 행성에 내 고양이를 만들 때만 서버로 보냅니다."] },
        { title: "고양이 행성", paragraphs: [
          "고양이 행성은 선택 기능입니다. 후원자가 앱에서 내 고양이 만들기에 동의한 경우에만 Apple이 서명한 앱 구매 증명을 서버로 보냅니다. 구경만 할 때는 보내지 않습니다.",
          "저장하는 정보: Apple이 앱과 계정마다 만든 번호, 누적 후원 금액과 월 후원 만료일, 직접 쓴 별명과 한마디, 고른 털색과 무늬, 신고 횟수. 이름, 이메일, 전화번호, 통화 내용은 받지 않습니다. 후원 금액은 Apple에 거래 기록을 물어 계산하며, 갱신이나 환불이 있을 때 Apple의 알림을 받아 다시 계산합니다.",
          "이용 목적: 내 고양이를 다시 찾고, 고양이의 크기를 정하고, 별명과 한마디를 보여 주는 데만 씁니다. 광고나 추적에 쓰지 않습니다.",
          "공개되는 정보: 고양이의 크기와 모습, 개발자가 확인한 별명과 한마디. 고양이 크기로 후원 금액을 짐작할 수 있습니다. 별명과 한마디에는 실명이나 연락처를 쓰지 마세요.",
          "보관과 삭제: 고양이를 지울 때까지 Cloudflare의 서버에 보관합니다. 고양이 행성의 '내 고양이 지우기'를 누르면 저장한 정보를 바로 지웁니다. 앱을 이미 지웠다면 아래 연락처로 알려 주세요.",
          "부적절한 별명이나 한마디는 행성에서 고양이를 고른 뒤 '신고'를 누르거나 아래 연락처로 알려 주세요. 확인한 뒤 글을 지우거나 고양이를 숨기고, 되풀이하면 글을 쓰지 못하게 합니다.",
        ] },
        { title: "기능 제안 메일", paragraphs: ["후원자가 기능 제안을 선택하면 사용자의 메일 앱이 열립니다. 사용자가 메일을 보낸 경우에만 이메일 주소, 작성한 내용, 앱 버전, iOS 버전이 개발자에게 전달됩니다.", "받은 내용은 제안을 검토하고 답하는 데만 사용합니다. 삭제를 원하면 아래 연락처로 알려 주세요."] },
        { title: "문의", paragraphs: [<>개인정보, 고양이 행성 문의는 <a href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a>으로 연락해 주세요.</>] },
      ] : [
        { title: "Information not collected", paragraphs: ["CallNinja does not collect call contents, contacts, or call history. Blocking runs on the device."] },
        { title: "Phone numbers and iCloud Sync", paragraphs: ["Phone-number patterns are stored in the iOS App Group on your device. If you enable iCloud Sync, your selected country and saved patterns for every country are stored in your private CloudKit database and synced across devices using the same Apple Account. Only you can access this private database; the developer cannot view it. Turning sync off keeps local data. Uninstalling the app may leave the iCloud copy. Delete saved patterns in the app while sync is enabled to remove them from the synced list; small deletion markers may remain so other devices can receive those deletions."] },
        { title: "Contacts access", paragraphs: ["CallNinja does not access your contacts. A contact can still be blocked if its number matches a range you activate, so review each pattern first."] },
        { title: "Problem reports", paragraphs: [<>If you choose to report a problem, the app opens a <a href={app.reporting.url} rel="noreferrer" target="_blank">{labels.en.report}</a> draft with app, build, device, OS, and diagnostic details. You review the draft and decide whether to submit it. Submitted reports are visible to the project maintainers on GitHub.</>] },
        { title: "Supporting the developer", paragraphs: ["In versions that let you support the developer, payments are processed by Apple. The developer does not receive the buyer's name or payment method.", "The purchase records used to unlock supporter perks are checked only on your device. They are sent to a server only when you create your cat on the Cat Planet described below."] },
        { title: "Cat Planet", paragraphs: [
          "Cat Planet is optional. The app sends an app purchase proof signed by Apple to the server only if a supporter agrees to create a cat. Nothing is sent when you only look around.",
          "Stored: the number Apple creates for each app and account, the total amount supported and the monthly support expiry date, the nickname and message you write, the coat and pattern you choose, and the number of reports. Your name, email address, phone number and call contents are not received. The amount is calculated from the transaction history provided by Apple and recalculated when Apple notifies the server of a renewal or refund.",
          "Purpose: only to find your cat again, decide its size, and show your nickname and message. It is not used for advertising or tracking.",
          "Public: the size and look of the cat, and the nickname and message approved by the developer. The amount supported can be guessed from the size. Do not use your real name or contact details.",
          "Retention and deletion: kept on Cloudflare servers until you delete the cat. The delete button on Cat Planet removes the stored information immediately. If you have already removed the app, contact the address below.",
          "To report an inappropriate nickname or message, select the cat and use the report button, or contact the address below. After review the text is removed or the cat is hidden, and repeated abuse is blocked.",
        ] },
        { title: "Feature suggestion emails", paragraphs: ["When a supporter chooses to suggest a feature, the user's own mail app opens. Only if the user sends the email does the developer receive the email address, the message, the app version, and the iOS version.", "These are used only to review and reply to the suggestion. To have them deleted, contact the address below."] },
        { title: "Contact", paragraphs: [<>For privacy inquiries, contact <a href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a>.</>] },
      ],
    },
    earth: {
      title: pick(locale, "Earth 개인정보처리방침", "Earth Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "1. 수집하지 않는 정보", paragraphs: ["Earth는 계정, 광고, 분석 SDK를 사용하지 않으며 개인정보를 수집하지 않습니다."] },
        { title: "2. 위치와 시간", paragraphs: ["세계 시간과 하늘 표현에 필요한 시간대 정보는 기기 설정과 사용자가 고른 장소를 바탕으로 처리됩니다. 정확한 위치를 서버로 보내지 않습니다."] },
        { title: "3. 문의", paragraphs: [<>개인정보 관련 문의는 <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>으로 연락해 주세요.</>] },
      ] : [
        { title: "1. Information not collected", paragraphs: ["Earth uses no account, advertising, or analytics SDK and does not collect personal information."] },
        { title: "2. Location and time", paragraphs: ["Time zones and user-selected places are used on the device to show world time and sky information. Precise location is not sent to a server."] },
        { title: "3. Contact", paragraphs: [<>For privacy inquiries, contact <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>.</>] },
      ],
    },
    eatwater: {
      title: pick(locale, "물을 마시는 개구리 개인정보처리방침", "EatWater Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "1. 개인정보 수집", paragraphs: ["물을 마시는 개구리(이전 이름: 물을 마시는 새)는 개인정보를 수집하지 않습니다. 계정, 광고, 분석 SDK 또는 개발자 서버를 사용하지 않습니다."] },
        { title: "2. 기기 내 데이터", paragraphs: ["물 기록, 목표, 생활 시간과 알림 설정은 앱과 위젯이 함께 사용하는 iPhone의 로컬 App Group 컨테이너에만 저장됩니다."] },
        { title: "3. 알림과 Apple 건강", paragraphs: ["알림은 기기에서 예약됩니다. Apple 건강 연동은 선택 사항입니다. 허용한 경우 새 물 기록을 건강 앱에 저장할 수 있고, 물 기록 가져오기를 선택하면 수분 섭취 기록만 읽어 시각, 수분량과 중복 방지용 식별자를 기기에 저장합니다. 개발자는 건강 데이터에 접근할 수 없으며 광고, 분석, 데이터 마이닝에 사용하지 않습니다."] },
        { title: "4. 보관과 삭제", paragraphs: ["기록은 앱에서 삭제할 수 있습니다. 앱을 삭제하면 로컬 데이터가 제거되지만 이미 Apple 건강에 저장된 기록은 건강 앱에서 별도로 삭제해야 할 수 있습니다."] },
        { title: "5. 문의", paragraphs: [<>개인정보 관련 문의는 <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>으로 연락해 주세요.</>] },
      ] : [
        { title: "1. Data collection", paragraphs: ["EatWater (The Frog That Drinks Water, formerly The Bird That Drinks Water) does not collect personal information. It uses no account, advertising, analytics SDK, or developer-operated server."] },
        { title: "2. On-device data", paragraphs: ["Water records, goals, schedule settings, and notification preferences stay in the local iPhone App Group container shared by the app and widget."] },
        { title: "3. Notifications and Apple Health", paragraphs: ["Notifications are scheduled on the device. Apple Health integration is optional; with permission, new water entries may be written to Health. If you choose to import water records, the app reads water intake only and stores the time, amount, and an identifier for preventing duplicates on your device. The developer cannot access Health data and does not use it for advertising, analytics, or data mining."] },
        { title: "4. Retention and deletion", paragraphs: ["Records can be deleted in the app. Uninstalling removes local data; records already saved in Apple Health may need to be removed there separately."] },
        { title: "5. Contact", paragraphs: [<>For privacy inquiries, contact <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>.</>] },
      ],
    },
    gnomon: {
      title: pick(locale, "Gnomon 개인정보처리방침", "Gnomon Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "수집하지 않는 정보", paragraphs: ["Gnomon은 계정, 광고, 추적 기술 또는 개발자 서버를 사용하지 않습니다."] },
        { title: "기기 안의 처리", paragraphs: ["MacBook 조도센서와 외장 모니터 정보는 밝기 조절을 위해 기기 안에서만 처리됩니다."] },
        { title: "문의", paragraphs: [<>버그 신고는 이메일 대신 {reportLink(app, labels.ko.report)}을 이용해 주세요.</>] },
      ] : [
        { title: "Information not collected", paragraphs: ["Gnomon uses no account, advertising, tracking technology, or developer-operated server."] },
        { title: "On-device processing", paragraphs: ["MacBook ambient light sensor and external display information are processed on-device to adjust brightness."] },
        { title: "Contact", paragraphs: [<>Please use the {reportLink(app, labels.en.report)} instead of email for bug reports.</>] },
      ],
    },
    "quick-quit": {
      title: pick(locale, "Quick Quit 개인정보처리방침", "Quick Quit Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "1. 수집하지 않는 정보", paragraphs: ["Quick Quit은 계정, 광고, 분석 SDK, 추적 기술 또는 개발자 서버를 사용하지 않습니다."] },
        { title: "2. 로컬 설정", paragraphs: ["단축키와 메뉴 막대 표시 설정은 Mac의 표준 UserDefaults와 앱 지원 폴더에 로컬로만 저장됩니다. iCloud 동기화나 내보내기는 없습니다."] },
        { title: "3. 문제 신고", paragraphs: [<>문제 신고는 사용자가 직접 여는 {reportLink(app, labels.ko.report)}을 통해서만 전송됩니다.</>] },
      ] : [
        { title: "1. Information not collected", paragraphs: ["Quick Quit uses no account, advertising, analytics SDK, tracking technology, or developer-operated server."] },
        { title: "2. Local settings", paragraphs: ["Shortcut and menu bar visibility settings are stored only in macOS UserDefaults and the app support folder. There is no iCloud sync or export."] },
        { title: "3. Problem reports", paragraphs: [<>A report is submitted only through the {reportLink(app, labels.en.report)} opened by the user.</>] },
      ],
    },
    spamcall070: {
      title: pick(locale, "070 스팸 전화 차단 개인정보처리방침", "SpamCall070 Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "1. 수집 정보", paragraphs: ["SpamCall070은 연락처나 통화 내용을 수집하지 않습니다. 사용자가 신고를 선택한 경우에만 기기 모델, iOS 버전, 앱 버전과 제한된 오류 정보가 전송될 수 있습니다."] },
        { title: "2. 이용 목적", paragraphs: ["선택적으로 전송된 오류 정보는 문제 해결과 앱 개선에만 사용합니다."] },
        { title: "3. 개발자 후원", paragraphs: ["앱에서 개발자를 후원할 수 있는 버전에서는 결제를 Apple이 처리합니다. 개발자는 구매자의 이름이나 결제 수단 정보를 받지 않습니다.", "후원자 특전을 열기 위한 후원 기록은 기기에서만 확인합니다. 아래의 고양이 행성에 내 고양이를 만들 때만 서버로 보냅니다."] },
        { title: "4. 고양이 행성", paragraphs: [
          "고양이 행성은 선택 기능입니다. 후원자가 앱에서 내 고양이 만들기에 동의한 경우에만 Apple이 서명한 앱 구매 증명을 서버로 보냅니다. 구경만 할 때는 보내지 않습니다.",
          "저장하는 정보: Apple이 앱과 계정마다 만든 번호, 누적 후원 금액과 월 후원 만료일, 직접 쓴 별명과 한마디, 고른 털색과 무늬, 신고 횟수. 이름, 이메일, 전화번호, 통화 내용은 받지 않습니다. 후원 금액은 Apple에 거래 기록을 물어 계산하며, 갱신이나 환불이 있을 때 Apple의 알림을 받아 다시 계산합니다.",
          "이용 목적: 내 고양이를 다시 찾고, 고양이의 크기를 정하고, 별명과 한마디를 보여 주는 데만 씁니다. 광고나 추적에 쓰지 않습니다.",
          "공개되는 정보: 고양이의 크기와 모습, 개발자가 확인한 별명과 한마디. 고양이 크기로 후원 금액을 짐작할 수 있습니다. 별명과 한마디에는 실명이나 연락처를 쓰지 마세요.",
          "보관과 삭제: 고양이를 지울 때까지 Cloudflare의 서버에 보관합니다. 고양이 행성의 '내 고양이 지우기'를 누르면 저장한 정보를 바로 지웁니다. 앱을 이미 지웠다면 아래 연락처로 알려 주세요.",
          "부적절한 별명이나 한마디는 행성에서 고양이를 고른 뒤 '신고'를 누르거나 아래 연락처로 알려 주세요. 확인한 뒤 글을 지우거나 고양이를 숨기고, 되풀이하면 글을 쓰지 못하게 합니다.",
        ] },
        { title: "5. 기능 제안 메일", paragraphs: ["후원자가 기능 제안을 선택하면 사용자의 메일 앱이 열립니다. 사용자가 메일을 보낸 경우에만 이메일 주소, 작성한 내용, 앱 버전, iOS 버전이 개발자에게 전달됩니다.", "받은 내용은 제안을 검토하고 답하는 데만 사용합니다. 삭제를 원하면 아래 연락처로 알려 주세요."] },
        { title: "6. 문의", paragraphs: [<>개인정보, 고양이 행성 문의는 <a href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a>으로 연락해 주세요.</>] },
      ] : [
        { title: "1. Information collected", paragraphs: ["SpamCall070 does not collect contacts or call contents. If the user chooses to report a problem, the report may include device model, iOS version, app version, and limited error information."] },
        { title: "2. Use", paragraphs: ["Optional error information is used only to troubleshoot and improve the app."] },
        { title: "3. Supporting the developer", paragraphs: ["In versions that let you support the developer, payments are processed by Apple. The developer does not receive the buyer's name or payment method.", "The purchase records used to unlock supporter perks are checked only on your device. They are sent to a server only when you create your cat on the Cat Planet described below."] },
        { title: "4. Cat Planet", paragraphs: [
          "Cat Planet is optional. The app sends an app purchase proof signed by Apple to the server only if a supporter agrees to create a cat. Nothing is sent when you only look around.",
          "Stored: the number Apple creates for each app and account, the total amount supported and the monthly support expiry date, the nickname and message you write, the coat and pattern you choose, and the number of reports. Your name, email address, phone number and call contents are not received. The amount is calculated from the transaction history provided by Apple and recalculated when Apple notifies the server of a renewal or refund.",
          "Purpose: only to find your cat again, decide its size, and show your nickname and message. It is not used for advertising or tracking.",
          "Public: the size and look of the cat, and the nickname and message approved by the developer. The amount supported can be guessed from the size. Do not use your real name or contact details.",
          "Retention and deletion: kept on Cloudflare servers until you delete the cat. The delete button on Cat Planet removes the stored information immediately. If you have already removed the app, contact the address below.",
          "To report an inappropriate nickname or message, select the cat and use the report button, or contact the address below. After review the text is removed or the cat is hidden, and repeated abuse is blocked.",
        ] },
        { title: "5. Feature suggestion emails", paragraphs: ["When a supporter chooses to suggest a feature, the user's own mail app opens. Only if the user sends the email does the developer receive the email address, the message, the app version, and the iOS version.", "These are used only to review and reply to the suggestion. To have them deleted, contact the address below."] },
        { title: "6. Contact", paragraphs: [<>For privacy inquiries, contact <a href="mailto:coastguard2681@gmail.com">coastguard2681@gmail.com</a>.</>] },
      ],
    },
    tidekeep: {
      title: pick(locale, "TideKeep 개인정보처리방침", "TideKeep Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "1. 개발자가 수집하는 정보", paragraphs: ["TideKeep 개발자는 개인정보를 수집하거나 보관하지 않습니다. 앱은 계정, 광고, 분석 SDK, 추적 기술 또는 개발자 운영 서버를 사용하지 않습니다."] },
        { title: "2. 사용자가 선택한 파일", paragraphs: ["앱은 사용자가 iOS 파일 선택기에서 직접 고른 오디오·비디오 파일만 읽고, 파일과 재생 정보는 같은 기기의 앱 컨테이너에 저장합니다."] },
        { title: "3. 공유, 삭제와 백업", paragraphs: ["공유는 사용자가 직접 공유 버튼을 누를 때만 시작됩니다. 앱에서 파일을 삭제할 수 있으며 iOS 백업 설정에 따라 로컬 데이터가 백업에 포함될 수 있습니다."] },
        { title: "4. 문제 신고", paragraphs: [<>신고는 {reportLink(app, labels.ko.report)}을 사용자가 직접 연 경우에만 전송됩니다. 민감정보나 원본 로그를 올리지 마세요.</>] },
      ] : [
        { title: "1. Developer collection", paragraphs: ["The TideKeep developer does not collect or retain personal information. The app uses no account, advertising, analytics SDK, tracking technology, or developer-operated server."] },
        { title: "2. User-selected files", paragraphs: ["The app reads only audio and video files explicitly selected with the iOS Files picker. Files and playback metadata stay in the on-device app container."] },
        { title: "3. Sharing, deletion, and backup", paragraphs: ["Sharing starts only when the user taps Share. Files can be deleted in the app, and local data may be included in device backups depending on iOS settings."] },
        { title: "4. Problem reports", paragraphs: [<>Information is submitted only through the {reportLink(app, labels.en.report)} opened by the user. Do not post sensitive information or raw logs.</>] },
      ],
    },
    ytdi: {
      title: pick(locale, "YTDI 개인정보처리방침", "YTDI Privacy Policy"),
      sections: locale === "ko" ? [
        { title: "1. 개발자의 데이터 처리", paragraphs: ["개발자는 사용자 데이터를 수집하거나 보관하지 않으며 광고·분석 SDK·추적 기술·개발자 서버를 사용하지 않습니다. Google 계정 연결은 선택 사항으로, Google에 직접 인증하여 YouTube 구독을 조회·추가·해제합니다."] },
        { title: "2. 기기에 저장되는 정보", paragraphs: ["영상 링크·제목·다운로드 상태·파일·목록·재생 위치·설정은 iPhone에 저장됩니다. Google 연결 시 이메일·구독 목록·자동 다운로드 설정도 기기에 저장됩니다. 갱신 토큰은 iOS Keychain에, 액세스 토큰은 메모리에 저장합니다. 로그아웃은 앱의 인증 정보를 삭제합니다. Google 계정의 연결된 앱 관리에서도 접근 권한을 철회할 수 있습니다. Keychain 정보는 앱 삭제 후에도 남을 수 있으므로 제거 전에 로그아웃하거나 권한을 철회하세요. 파일은 앱에서 삭제할 수 있으며 iOS 설정에 따라 기기 백업에 포함될 수 있습니다."] },
        { title: "3. 기능 수행을 위한 네트워크", paragraphs: ["다운로드·로그인·구독 기능은 YouTube 및 Google 서버와 직접 통신합니다. 표준 네트워크 정보는 해당 서비스에 전달됩니다. 추출 규칙 갱신은 GitHub Gist를 조회하며 사용자 링크나 보관함 내용은 그 요청에 포함하지 않습니다."] },
        { title: "4. 문제 신고", paragraphs: [<>사용자가 {reportLink(app, labels.ko.report)}을 직접 열 때만 신고할 수 있습니다. 공개 이슈에 민감정보와 원본 로그를 올리지 마세요.</>] },
      ] : [
        { title: "1. Developer data handling", paragraphs: ["The developer does not collect or retain user data and uses no advertising, analytics SDK, tracking, or developer server. Optional Google sign-in authenticates directly with Google to read, add, and remove YouTube subscriptions."] },
        { title: "2. On-device information", paragraphs: ["Media links, titles, download state, files, lists, playback positions, and settings remain on the iPhone. Google connection also stores email, subscriptions, and automatic download preferences on the device. Refresh tokens use iOS Keychain; access tokens stay in memory. Signing out deletes app authentication credentials. You can also revoke access in Google Account connections. Keychain data may survive uninstalling, so sign out or revoke access first. Files can be deleted in the app and may be included in device backups depending on iOS settings."] },
        { title: "3. Functional network requests", paragraphs: ["Downloads, sign-in, and subscriptions communicate directly with YouTube and Google servers, which receive standard network information. Rule updates fetch a GitHub Gist without sending media links or library contents."] },
        { title: "4. Problem reports", paragraphs: [<>Reports are submitted only through the {reportLink(app, labels.en.report)} opened by the user. Do not post sensitive information or raw logs.</>] },
      ],
    },
  } as const;
  return {
    ...copy[id as keyof typeof copy],
    subtitle: pick(locale, "개인정보처리방침", "Privacy policy"),
    effectiveDate: id === "spamcall070"
      ? pick(locale, "시행일: 2026년 12월 24일", "Effective date: December 24, 2026")
      : id === "ytdi"
      ? pick(locale, "시행일: 2026년 10월 19일", "Effective date: October 19, 2026")
      : id === "callninja"
      ? pick(locale, "시행일: 2026년 12월 25일", "Effective date: December 25, 2026")
      : id === "eatwater"
      ? pick(locale, "시행일: 2026년 12월 1일", "Effective date: December 1, 2026")
      : pick(locale, "시행일: 2026년 8월 24일", "Effective date: August 24, 2026"),
  };
}

function appSupport(locale: Locale, id: string) {
  const app = id === "tidekeep" || id === "ytdi" ? ytdi : appByID(id);
  const report = (text: string) => reportLink(app, text);
  const pages: Record<string, { title: string; sections: LegalSection[] }> = {
    earth: {
      title: pick(locale, "Earth 지원", "Earth Support"),
      sections: locale === "ko" ? [
        { title: "지원 환경", paragraphs: ["Earth는 iOS 17 이상을 사용하는 iPhone을 지원합니다."] },
        { title: "문제 신고", paragraphs: [<>버전, 기기와 재현 순서를 적어 {report(labels.ko.report)}으로 알려 주세요.</>] },
      ] : [
        { title: "Supported environment", paragraphs: ["Earth supports iPhone devices running iOS 17 or later."] },
        { title: "Report a problem", paragraphs: [<>Include your version, device, and reproduction steps in the {report(labels.en.report)}.</>] },
      ],
    },
    eatwater: {
      title: pick(locale, "물을 마시는 개구리 지원", "EatWater Support"),
      sections: locale === "ko" ? [
        { title: "지원 환경", paragraphs: ["물을 마시는 개구리(이전 이름: 물을 마시는 새)는 iOS 26 이상을 사용하는 iPhone을 지원합니다."] },
        { title: "개발자 및 문의", paragraphs: [<>문제나 제안은 <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>으로 보내 주세요. iPhone 모델, iOS 버전, 문제가 발생한 기능과 재현 순서를 함께 알려 주세요.</>] },
      ] : [
        { title: "Supported environment", paragraphs: ["EatWater (The Frog That Drinks Water, formerly The Bird That Drinks Water) supports iPhone devices running iOS 26 or later."] },
        { title: "Developer and contact", paragraphs: [<>For questions or suggestions, contact <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>. Include your iPhone model, iOS version, affected feature, and reproduction steps.</>] },
      ],
    },
    gnomon: {
      title: pick(locale, "Gnomon 지원", "Gnomon Support"),
      sections: locale === "ko" ? [
        { title: "문제가 생겼나요?", paragraphs: [<>버전과 재현 순서를 적어 {report(labels.ko.report)}으로 알려 주세요.</>] },
        { title: "개인정보", paragraphs: [<>Gnomon은 기기 안에서 동작합니다. 자세한 내용은 <Link href={localePath(locale, "/privacy/gnomon")}>개인정보처리방침</Link>을 확인해 주세요.</>] },
      ] : [
        { title: "Need help?", paragraphs: [<>Include your version and reproduction steps in the {report(labels.en.report)}.</>] },
        { title: "Privacy", paragraphs: [<>Gnomon works on-device. See the <Link href={localePath(locale, "/privacy/gnomon")}>Privacy Policy</Link> for details.</>] },
      ],
    },
    "quick-quit": {
      title: pick(locale, "Quick Quit 지원", "Quick Quit Support"),
      sections: locale === "ko" ? [
        { title: "기본 사용법", paragraphs: [<><code>⌃⇧Q</code>를 누르거나 메뉴 막대 아이콘을 클릭하면 종료 패널이 열립니다. 화살표로 앱을 고르고 <code>⏎</code> 또는 <code>Space</code>로 종료합니다.</>] },
        { title: "문제 신고", paragraphs: [<>문제가 계속되면 {report(labels.ko.report)}으로 버전과 재현 순서를 보내 주세요.</>] },
      ] : [
        { title: "Basic use", paragraphs: [<>Press <code>⌃⇧Q</code>, or click the menu bar icon, to open the quit panel. Choose an app with the arrow keys and press <code>⏎</code> or <code>Space</code> to quit it.</>] },
        { title: "Problem reports", paragraphs: [<>If the problem persists, send the version and reproduction steps through the {report(labels.en.report)}.</>] },
      ],
    },
    tidekeep: {
      title: pick(locale, "TideKeep 지원", "TideKeep Support"),
      sections: locale === "ko" ? [
        { title: "시작하기", paragraphs: ["보관함 오른쪽 위의 +를 눌러 파일 앱에서 재생 가능한 오디오나 비디오를 고르세요. 같은 파일은 중복 보관하지 않습니다."] },
        { title: "재생과 파일 위치", paragraphs: ["비디오는 전체 화면과 Picture in Picture를 지원하고, 오디오는 화면이 잠긴 뒤에도 계속 재생할 수 있습니다. 실제 미디어는 파일 앱의 나의 iPhone > TideKeep > Media에 있습니다."] },
        { title: "문제 신고", paragraphs: [<>버전, 증상과 재현 순서를 적어 {report(labels.ko.report)}으로 알려 주세요. 공개 이슈에 파일이나 개인정보를 올리지 마세요.</>] },
      ] : [
        { title: "Getting started", paragraphs: ["Tap + in Library and choose playable audio or video with the system Files picker. Byte-identical files are not stored twice."] },
        { title: "Playback and files", paragraphs: ["Video supports full screen and Picture in Picture; audio can continue after the screen locks. Media appears in On My iPhone > TideKeep > Media in Files."] },
        { title: "Problem reports", paragraphs: [<>Include the version, symptoms, and reproduction steps in the {report(labels.en.report)}. Do not post files or personal information in a public issue.</>] },
      ],
    },
    ytdi: {
      title: pick(locale, "YTDI 지원", "YTDI Support"),
      sections: locale === "ko" ? [
        { title: "사이드로드 공개 준비 중", paragraphs: ["iPhone·iOS 26 이상용 사용자 재서명 IPA를 준비하고 있습니다. App Store 앱이 아닙니다. Google 공개 로그인과 외부 Apple 계정 실기기 설치 검증 후 공개합니다. 현재 내려받을 수 있는 IPA는 없습니다.", <a key="distribution" href={ytdi.distributionUrl}>공개 배포 저장소와 설치 안내</a>] },
        { title: "설치·갱신·기존 데이터", paragraphs: ["공개 후에는 자신의 Apple 계정으로 IPA를 재서명해야 합니다. 서명 유효기간은 계정·설치 도구에 따라 다릅니다. 장기간 오프라인 사용 전 갱신하고, 업데이트 시 같은 계정·앱 식별자로 덮어쓰세요. 앱 삭제는 다운로드와 진행 상태를 지우며, 다른 서명 계정이나 식별자로 설치하면 기존 데이터가 이어지지 않을 수 있습니다."] },
        { title: "시작하기와 연결 복구", paragraphs: ["본인이 저장할 권리나 허가를 가진 영상 링크를 붙여넣고 화질을 선택하세요. 연결이 돌아오면 같은 위치에서 이어받습니다. 앱을 강제 종료했다면 다시 열어 주세요."] },
        { title: "문제 신고", paragraphs: [<>버전과 재현 순서를 적어 {report(labels.ko.report)}으로 알려 주세요. 개인정보와 원본 로그는 게시하지 마세요.</>] },
      ] : [
        { title: "Sideload release preparation", paragraphs: ["A user-resigned IPA for iPhone on iOS 26 or later is in preparation. This is not an App Store app. Public Google sign-in and installation with another Apple account must pass verification before release. No public IPA is available yet.", <a key="distribution" href={ytdi.distributionUrl}>Public distribution repository and installation guide</a>] },
        { title: "Installation, renewal, and existing data", paragraphs: ["After release, resign the IPA with your own Apple account. Signing validity depends on the account and installation tool. Renew before extended offline use and update with the same signing account and app identifier without uninstalling. Removing the app deletes downloads and progress; another signing identity or app identifier may not preserve existing data."] },
        { title: "Getting started and reconnecting", paragraphs: ["Paste a media link you own or are authorized to save and choose a format. The queue resumes from the received offset when the connection returns. Reopen the app after force-quitting."] },
        { title: "Problem reports", paragraphs: [<>Include the version and reproduction steps in the {report(labels.en.report)}. Never post personal information or raw logs.</>] },
      ],
    },
  };
  return pages[id];
}

function eatwaterTerms(locale: Locale) {
  return {
    title: pick(locale, "물을 마시는 개구리 이용약관", "EatWater Terms of Service"),
    subtitle: pick(locale, "The Frog That Drinks Water", "The Frog That Drinks Water"),
    effectiveDate: pick(locale, "시행일: 2026년 9월 20일", "Effective date: September 20, 2026"),
    sections: locale === "ko" ? [
      { title: "1. 서비스", paragraphs: ["물을 마시는 개구리(이전 이름: 물을 마시는 새)는 사용자가 설정한 목표와 생활 시간에 맞춰 물 섭취를 기록하고 기기 내 알림을 예약하는 iPhone 앱입니다. 현재 구독, 인앱 구매와 광고는 없습니다."] },
      { title: "2. 건강 관련 안내", paragraphs: ["이 앱은 의료기기나 의료 서비스가 아니며 진단, 치료 또는 개인별 의학적 조언을 제공하지 않습니다. 건강 상태에 관한 의문은 의료 전문가와 상담해 주세요."] },
      { title: "3. 데이터와 Apple 건강", paragraphs: ["데이터 처리 방식은 개인정보처리방침에 설명되어 있습니다. Apple 건강 연동은 선택 사항이며 허용한 경우 새 수분 섭취량을 쓸 수 있습니다."] },
      { title: "4. 이용자의 책임", paragraphs: ["사용자는 기기, 알림 권한, 목표와 기록을 관리할 책임이 있습니다. 알림은 iOS 권한이나 집중 모드에 따라 지연될 수 있습니다."] },
      { title: "5. 제공과 변경", paragraphs: ["개발자는 안정성과 품질을 위해 앱을 수정하거나 업데이트할 수 있습니다. 앱은 법이 허용하는 범위에서 현재 상태로 제공됩니다."] },
      { title: "6. 개발자 및 문의", paragraphs: [<>개발자: sunguk park. 문의: <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>.</>] },
    ] : [
      { title: "1. Service", paragraphs: ["EatWater (The Frog That Drinks Water, formerly The Bird That Drinks Water) is an iPhone app for logging water intake and scheduling on-device reminders around goals and waking hours set by the user. It currently has no subscriptions, in-app purchases, or advertising."] },
      { title: "2. Health disclaimer", paragraphs: ["The app is not a medical device or medical service and does not provide diagnosis, treatment, or personalized medical advice. Consult a qualified healthcare professional about your health."] },
      { title: "3. Data and Apple Health", paragraphs: ["Data practices are described in the Privacy Policy. Apple Health integration is optional; with permission, the app may write new water entries to Health."] },
      { title: "4. Your responsibilities", paragraphs: ["You are responsible for your device, notification permissions, goals, and records. Notifications may be delayed by iOS permissions or Focus modes."] },
      { title: "5. Availability and changes", paragraphs: ["The developer may update the app for stability and quality. To the extent permitted by law, the app is provided as available."] },
      { title: "6. Developer and contact", paragraphs: [<>Developer: sunguk park. Contact: <a href="mailto:sun.park20@gmail.com">sun.park20@gmail.com</a>.</>] },
    ],
  };
}

function genericSupport(locale: Locale) {
  return {
    title: pick(locale, "앱 지원", "App Support"),
    subtitle: pick(locale, "공개 앱 지원 링크 모음", "Public support links for the apps"),
    sections: [{
      title: pick(locale, "앱별 지원", "App support"),
      paragraphs: [pick(locale, "아래에서 각 앱의 지원 페이지와 GitHub 신고 양식을 확인할 수 있습니다.", "Find each app's support page and GitHub issue form below.")],
    }],
    actions: appsWithSupport(locale),
  };
}

function appsWithSupport(locale: Locale): LegalAction[] {
  return ["earth", "eatwater", "gnomon", "quick-quit"].flatMap((id) => {
    const app = appByID(id);
    return app.web.support ? [{ href: localePath(locale, new URL(app.web.support).pathname), label: `${localizedAppName(app, locale)} ${labels[locale].support}` }] : [];
  });
}

export const localizedRoutePaths = [
  "/",
  "/privacy",
  "/privacy/callninja",
  "/privacy/earth",
  "/privacy/eatwater",
  "/privacy/gnomon",
  "/privacy/quickquit",
  "/privacy/spamcall070",
  "/privacy/tidekeep",
  "/privacy/ytdi",
  "/support",
  "/support/earth",
  "/support/eatwater",
  "/support/gnomon",
  "/support/quickquit",
  "/support/tidekeep",
  "/support/ytdi",
  "/terms/eatwater",
] as const;

export function legalMetadata(locale: Locale, routePath: string) {
  if (routePath === "/") return { title: pick(locale, "닌자거북 - 내가 필요한 앱을 만들어서 씁니다. 공유하고 함께 개선합니다.", "NinjaTurtle - I build the apps I need and use them. Share and improve together."), description: pick(locale, "일상의 불편을 해결하는 작은 앱을 만나보세요.", "Explore small, practical apps.") };
  if (routePath === "/privacy") {
    const page = homePrivacy(locale);
    return { title: page.title, description: pick(locale, "닌자거북의홈 개인정보처리방침", "HOMEninja privacy policy") };
  }
  if (routePath.startsWith("/privacy/")) {
    const id = routePath.split("/").at(-1) === "quickquit" ? "quick-quit" : routePath.split("/").at(-1) ?? "";
    const page = appPrivacy(locale, id);
    return { title: page.title, description: pick(locale, `${page.title} 및 문의`, `${page.title} and contact details`) };
  }
  if (routePath === "/support") {
    const page = genericSupport(locale);
    return { title: page.title, description: page.subtitle };
  }
  if (routePath.startsWith("/support/")) {
    const id = routePath.split("/").at(-1) === "quickquit" ? "quick-quit" : routePath.split("/").at(-1) ?? "";
    const page = appSupport(locale, id);
    return { title: page.title, description: page.title };
  }
  const page = eatwaterTerms(locale);
  return { title: page.title, description: page.subtitle };
}

export function renderLocalizedLegalPage(locale: Locale, routePath: string) {
  if (routePath === "/") return null;
  if (routePath === "/privacy") {
    const page = homePrivacy(locale);
    return <LocalizedLegalPage locale={locale} routePath={routePath} {...page} />;
  }
  if (routePath.startsWith("/privacy/")) {
    const id = routePath.split("/").at(-1) === "quickquit" ? "quick-quit" : routePath.split("/").at(-1) ?? "";
    const page = appPrivacy(locale, id);
    if (!page) return null;
    return <LocalizedLegalPage locale={locale} routePath={routePath} {...page} />;
  }
  if (routePath === "/support") {
    const page = genericSupport(locale);
    return <LocalizedLegalPage locale={locale} routePath={routePath} {...page} />;
  }
  if (routePath.startsWith("/support/")) {
    const id = routePath.split("/").at(-1) === "quickquit" ? "quick-quit" : routePath.split("/").at(-1) ?? "";
    const page = appSupport(locale, id);
    if (!page) return null;
    return <LocalizedLegalPage locale={locale} routePath={routePath} {...page} />;
  }
  if (routePath === "/terms/eatwater") {
    return <LocalizedLegalPage locale={locale} routePath={routePath} {...eatwaterTerms(locale)} />;
  }
  return null;
}
