// 리뷰를 모으고 답글을 다는 도구(asc-reviews)의 주소. 개발자의 맥에서 돌아 꺼져 있을 수 있다.
export const REVIEWS_ORIGIN = "https://reviews.ninjaturtle.win";
export const REVIEWS_URL = `${REVIEWS_ORIGIN}/public/reviews.json`;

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
