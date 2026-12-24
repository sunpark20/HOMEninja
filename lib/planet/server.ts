import { Environment } from "@apple/app-store-server-library";
import { createApple } from "./apple.ts";
import { createPlanet, type Database, type Planet } from "./planet.ts";

/** `next dev`로 내 컴퓨터에서 돌릴 때만 참이다. 가상 스토어의 증명은 서명을 확인할 수 없어 이때만 받는다. */
const isLocal = process.env.NODE_ENV === "development" && !process.env.VERCEL;

async function openDatabase(): Promise<Database> {
  // 실제 행성은 Cloudflare(cloudflare/)에 있다. Vercel을 쓰게 되면 여기에 SQLite 호환 저장소를 연결한다.
  if (!isLocal) throw new Error("저장소가 연결되지 않았습니다.");
  const { openSqlite } = await import("./sqlite.ts");
  return openSqlite(".planet-data.sqlite");
}

async function start(): Promise<Planet> {
  const { APPLE_IAP_KEY, APPLE_IAP_KEY_ID, APPLE_IAP_ISSUER_ID, PLANET_SECRET } = process.env;
  const secret = PLANET_SECRET ?? (isLocal ? "local-only" : "");
  if (secret === "") throw new Error("PLANET_SECRET이 없습니다.");
  const key = APPLE_IAP_KEY && APPLE_IAP_KEY_ID && APPLE_IAP_ISSUER_ID
    ? { key: APPLE_IAP_KEY, keyId: APPLE_IAP_KEY_ID, issuerId: APPLE_IAP_ISSUER_ID }
    : null;
  return createPlanet({
    db: await openDatabase(),
    apple: createApple({ allowsLocal: isLocal, key }),
    secret,
    shows: isLocal ? Environment.XCODE : Environment.PRODUCTION,
  });
}

export const adminPassword = process.env.PLANET_ADMIN_PASSWORD ?? (isLocal ? "local-only-password-1234" : "");

// 개발 서버가 파일을 다시 읽어도 저장소를 두 번 열지 않게 한다.
const shared = globalThis as { planet?: Promise<Planet> };

export function getPlanet() {
  shared.planet ??= start().catch((error) => {
    shared.planet = undefined;
    throw error;
  });
  return shared.planet;
}
