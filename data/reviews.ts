// 리뷰를 모으고 답글을 다는 도구(asc-reviews, Cloudflare Worker)의 주소. 로그인과 답글 칸은 여기에만 있다.
export const REVIEWS_ORIGIN = "https://reviews.ninjaturtle.win";
// 같은 도구의 공개 사본. ninjaturtle.win의 봇 차단이 홈 서버를 막은 적이 있어 그 도메인을 거치지 않는다.
export const REVIEWS_URL = "https://asc-reviews.sun-park20-10c.workers.dev/public/reviews.json";

export type Review = {
  key: string;
  appId: string;
  app: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  country: string | null;
  reply: string | null;
};
