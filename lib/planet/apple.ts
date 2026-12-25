import { X509Certificate } from "node:crypto";
import {
  AppStoreServerAPIClient,
  Environment,
  GetTransactionHistoryVersion,
  SignedDataVerifier,
} from "@apple/app-store-server-library";
import type { Validator } from "@apple/app-store-server-library/dist/models/Validator";
import { APPLE_ROOT_G3 } from "./apple-root.ts";
import { APPLE_SAMPLE } from "./apple-sample.ts";
import { findApp, planetApps, type PlanetApp } from "./apps.ts";
import type { Donation } from "./donations.ts";

/** 고양이의 주인. appTransactionId는 Apple이 계정과 앱마다 하나씩 주며 다시 설치해도 같다. */
export type Owner = { app: PlanetApp; environment: Environment; appTransactionId: string };

/** 증명이 가짜이거나 읽을 수 없을 때. Apple에 연결하지 못한 것과 구별한다. */
export class InvalidProof extends Error {
  name = "InvalidProof";
}

export type Apple = {
  /** localTransactions는 가상 스토어에서만 쓴다. */
  ownerFromApp(proof: string): Promise<Owner>;
  /** 이 알림이 가리키는 후원자. 거래와 관계없는 알림이면 null */
  ownerFromNotification(payload: string): Promise<Owner | null>;
  history(owner: Owner, localTransactions: string[]): Promise<Donation[]>;
};

type Key = { key: string; keyId: string; issuerId: string };

type Options = {
  /** Xcode 가상 스토어의 증명을 받는다. 서명을 확인하지 않으므로 배포한 곳에서 켜면 안 된다. */
  allowsLocal: boolean;
  key: Key | null;
  roots?: Buffer[];
  /** 인증서 폐기 여부를 Apple에 물어보는지 */
  checksOnline?: boolean;
};

/** 서명을 확인하기 전에 어느 앱, 어느 환경인지만 엿본다. 이 값은 믿지 않고 검증기를 고르는 데만 쓴다. */
function peek(jws: string): Record<string, unknown> {
  try {
    const value = JSON.parse(Buffer.from(jws.split(".")[1], "base64url").toString("utf8"));
    if (value && typeof value === "object") return value;
  } catch {
    // 아래에서 함께 거절한다.
  }
  throw new InvalidProof("읽을 수 없는 증명");
}

const ES256 = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };

/** Apple 라이브러리와 같은 시계 오차를 봐준다. */
const MAX_SKEW = 60_000;

/** 통과한 인증서 사슬. 어느 뿌리 인증서로 확인했는지까지 함께 적는다. */
const chains = new Map<string, { key: CryptoKey; from: number; to: number }>();

/**
 * 거래마다 같은 인증서가 붙어 오는데, 라이브러리는 폐기 조회를 끄면 매번 사슬을 처음부터 확인한다.
 * 한 번 통과한 사슬을 기억해 그다음부터는 유효 기간과 서명만 확인한다. 사슬 확인은 그대로 라이브러리가 한다.
 */
class QuickVerifier extends SignedDataVerifier {
  readonly #roots = this.rootCertificates.map(({ fingerprint256 }) => fingerprint256).join();

  protected override async verifyJWT<T>(jws: string, validator: Validator<T>, dateOf: (payload: T) => Date): Promise<T> {
    // 가상 스토어는 서명이 없고, 폐기 조회는 라이브러리가 15분마다 다시 한다.
    if (this.environment === Environment.XCODE || this.enableOnlineChecks) return super.verifyJWT(jws, validator, dateOf);

    const [head, body, signature, ...rest] = jws.split(".");
    if (!signature || rest.length) throw new Error("모양이 다른 증명");
    const payload: unknown = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!validator.validate(payload)) throw new Error("내용이 다른 증명");

    const date = dateOf(payload);
    const id = `${this.#roots} ${head}`;
    const known = chains.get(id);
    const chain = known ?? await this.#open(head, date);
    if (!(date.getTime() >= chain.from - MAX_SKEW && date.getTime() <= chain.to + MAX_SKEW)) throw new Error("기간이 지난 인증서");
    if (!await crypto.subtle.verify(ES256, chain.key, Buffer.from(signature, "base64url"), Buffer.from(`${head}.${body}`))) {
      throw new Error("서명이 다른 증명");
    }
    // 서명까지 맞은 것만 기억해, 아무나 보낸 값으로 기억이 늘어나지 않게 한다.
    if (!known) chains.set(id, chain);
    return payload;
  }

  async #open(head: string, date: Date) {
    const { alg, x5c } = JSON.parse(Buffer.from(head, "base64url").toString("utf8"));
    if (alg !== "ES256" || !Array.isArray(x5c) || x5c.length !== 3) throw new Error("머리말이 다른 증명");
    const [leaf, intermediate] = x5c.slice(0, 2).map((der) => new X509Certificate(Buffer.from(der, "base64")));
    const key = await this.verifyCertificateChain(this.rootCertificates, leaf, intermediate, date);
    const certificates = [leaf, intermediate];
    return {
      key: await crypto.subtle.importKey("spki", key.export({ type: "spki", format: "der" }), ES256, false, ["verify"]),
      from: Math.max(...certificates.map(({ validFrom }) => Date.parse(validFrom))),
      to: Math.min(...certificates.map(({ validTo }) => Date.parse(validTo))),
    };
  }
}

