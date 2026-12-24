import type { PlanetApp } from "./apps.ts";

/** Apple의 거래에서 계산에 필요한 값 */
export type Donation = {
  transactionId?: string;
  productId?: string;
  revocationDate?: number;
  expiresDate?: number;
};

/** 늘 전체 거래로 처음부터 센다. 같은 거래가 여러 번 와도 한 번이고, 환불된 거래는 빠진다. */
export function summarize(app: PlanetApp, transactions: Donation[]) {
  const unique = new Map<string, Donation>();
  for (const transaction of transactions) {
    if (!transaction.transactionId) continue;
    const known = unique.get(transaction.transactionId);
    if (!known?.revocationDate) unique.set(transaction.transactionId, transaction);
  }

  let total = 0;
  let monthlyUntil = 0;
  for (const { productId = "", revocationDate, expiresDate = 0 } of unique.values()) {
    if (revocationDate) continue;
    total += app.tips[productId] ?? app.monthly[productId] ?? 0;
    if (productId in app.monthly) monthlyUntil = Math.max(monthlyUntil, expiresDate);
  }
  return { total, monthlyUntil };
}
