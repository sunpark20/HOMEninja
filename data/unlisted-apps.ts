import type { Platform } from "@/types/app";

// 출시 전이라 0.shipping에 없지만 privacy/support URL을 유지하고 홈의 개인용 목록에 이름을 보이는 앱.
// 새 앱은 여기에 추가하지 않는다. 카탈로그 앱의 원천은 shipping.yml이다.
export const ytdi = {
  id: "ytdi",
  displayName: "YTDI",
  displayNameKo: "YTDI",
  platforms: ["ios"] as Platform[],
  languages: ["ko"],
  status: "unreleased" as const,
  downloads: [],
  reporting: {
    url: "https://github.com/sunpark20/errorreport/issues/new?template=ytdi-bug.yml&version=unknown&build=unknown&os=unknown&device=unknown&diagnostics=unknown",
  },
  distributionUrl: "https://github.com/sunpark20/ytdi-releases",
};