export function createApple({ allowsLocal, key, roots = [APPLE_ROOT_G3], checksOnline = true }: Options): Apple {
  const verifiers = new Map<string, SignedDataVerifier>();

  function verifierFor(bundleId: unknown, environment: unknown) {
    const app = findApp(bundleId);
    const allowed: unknown[] = [Environment.PRODUCTION, Environment.SANDBOX];
    if (allowsLocal) allowed.push(Environment.XCODE);
    if (!app || !allowed.includes(environment)) throw new InvalidProof("모르는 앱이나 환경");

    const known = environment as Environment;
    const id = `${known} ${app.bundleId}`;
    let verifier = verifiers.get(id);
    if (!verifier) {
      verifier = new QuickVerifier(roots, checksOnline, known, app.bundleId, app.appAppleId);
      verifiers.set(id, verifier);
    }
    return { app, environment: known, verifier };
  }

  async function verified<T>(work: Promise<T>): Promise<T> {
    try {
      return await work;
    } catch (error) {
      throw new InvalidProof("확인되지 않는 증명", { cause: error });
    }
  }

  async function transaction(jws: string, verifier: SignedDataVerifier) {
    return verified(verifier.verifyAndDecodeTransaction(jws));
  }

  return {
    async ownerFromApp(proof) {
      const seen = peek(proof);
      const { app, environment, verifier } = verifierFor(seen.bundleId, seen.receiptType);
      const { appTransactionId } = await verified(verifier.verifyAndDecodeAppTransaction(proof));
      if (!appTransactionId) throw new InvalidProof("계정 번호가 없는 증명");
      return { app, environment, appTransactionId };
    },

    async ownerFromNotification(payload) {
      const data = peek(payload).data as Record<string, unknown> | undefined;
      if (!data) return null;
      const { app, environment, verifier } = verifierFor(data.bundleId, data.environment);
      const notification = await verified(verifier.verifyAndDecodeNotification(payload));
      const signed = notification.data?.signedTransactionInfo;
      if (!signed) return null;
      const { appTransactionId } = await transaction(signed, verifier);
      return appTransactionId ? { app, environment, appTransactionId } : null;
    },

    async history({ app, environment, appTransactionId }, localTransactions) {
      const { verifier } = verifierFor(app.bundleId, environment);
      if (environment === Environment.XCODE) {
        return Promise.all(localTransactions.map((jws) => transaction(jws, verifier)));
      }
      if (!key) throw new Error("App Store Server API 키가 없습니다.");
      const client = new AppStoreServerAPIClient(key.key, key.keyId, key.issuerId, app.bundleId, environment);
      const signed: string[] = [];
      let revision: string | null = null;
      for (;;) {
        const page = await client.getTransactionHistory(appTransactionId, revision, {}, GetTransactionHistoryVersion.V2);
        signed.push(...(page.signedTransactions ?? []));
        if (!page.hasMore || !page.revision) break;
        revision = page.revision;
      }
      // 하나씩 확인해야 앞에서 기억한 인증서를 다음 거래가 쓴다.
      const donations: Donation[] = [];
      for (const jws of signed) donations.push(await transaction(jws, verifier));
      return donations;
    },
  };
}

/** Apple이 지금 쓰는 인증서를 미리 확인해 둔다. 실패해도 요청이 올 때 처음부터 확인하므로 괜찮다. */
export async function warmUp(key: Key | null = null) {
  const apple = createApple({ allowsLocal: false, key, checksOnline: false });
  // Apple에 물어보는 준비까지만 하고 끝난다. Workers는 깨어나는 동안 밖으로 연결하지 못한다.
  if (key) await apple.history({ app: planetApps[0], environment: Environment.PRODUCTION, appTransactionId: "0" }, []).catch(() => null);
  return apple.ownerFromNotification(APPLE_SAMPLE).then(() => true, () => false);
}
