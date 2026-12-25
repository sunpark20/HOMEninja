import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Home from "@/components/Home";
import { isLegalLocale, isLocale, legalLocales, locales, dictionaries, localePath } from "@/i18n";
import { legalMetadata, localizedRoutePaths, renderLocalizedLegalPage } from "@/components/LocalizedLegalPage";

export function generateStaticParams() {
  return [
    ...locales.map((locale) => ({ locale, slug: [] as string[] })),
    ...legalLocales.flatMap((locale) => localizedRoutePaths.filter((path) => path !== "/").map((path) => ({
      locale,
      slug: path.slice(1).split("/"),
    }))),
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug?: string[] }> }): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const routePath = slug?.length ? `/${slug.join("/")}` : "/";
  if (!localizedRoutePaths.includes(routePath as (typeof localizedRoutePaths)[number])) notFound();
  const isHome = routePath === "/";
  if (!isHome && !isLegalLocale(rawLocale)) notFound();
  const page = isHome || !isLegalLocale(rawLocale) ? dictionaries[rawLocale].metadata : legalMetadata(rawLocale, routePath);
  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical: localePath(rawLocale, routePath),
      languages: {
        ...Object.fromEntries((isHome ? locales : legalLocales).map((locale) => [locale, localePath(locale, routePath)])),
        ...(isHome && { "x-default": "/" }),
      },
    },
    openGraph: {
      title: page.title,
      description: page.description,
      type: "website",
      locale: dictionaries[rawLocale].metadata.openGraphLocale,
    },
  };
}

export default async function LocalizedRoute({ params }: { params: Promise<{ locale: string; slug?: string[] }> }) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const routePath = slug?.length ? `/${slug.join("/")}` : "/";
  if (!localizedRoutePaths.includes(routePath as (typeof localizedRoutePaths)[number])) notFound();
  if (routePath === "/") return <Home locale={rawLocale} />;
  if (!isLegalLocale(rawLocale)) notFound();
  return renderLocalizedLegalPage(rawLocale, routePath);
}
