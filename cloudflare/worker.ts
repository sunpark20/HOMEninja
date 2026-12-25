// 이 순서를 바꾸면 안 된다. quiet-random이 Apple 라이브러리보다 먼저 실행돼야 한다.
import "./quiet-random.ts";
import { env as deployed } from "cloudflare:workers";
import { Environment } from "@apple/app-store-server-library";
import { createApple, warmUp } from "../lib/planet/apple.ts";
import { handlers } from "../lib/planet/http.ts";
import { createPlanet, type Database } from "../lib/planet/planet.ts";

delete (globalThis.crypto as Partial<Crypto>).getRandomValues;

// 깨어나는 동안의 계산은 요청마다 10ms인 무료 제한에 들지 않는다. 무거운 인증서 확인을 여기서 해 둔다.
await warmUp(appleKey(deployed as Env));

type Statement = { bind(...values: unknown[]): Statement; all(): Promise<{ results: Record<string, unknown>[] }> };

type Env = {
  DB: { prepare(sql: string): Statement };
  LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** 내 컴퓨터에서 돌릴 때만 명령어로 준다. 가상 스토어의 확인되지 않는 증명을 받으므로 배포한 곳에 두면 안 된다. */
  LOCAL?: string;
  APPLE_IAP_KEY?: string;
  APPLE_IAP_KEY_ID?: string;
  APPLE_IAP_ISSUER_ID?: string;
  PLANET_SECRET?: string;
  PLANET_ADMIN_PASSWORD?: string;
};

function appleKey({ APPLE_IAP_KEY: key, APPLE_IAP_KEY_ID: keyId, APPLE_IAP_ISSUER_ID: issuerId }: Env) {
  return key && keyId && issuerId ? { key, keyId, issuerId } : null;
}

function open(env: Env) {
  const secret = env.PLANET_SECRET ?? (env.LOCAL ? "local-only" : "");
  if (!secret) throw new Error("PLANET_SECRET이 없습니다.");
  const db: Database = {
    query: async (sql, values = []) => ({ rows: (await env.DB.prepare(sql).bind(...values).all()).results }),
  };
  return createPlanet({
    db,
    secret,
    // 폐기 조회는 끈다. Apple의 조회 서버가 Workers의 요청을 거절한다. 서명과 Apple 인증서 사슬은 그대로 확인한다.
    apple: createApple({ allowsLocal: Boolean(env.LOCAL), key: appleKey(env), checksOnline: false }),
    shows: env.LOCAL ? Environment.XCODE : Environment.PRODUCTION,
  });
}

// 확인한 인증서를 다음 요청에서도 쓰도록 한 번만 만든다.
let opened: ReturnType<typeof open> | undefined;

function route(request: Request, env: Env): Promise<Response> | null {
  const planet = async () => (opened ??= open(env));
  const password = env.PLANET_ADMIN_PASSWORD ?? (env.LOCAL ? "local-only-password-1234" : "");
  switch (`${request.method} ${new URL(request.url).pathname}`) {
    case "GET /api/planet/cats": return handlers.list(planet);
    case "POST /api/planet/enter": return handlers.enter(planet, request);
    case "GET /api/planet/me": return handlers.mine(planet, request);
    case "PUT /api/planet/me": return handlers.dress(planet, request);
    case "DELETE /api/planet/me": return handlers.leave(planet, request);
    case "POST /api/planet/report": return handlers.report(planet, request);
    case "POST /api/planet/notifications": return handlers.notified(planet, request);
    case "GET /api/planet/admin": return handlers.review(planet, request, password);
    case "POST /api/planet/admin": return handlers.moderate(planet, request, password);
    default: return null;
  }
}

/** 공개 목록과 Apple의 알림은 막지 않는다. */
const isOpen = (path: string) => path === "/api/planet/cats" || path === "/api/planet/notifications";

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!isOpen(new URL(request.url).pathname)) {
      const { success } = await env.LIMITER.limit({ key: request.headers.get("cf-connecting-ip") ?? "" });
      if (!success) return Response.json({ error: "busy" }, { status: 429 });
    }
    return (await route(request, env)) ?? Response.json({ error: "not-found" }, { status: 404 });
  },
};

export default worker;
