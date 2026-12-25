import { REVIEWS_URL, type Review } from "./reviews";
import snapshot from "./reviews.snapshot.json";

/**
 * 10분마다 새로 받는다. 받지 못하면 오류를 던져 Next.js가 마지막으로 만든 페이지를 계속 주게 한다.
 * 빌드할 때는 남은 페이지가 없으므로 저장해 둔 사본(`scripts/sync-reviews.mjs`)을 쓴다.
 */
export async function getReviews(): Promise<Review[]> {
  try {
    const response = await fetch(REVIEWS_URL, {
      headers: { "User-Agent": "homeninja/1.0 (+https://ninjaturtle.win)" },
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Reviews ${response.status}`);
    const { reviews } = await response.json();
    if (!Array.isArray(reviews)) throw new Error("Reviews are not a list");
    return reviews;
  } catch (error) {
    if (process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return snapshot;
    throw error;
  }
}
