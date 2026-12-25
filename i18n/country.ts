import type { LegalLocale, Locale } from "./types";

// 접속한 나라로 첫 화면의 언어를 정한다. 여기에 없는 나라와 알 수 없는 접속은 영어다.
const localeByCountry: Record<string, Locale> = {
  KR: "ko",
  CN: "zh-Hans",
  JP: "ja",
  BR: "pt-BR",
  PT: "pt-BR",
  DE: "de",
  AT: "de",
  CH: "de",
  LI: "de",
};

export function homeLocaleFor(country: string | null): Locale {
  return localeByCountry[country?.toUpperCase() ?? ""] ?? "en";
}

export function legalLocaleFor(country: string | null): LegalLocale {
  return homeLocaleFor(country) === "ko" ? "ko" : "en";
}
