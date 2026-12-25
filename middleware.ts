import { NextRequest, NextResponse } from "next/server";
import { homeLocaleFor, legalLocaleFor } from "@/i18n/country";

const legacyLocaleLessRoute = /^\/(about|privacy|support|terms)(?:\/.*)?\/?$/;
const directAppRoute = /^\/(?:privacy|support)\/(?:book|todayopen|bip0039|airmouse|coinflip|vbt|centuryiris)\/?$/;

// 홈만 있는 언어로 법적 페이지나 소개를 열면 영어 페이지로 보낸다.
const homeOnlyRoute = /^\/(?:zh-Hans|ja|pt-BR|de)(\/.+)$/;

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (request.nextUrl.hostname.toLowerCase() === "www.ninjaturtle.win") {
    const url = request.nextUrl.clone();
    url.hostname = "ninjaturtle.win";
    return NextResponse.redirect(url, 308);
  }
  if ((pathname === "/" || legacyLocaleLessRoute.test(pathname)) && !directAppRoute.test(pathname)) {
    const country = request.headers.get("x-vercel-ip-country");
    const locale = pathname === "/" ? homeLocaleFor(country) : legalLocaleFor(country);
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/${locale}` : `/${locale}${pathname.replace(/\/$/, "")}`;
    return NextResponse.redirect(url);
  }
  const homeOnly = pathname.match(homeOnlyRoute);
  if (homeOnly) {
    const url = request.nextUrl.clone();
    url.pathname = `/en${homeOnly[1]}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\..*).*)"],
};
