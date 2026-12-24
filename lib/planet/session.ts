import { createHmac, timingSafeEqual } from "node:crypto";

/** 앱에서 행성 페이지로 넘어갈 때 쓰는 열쇠. 이 시간이 지나면 앱에서 다시 연다. */
export const SESSION_MS = 30 * 60 * 1000;

const sign = (text: string, secret: string) => createHmac("sha256", secret).update(text).digest();

export function issueToken(catId: string, secret: string, now: number) {
  const body = `${catId}.${now + SESSION_MS}`;
  return `${body}.${sign(body, secret).toString("base64url")}`;
}

export function readToken(token: string, secret: string, now: number): string | null {
  const [catId, until, signature, extra] = token.split(".");
  if (!catId || !until || !signature || extra !== undefined) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(`${catId}.${until}`, secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return Number(until) > now ? catId : null;
}
