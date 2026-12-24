import { createHash, timingSafeEqual } from "node:crypto";
import { isAction, type Planet } from "./planet.ts";

const BODY_MAX = 1_000_000;

class BadRequest extends Error {
  name = "BadRequest";
}

type Open = () => Planet | Promise<Planet>;

const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

async function body(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > BODY_MAX) throw new BadRequest();
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object") return value;
  } catch {
    // 아래에서 함께 거절한다.
  }
  throw new BadRequest();
}

function string(value: unknown) {
  if (typeof value !== "string" || !value) throw new BadRequest();
  return value;
}

const token = (request: Request) => request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";

async function answer(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    // 라우트마다 코드가 따로 묶여 같은 클래스도 서로 다를 수 있으므로 instanceof 대신 이름으로 가린다.
    const { name, message } = error as Error;
    if (name === "BadRequest") return json({ error: "bad-request" }, 400);
    if (name === "InvalidProof") return json({ error: "invalid-proof" }, 400);
    if (name === "InvalidLook") return json({ error: "invalid-look", message }, 400);
    // 증명과 거래 번호가 기록에 남지 않도록 종류만 적는다. 알림은 500을 받으면 Apple이 다시 보낸다.
    console.error("planet", name);
    return json({ error: "unavailable" }, 500);
  }
}

/** 개발자 비밀번호. 짧거나 없으면 아무도 들어갈 수 없다. */
function isDeveloper(request: Request, password: string) {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return password.length >= 20 && timingSafeEqual(hash(token(request)), hash(password));
}

const expired = () => json({ error: "expired" }, 401);

/** 요청과 응답만 다룬다. 표준 Request, Response만 써서 다른 곳으로도 옮길 수 있다. */
export const handlers = {
  enter: (open: Open, request: Request) => answer(async () => {
    const { proof, transactions } = await body(request);
    const local = Array.isArray(transactions) ? transactions.map(string) : [];
    return json({ token: await (await open()).enter(string(proof), local) });
  }),

  notified: (open: Open, request: Request) => answer(async () => {
    await (await open()).notified(string((await body(request)).signedPayload));
    return json({});
  }),

  mine: (open: Open, request: Request) => answer(async () => {
    const cat = await (await open()).mine(token(request));
    return cat ? json(cat) : expired();
  }),

  dress: (open: Open, request: Request) => answer(async () => {
    const cat = await (await open()).dress(token(request), await body(request));
    return cat ? json(cat) : expired();
  }),

  leave: (open: Open, request: Request) => answer(async () =>
    (await (await open()).leave(token(request))) ? json({}) : expired()),

  // 방문자가 몰려도 CDN이 답하고, 함수는 5분에 한 번쯤만 돈다. 함수가 실패하면 CDN이 전에 받은 목록을 하루까지 준다.
  list: (open: Open) => answer(async () => Response.json(await (await open()).list(), {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600, stale-if-error=86400" },
  })),

  report: (open: Open, request: Request) => answer(async () => {
    await (await open()).report(string((await body(request)).id));
    return json({});
  }),

  review: (open: Open, request: Request, password: string) => answer(async () =>
    isDeveloper(request, password) ? json(await (await open()).review()) : expired()),

  moderate: (open: Open, request: Request, password: string) => answer(async () => {
    if (!isDeveloper(request, password)) return expired();
    const { id, action, seen } = await body(request);
    if (!isAction(action)) throw new BadRequest();
    const done = await (await open()).moderate(string(id), action, typeof seen === "string" ? seen : "");
    return done ? json({}) : json({ error: "changed" }, 409);
  }),
};
