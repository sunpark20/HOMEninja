import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { homeLocaleFor, legalLocaleFor } from "../i18n/country.ts";

const root = new URL("../", import.meta.url);

function read(path) {
  return readFileSync(new URL(path, root), "utf8");
}

function readJson(path) {
  return JSON.parse(read(path));
}

test("package and lockfile names stay aligned", () => {
  const pkg = readJson("package.json");
  const lock = readJson("package-lock.json");

  assert.equal(lock.name, pkg.name);
  assert.equal(lock.packages[""].name, pkg.name);
});

test("Next output tracing is pinned to this project root", () => {
  const config = read("next.config.ts");

  assert.match(config, /outputFileTracingRoot:\s*projectRoot/);
  assert.match(config, /fileURLToPath\(import\.meta\.url\)/);
});

test("retired source and components are removed", () => {
  const retiredPaths = [
    "data/galaxies.ts",
    "types/galaxy.ts",
    "components/GalaxyExplorer.tsx",
    "components/StarfieldV2.tsx",
    "components/Hyperspace.tsx",
    "components/galaxy/Galaxy.tsx",
    "public/black-hole.svg",
  ];

  for (const path of retiredPaths) assert.equal(existsSync(new URL(path, root)), false, path);
});


test("homepage is a simple app list backed by the registry", () => {
  const page = read("app/[locale]/[[...slug]]/page.tsx");
  const home = read("components/Home.tsx");
  const list = read("components/AppList.tsx");
  const layout = read("app/[locale]/layout.tsx");

  assert.match(page, /<Home locale/);
  assert.match(home, /@\/data\/apps/);
  assert.match(home, /status !== "retired"/);
  assert.match(list, /comingSoon/);
  assert.doesNotMatch(layout, /mailto:|coastguard2681@gmail\.com/);
  assert.match(layout, /lang=\{locale\}/);
});

test("homepage shows language flags in fixed slots", () => {
  const languages = readJson("data/languages.json");
  const flags = read("components/LanguageFlags.tsx");

  assert.deepEqual(languages.slice(0, 6).map((language) => language.code), ["en", "zh-Hans", "ja", "pt-BR", "de", "ko"]);
  assert.equal(new Set(languages.map((language) => language.code)).size, languages.length);
  assert.match(read("components/AppList.tsx"), /<LanguageFlags/);
  assert.match(flags, /slice\(0, 6\)/);
  assert.match(flags, /h-flag-empty/);
  assert.doesNotMatch(flags, /"use client"/);
});

test("apps outside the stores are grouped last", () => {
  const list = read("components/AppList.tsx");

  assert.match(list, /distribution !== "store"/);
  assert.match(list, /!isPersonal\(app\)/);
  assert.ok(list.indexOf('id="personal"') > list.indexOf("GROUPS.map"));
});

test("personal apps link to their GitHub repository front page", () => {
  const pattern = read("components/AppList.tsx").match(/outsideStore \? download\?\.replace\(\/(.+)\/, ""\) : download/)?.[1];
  assert.ok(pattern);
  const personal = [...read("data/apps.generated.ts").matchAll(/"url": "(https:\/\/github\.com\/sunpark20\/[^"]+\/releases[^"]*)"/g)].map((match) => match[1]);
  assert.ok(personal.length > 0);
  for (const url of personal) assert.match(url.replace(new RegExp(pattern), ""), /^https:\/\/github\.com\/sunpark20\/[^/]+$/, url);
});

test("reviews carry no reply permission and no reviewer names", () => {
  const reviews = read("components/Reviews.tsx");
  const snapshot = readJson("data/reviews.snapshot.json");

  // 답글 등록은 리뷰 도구의 답글 칸만 한다. 홈의 코드가 직접 보내지 않는다.
  assert.doesNotMatch(reviews, /api\/reply|method:|credentials:|dangerouslySetInnerHTML/);
  assert.match(reviews, /event\.origin !== REVIEWS_ORIGIN/);
  // 관리자 표시가 없는 방문자는 리뷰 도구에 묻지 않는다.
  assert.match(reviews, /if \(!document\.cookie\.split\("; "\)\.includes\("reviewer=1"\)\) return;/);
  assert.match(read("data/get-reviews.ts"), /revalidate: 600/);
  for (const review of snapshot) {
    assert.deepEqual(Object.keys(review), ["key", "appId", "app", "rating", "title", "body", "date", "country", "reply"]);
    assert.match(review.key, /^[0-9a-f]{20}$/);
  }
});

test("home language follows the country and falls back to English", () => {
  const expected = { KR: "ko", CN: "zh-Hans", JP: "ja", BR: "pt-BR", DE: "de", US: "en", FR: "en", TW: "en" };
  for (const [country, locale] of Object.entries(expected)) assert.equal(homeLocaleFor(country), locale, country);
  assert.equal(homeLocaleFor(null), "en");
  assert.equal(legalLocaleFor("KR"), "ko");
  assert.equal(legalLocaleFor("JP"), "en");
});

test("home is translated only into the fixed flag languages", () => {
  const fixed = readJson("data/languages.json").slice(0, 6).map((language) => language.code).sort();
  const locales = [...read("i18n/index.ts").match(/locales: Locale\[\] = \[(.*)\]/)[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]).sort();

  assert.deepEqual(locales, fixed);
});

test("village features and TMT are removed", () => {
  for (const path of [
    "components/VillageExplorer.tsx",
    "components/VillageIcon.tsx",
    "components/VillageAdminEditModal.tsx",
    "data/village-visuals.ts",
    "data/tmt.json",
    "app/api/tmt/route.ts",
    "public/village",
  ]) assert.equal(existsSync(new URL(path, root)), false, path);
});

test("homepage stays self-hosted without email links", () => {
  const css = read("app/globals.css");
  const homeFiles = ["Home", "AppList", "Reviews", "SupportSection", "SupportDrawer"]
    .map((name) => read(`components/${name}.tsx`))
    .join("\n");

  assert.doesNotMatch(css, /backdrop-filter|gradient-text|fonts\.googleapis|jsdelivr|iconify|gsap/i);
  assert.doesNotMatch(homeFiles, /mailto:|api\.iconify|jsdelivr|fonts\.googleapis|gsap/i);
});

test("support data ships empty with no fabricated records", () => {
  const support = read("data/support.ts");

  assert.match(support, /export const donations: Donation\[\] = \[\];/);
  assert.match(support, /export const ledger: LedgerEntry\[\] = \[\];/);
});

test("legal contact exceptions stay on legal pages only", () => {
  const legal = read("components/LocalizedLegalPage.tsx");
  const home = read("components/Home.tsx");

  assert.doesNotMatch(home, /coastguard2681@gmail\.com|mailto:/);
  assert.match(legal, /coastguard2681@gmail\.com/);
});
