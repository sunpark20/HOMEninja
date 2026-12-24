import { randomUUID } from "node:crypto";
import type { Apple, Owner } from "./apple.ts";
import { summarize } from "./donations.ts";
import { type Look, parseLook } from "./looks.ts";
import { issueToken, readToken } from "./session.ts";

export type Database = {
  query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
};

// 새 별명과 한마디는 *_pending에 두었다가 개발자가 확인하면 nick, word로 옮긴다. NULL이면 확인할 것이 없다.
// environment를 함께 두어 Sandbox 결제로 생긴 고양이가 실제 행성에 나오지 않게 한다.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS cats (
  id text PRIMARY KEY,
  bundle_id text NOT NULL,
  environment text NOT NULL,
  app_transaction_id text NOT NULL,
  total integer NOT NULL,
  monthly_until bigint NOT NULL,
  nick text NOT NULL DEFAULT '',
  word text NOT NULL DEFAULT '',
  nick_pending text,
  word_pending text,
  coat smallint NOT NULL DEFAULT 0,
  mark smallint NOT NULL DEFAULT 0,
  ink smallint NOT NULL DEFAULT 1,
  -- 신고는 횟수만 센다. 누가 했는지는 받지 않는다.
  reports integer NOT NULL DEFAULT 0,
  hidden boolean NOT NULL DEFAULT false,
  -- 별명과 한마디를 더는 쓸 수 없게 막은 고양이
  muted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bundle_id, environment, app_transaction_id)
)`;

export type MyCat = Look & { id: string; total: number; monthly: boolean; waiting: boolean; muted: boolean };

/** 누구나 받는 목록에 들어가는 값. 후원 금액은 넣지 않는다. */
export type PublicCat = Look & { id: string; tall: number };

/** 한 번에 보여 주는 고양이 수. 행성 페이지는 1,020마리까지 매끄러운 것을 확인했다. */
const SHOWN_MAX = 1_000;

/** 1,000원이 1이고 후원이 10배가 될 때마다 키가 2배다. 행성 페이지의 tall과 같다. */
const tall = (total: number) => Math.round((Math.max(total, 1000) / 1000) ** Math.log10(2) * 10) / 10;

const ACTIONS = {
  "approve-nick": "nick = nick_pending, nick_pending = NULL",
  "reject-nick": "nick_pending = NULL",
  "approve-word": "word = word_pending, word_pending = NULL",
  "reject-word": "word_pending = NULL",
  "clear-reports": "reports = 0",
  hide: "hidden = true, reports = 0",
  show: "hidden = false",
  mute: "muted = true, nick = '', word = '', nick_pending = NULL, word_pending = NULL, reports = 0",
  unmute: "muted = false",
};
export type Action = keyof typeof ACTIONS;
export const isAction = (value: unknown): value is Action => typeof value === "string" && Object.hasOwn(ACTIONS, value);

type Options = {
  db: Database;
  apple: Apple;
  secret: string;
  /** 이 환경의 결제로 생긴 고양이만 공개한다. */
  shows: string;
  now?: () => number;
};

export function createPlanet({ db, apple, secret, shows, now = Date.now }: Options) {
  const keys = ({ app, environment, appTransactionId }: Owner) => [app.bundleId, environment, appTransactionId];

  async function donated(owner: Owner, localTransactions: string[] = []) {
    return summarize(owner.app, await apple.history(owner, localTransactions));
  }

  async function mine(token: string): Promise<MyCat | null> {
    const id = readToken(token, secret, now());
    if (!id) return null;
    const { rows: [cat] } = await db.query("SELECT * FROM cats WHERE id = $1 AND total > 0", [id]);
    if (!cat) return null;
    return {
      id,
      total: Number(cat.total),
      monthly: Number(cat.monthly_until) > now(),
      nick: String(cat.nick_pending ?? cat.nick),
      word: String(cat.word_pending ?? cat.word),
      muted: Boolean(cat.muted),
      waiting: Boolean(cat.nick_pending || cat.word_pending),
      coat: Number(cat.coat),
      mark: Number(cat.mark),
      ink: Number(cat.ink),
    };
  }

  return {
    mine,

    /** 앱에서 "고양이 행성"을 눌렀을 때. 후원한 적이 있으면 고양이를 만들거나 찾아 열쇠를 준다. */
    async enter(proof: string, localTransactions: string[] = []): Promise<string | null> {
      const owner = await apple.ownerFromApp(proof);
      const { total, monthlyUntil } = await donated(owner, localTransactions);
      const values = [...keys(owner), total, monthlyUntil];
      const { rows: [cat] } = total > 0
        ? await db.query(
          `INSERT INTO cats (bundle_id, environment, app_transaction_id, total, monthly_until, id)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (bundle_id, environment, app_transaction_id)
           DO UPDATE SET total = excluded.total, monthly_until = excluded.monthly_until
           RETURNING id`,
          [...values, randomUUID()],
        )
        : await db.query(
          `UPDATE cats SET total = $4, monthly_until = $5
           WHERE bundle_id = $1 AND environment = $2 AND app_transaction_id = $3 RETURNING id`,
          values,
        );
      return total > 0 ? issueToken(String(cat.id), secret, now()) : null;
    },

    /** 갱신, 환불 등을 알리는 Apple의 알림. 고양이를 만들지 않은 사람의 것은 저장하지 않는다. */
    async notified(payload: string) {
      const owner = await apple.ownerFromNotification(payload);
      if (!owner) return;
      const where = "WHERE bundle_id = $1 AND environment = $2 AND app_transaction_id = $3";
      const { rows } = await db.query(`SELECT 1 FROM cats ${where}`, keys(owner));
      if (rows.length === 0) return;
      const { total, monthlyUntil } = await donated(owner);
      await db.query(`UPDATE cats SET total = $4, monthly_until = $5 ${where}`, [...keys(owner), total, monthlyUntil]);
    },

    /** 모습은 바로 바뀌고, 새 별명과 한마디는 확인을 기다린다. 지우는 것은 바로 된다. */
    async dress(token: string, value: unknown): Promise<MyCat | null> {
      const look = parseLook(value);
      const cat = await mine(token);
      if (!cat) return null;
      const nick = cat.muted ? cat.nick : look.nick;
      const word = cat.monthly && !cat.muted ? look.word : cat.word;
      await db.query(
        `UPDATE cats SET coat = $2, mark = $3, ink = $4,
           nick_pending = CASE WHEN $5 IN ('', nick) THEN NULL ELSE $5 END,
           nick = CASE WHEN $5 = '' THEN '' ELSE nick END,
           word_pending = CASE WHEN $6 IN ('', word) THEN NULL ELSE $6 END,
           word = CASE WHEN $6 = '' THEN '' ELSE word END
         WHERE id = $1`,
        [cat.id, look.coat, look.mark, look.ink, nick, word],
      );
      return mine(token);
    },

    /** 누구나 보는 목록. 확인한 별명과 한마디만 들어간다. */
    async list(): Promise<{ count: number; cats: PublicCat[] }> {
      const open = "FROM cats WHERE total > 0 AND NOT hidden AND environment = $1";
      const { rows: [{ count }] } = await db.query(`SELECT count(*) AS count ${open}`, [shows]);
      const { rows } = await db.query(
        `SELECT id, total, monthly_until, nick, word, coat, mark, ink ${open} ORDER BY created_at DESC LIMIT ${SHOWN_MAX}`,
        [shows],
      );
      return {
        count: Number(count),
        cats: rows.map((cat) => ({
          id: String(cat.id),
          tall: tall(Number(cat.total)),
          nick: String(cat.nick),
          word: Number(cat.monthly_until) > now() ? String(cat.word) : "",
          coat: Number(cat.coat),
          mark: Number(cat.mark),
          ink: Number(cat.ink),
        })),
      };
    },

    async report(id: string) {
      await db.query("UPDATE cats SET reports = LEAST(reports + 1, 999) WHERE id = $1 AND (nick <> '' OR word <> '')", [id]);
    },

    /** 개발자가 볼 것: 확인을 기다리는 글, 신고된 고양이, 숨기거나 막은 고양이 */
    async review() {
      const { rows } = await db.query(
        `SELECT id, bundle_id, environment, nick, word, nick_pending, word_pending, reports, hidden, muted FROM cats
         WHERE nick_pending IS NOT NULL OR word_pending IS NOT NULL OR reports > 0 OR hidden OR muted
         ORDER BY reports DESC, created_at LIMIT 200`,
      );
      return rows;
    },

    /** seen은 개발자가 화면에서 본 글이다. 그 사이 글이 바뀌었으면 승인하지 않고 false를 준다. */
    async moderate(id: string, action: Action, seen = ""): Promise<boolean> {
      const field = action.startsWith("approve-") ? `${action.slice("approve-".length)}_pending` : null;
      const { rows } = await db.query(
        `UPDATE cats SET ${ACTIONS[action]} WHERE id = $1 ${field ? `AND ${field} = $2` : ""} RETURNING id`,
        field ? [id, seen] : [id],
      );
      return rows.length > 0;
    },

    /** 고양이와 저장한 자료를 모두 지운다. */
    async leave(token: string): Promise<boolean> {
      const id = readToken(token, secret, now());
      if (!id) return false;
      await db.query("DELETE FROM cats WHERE id = $1", [id]);
      return true;
    },
  };
}

export type Planet = ReturnType<typeof createPlanet>;
