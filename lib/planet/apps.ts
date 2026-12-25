// 고양이 행성을 쓰는 앱과 후원 상품. 다른 앱을 더할 때는 여기에만 적는다.
// 금액은 결제한 나라와 관계없이 원화로 센다. 월 후원도 갱신될 때마다 한 번씩 더해진다.

export type PlanetApp = {
  bundleId: string;
  appAppleId: number;
  tips: Record<string, number>;
  monthly: Record<string, number>;
};

export const planetApps: PlanetApp[] = [
  {
    bundleId: "com.spamcall070.app",
    appAppleId: 6762326707,
    tips: {
      "com.spamcall070.app.tip.1000": 1_000,
      "com.spamcall070.app.tip.5000": 5_000,
      "com.spamcall070.app.tip.10000": 10_000,
      "com.spamcall070.app.tip.50000": 50_000,
      "com.spamcall070.app.tip.100000": 100_000,
    },
    monthly: {
      "com.spamcall070.app.supporter.monthly.1000": 1_000,
      "com.spamcall070.app.supporter.monthly.3000": 3_000,
      "com.spamcall070.app.supporter.monthly.5000": 5_000,
    },
  },
  {
    bundleId: "com.callninja.app",
    appAppleId: 6762523084,
    tips: {
      "com.callninja.app.tip.1000": 1_000,
      "com.callninja.app.tip.5000": 5_000,
      "com.callninja.app.tip.10000": 10_000,
      "com.callninja.app.tip.50000": 50_000,
      "com.callninja.app.tip.100000": 100_000,
    },
    monthly: {
      "com.callninja.app.supporter.monthly.1000": 1_000,
      "com.callninja.app.supporter.monthly.3000": 3_000,
      "com.callninja.app.supporter.monthly.5000": 5_000,
    },
  },
];

export const findApp = (bundleId: unknown) => planetApps.find((app) => app.bundleId === bundleId);
