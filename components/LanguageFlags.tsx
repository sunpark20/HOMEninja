import languages from "@/data/languages.json";
import type { HomeDictionary, Locale } from "@/i18n";

// 앞 여섯 자리는 모든 앱에서 같다: App Store 상위 다섯 언어와 앱의 원래 언어인 한국어.
// 지원하지 않는 언어의 자리는 빈칸으로 남긴다.
const FIXED = languages.slice(0, 6);
const REST = languages.slice(6);

export default function LanguageFlags({ supported, dictionary, locale }: { supported: string[]; dictionary: HomeDictionary; locale: Locale }) {
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const nameOf = (code: string) => names.of(code) ?? code;
  const spoken = (items: typeof languages) => items.map((item) => nameOf(item.code)).join(", ");
  const more = REST.filter((item) => supported.includes(item.code));
  const shown = FIXED.filter((item) => supported.includes(item.code));
  return (
    <span className="h-flags">
      <span aria-label={`${dictionary.apps.languages}: ${spoken(shown)}`} className="h-flag-row" role="img">
        {FIXED.map((item) => supported.includes(item.code)
          ? <span className="h-flag" key={item.code} title={nameOf(item.code)}>{item.flag}</span>
          : <span className="h-flag h-flag-empty" key={item.code} title={`${nameOf(item.code)} ${dictionary.apps.languageMissing}`} />)}
      </span>
      {more.length > 0 && (
        <details className="h-flag-more">
          <summary aria-label={`${dictionary.apps.moreLanguages} ${more.length}`}>+{more.length}</summary>
          <span aria-label={spoken(more)} className="h-flag-row" role="img">
            {more.map((item) => <span className="h-flag" key={item.code} title={nameOf(item.code)}>{item.flag}</span>)}
          </span>
        </details>
      )}
    </span>
  );
}
