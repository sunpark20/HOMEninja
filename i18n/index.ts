import { de } from "./de";
import { en } from "./en";
import { ja } from "./ja";
import { ko } from "./ko";
import { ptBR } from "./pt-BR";
import { zhHans } from "./zh-Hans";
import type { HomeDictionary, LegalLocale, Locale } from "./types";

export type { HomeDictionary, LegalLocale, Locale } from "./types";

export const locales: Locale[] = ["ko", "en", "zh-Hans", "ja", "pt-BR", "de"];
export const legalLocales: LegalLocale[] = ["ko", "en"];
export const dictionaries: Record<Locale, HomeDictionary> = { ko, en, "zh-Hans": zhHans, ja, "pt-BR": ptBR, de };

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function isLegalLocale(value: string): value is LegalLocale {
  return legalLocales.includes(value as LegalLocale);
}

export function localizedAppName(app: { displayName: string; displayNameKo: string }, locale: Locale) {
  return locale === "ko" ? app.displayNameKo : app.displayName;
}

export function localizedAppTagline(app: { taglineKo: string; taglineEn: string }, locale: Locale) {
  return locale === "ko" ? app.taglineKo : app.taglineEn;
}

export function localePath(locale: Locale, path = "/") {
  const normalized = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${normalized}`;
}
