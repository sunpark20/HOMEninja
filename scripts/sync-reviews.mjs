// 배포할 때 리뷰 도구가 꺼져 있어도 보여줄 사본을 받는다: node scripts/sync-reviews.mjs
import { writeFileSync } from "node:fs";

const response = await fetch("https://reviews.ninjaturtle.win/public/reviews.json");
if (!response.ok) throw new Error(`Reviews ${response.status}`);
const { reviews } = await response.json();
const rows = reviews.map((review) => `  ${JSON.stringify(review)}`).join(",\n");
writeFileSync(new URL("../data/reviews.snapshot.json", import.meta.url), `[\n${rows}\n]\n`);
console.log(`${reviews.length} reviews`);
