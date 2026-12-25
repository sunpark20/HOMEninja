// 배포할 때 리뷰 도구가 답하지 않아도 보여줄 사본을 받는다: node scripts/sync-reviews.mjs
import { writeFileSync } from "node:fs";

const response = await fetch("https://asc-reviews.sun-park20-10c.workers.dev/public/reviews.json");
if (!response.ok) throw new Error(`Reviews ${response.status}`);
const { reviews } = await response.json();
const rows = reviews.map((review) => `  ${JSON.stringify(review)}`).join(",\n");
writeFileSync(new URL("../data/reviews.snapshot.json", import.meta.url), `[\n${rows}\n]\n`);
console.log(`${reviews.length} reviews`);
