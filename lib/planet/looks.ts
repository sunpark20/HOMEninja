// 털색, 무늬, 무늬 색의 개수는 행성 페이지의 COATS, MARKS, INKS와 같아야 한다.
export const LOOK_COUNTS = { coat: 8, mark: 5, ink: 8 };
export const NICK_MAX = 10;
export const WORD_MAX = 20;

export type Look = { nick: string; word: string; coat: number; mark: number; ink: number };

export class InvalidLook extends Error {
  name = "InvalidLook";
}

const characters = new Intl.Segmenter("ko", { granularity: "grapheme" });

function text(value: unknown, max: number) {
  if (typeof value !== "string" || value.length > max * 16) throw new InvalidLook("글자가 너무 깁니다.");
  const clean = value.normalize("NFC").replace(/\s+/gu, " ").trim();
  // 보이지 않는 글자와 글자 방향을 뒤집는 문자를 막는다. 그림 문자를 잇는 U+200D만 둔다.
  if (/(?!\u200d)\p{C}/u.test(clean)) throw new InvalidLook("쓸 수 없는 글자가 있습니다.");
  if ([...characters.segment(clean)].length > max) throw new InvalidLook("글자가 너무 깁니다.");
  return clean;
}

function choice(value: unknown, count: number) {
  if (!Number.isInteger(value) || (value as number) < 0 || (value as number) >= count) {
    throw new InvalidLook("고를 수 없는 모습입니다.");
  }
  return value as number;
}

export function parseLook(value: unknown): Look {
  const look = (value ?? {}) as Record<string, unknown>;
  return {
    nick: text(look.nick ?? "", NICK_MAX),
    word: text(look.word ?? "", WORD_MAX),
    coat: choice(look.coat, LOOK_COUNTS.coat),
    mark: choice(look.mark, LOOK_COUNTS.mark),
    ink: choice(look.ink, LOOK_COUNTS.ink),
  };
}
