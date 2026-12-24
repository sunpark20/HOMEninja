import {
  AppStoreServerAPIClient,
  Environment,
  GetTransactionHistoryVersion,
  SignedDataVerifier,
} from "@apple/app-store-server-library";
import { APPLE_ROOT_G3 } from "./apple-root.ts";
import { findApp, type PlanetApp } from "./apps.ts";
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
      verifier = new SignedDataVerifier(roots, checksOnline, known, app.bundleId, app.appAppleId);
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
      return Promise.all(signed.map((jws) => transaction(jws, verifier)));
    },
  };
}
