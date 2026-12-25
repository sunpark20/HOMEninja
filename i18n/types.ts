export type Locale = "ko" | "en" | "zh-Hans" | "ja" | "pt-BR" | "de";

// 개인정보, 지원, 이용약관 페이지가 있는 언어. 홈만 다른 언어로 번역한다.
export type LegalLocale = "ko" | "en";

export type HomeDictionary = {
  metadata: {
    title: string;
    description: string;
    openGraphLocale: string;
  };
  language: {
    label: string;
    name: string;
  };
  brand: { name: string; tagline: string };
  apps: {
    comingSoon: string;
    languages: string;
    languageMissing: string;
    moreLanguages: string;
    personal: string;
    personalNote: string;
  };
  reviews: {
    title: string;
    previous: string;
    next: string;
    play: string;
    pause: string;
    expand: string;
    close: string;
    app: string;
    allApps: string;
    rating: string;
    allRatings: string;
    stars: string;
    reply: string;
    none: string;
  };
  support: {
    title: string;
    total: string;
    empty: string;
    countLine: string;
  };
  drawer: {
    open: string;
    close: string;
    title: string;
    domestic: string;
    abroad: string;
    unavailable: string;
  };
  footer: {
    report: string;
  };
};
