import type { AppRegistryEntry } from "@/data/apps";
import { ytdi } from "@/data/unlisted-apps";
import { localizedAppName, type HomeDictionary, type Locale } from "@/i18n";
import type { Platform } from "@/types/app";
import LanguageFlags from "./LanguageFlags";

type ListedApp = Pick<AppRegistryEntry, "id" | "displayName" | "displayNameKo" | "platforms" | "languages" | "status" | "downloads">;

const GROUPS = [
  { title: "Mac", platform: "macos" },
  { title: "iPhone", platform: "ios" },
] as const;

// 같은 종류의 앱은 목록에서 위아래로 붙여 보여준다: [앞 앱, 바로 아래에 둘 앱]
const PAIRS = [["callninja", "spamcall070"]] as const;

const PLATFORM_NAMES: Partial<Record<Platform, string>> = { macos: "Mac", windows: "Windows", ios: "iPhone" };

const hasLink = (app: ListedApp) => app.status === "released" && app.downloads.some((d) => d.url);
const linkedFirst = (items: ListedApp[]) => [...items].sort((a, b) => Number(!hasLink(a)) - Number(!hasLink(b)));

/** 스토어를 거치지 않고 직접 나누는 앱. 기기와 상관없이 맨 아래에 모은다. */
const isPersonal = (app: ListedApp) => app.downloads.length > 0 && app.downloads.every((d) => d.distribution !== "store");

function keepPairsTogether(items: ListedApp[]) {
  const result = [...items];
  for (const [first, second] of PAIRS) {
    const from = result.findIndex((app) => app.id === second);
    const to = result.findIndex((app) => app.id === first);
    if (from === -1 || to === -1) continue;
    const [moved] = result.splice(from, 1);
    result.splice(result.findIndex((app) => app.id === first) + 1, 0, moved);
  }
  return result;
}

export default function AppList({ apps, dictionary, locale }: { apps: AppRegistryEntry[]; dictionary: HomeDictionary; locale: Locale }) {
  const personal = linkedFirst([...apps.filter(isPersonal), ytdi]);

  const row = (app: ListedApp, outsideStore = false) => {
    const name = localizedAppName(app, locale);
    const download = app.status === "released" ? app.downloads.find((d) => d.url)?.url : null;
    // 스토어 밖 앱은 설명과 다운로드 링크가 함께 있는 GitHub 저장소 첫 화면으로 보낸다.
    const url = outsideStore ? download?.replace(/\/releases(\/.*)?$/, "") : download;
    const devices = app.platforms.map((platform) => PLATFORM_NAMES[platform]).filter(Boolean).join(", ");
    return (
      <li key={app.id}>
        <div className="h-app">
          <span><strong>{url ? <a href={url} rel="noreferrer" target="_blank">{name}</a> : <span className="h-soon">{name}</span>}</strong>
          {outsideStore && <small className="h-soon"> {devices}</small>}
          {!url && <small className="h-soon"> {dictionary.apps.comingSoon}</small>}</span>
          {app.languages.length > 0 && <LanguageFlags dictionary={dictionary} locale={locale} supported={app.languages} />}
        </div>
      </li>
    );
  };

  return (
    <>
      {GROUPS.map((group) => {
        const items = keepPairsTogether(linkedFirst(apps.filter((app) => app.platforms.includes(group.platform) && !isPersonal(app))));
        if (items.length === 0) return null;
        return (
          <section id={group.title.toLowerCase()} key={group.title}>
            <h2>{group.title}</h2>
            <ul>{items.map((app) => row(app))}</ul>
          </section>
        );
      })}
      <section id="personal">
        <h2>{dictionary.apps.personal}</h2>
        <p className="h-note">{dictionary.apps.personalNote}</p>
        <ul>{personal.map((app) => row(app, true))}</ul>
      </section>
    </>
  );
}
