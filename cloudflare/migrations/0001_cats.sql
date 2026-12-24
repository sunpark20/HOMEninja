-- 새 별명과 한마디는 *_pending에 두었다가 개발자가 확인하면 nick, word로 옮긴다. NULL이면 확인할 것이 없다.
-- environment를 함께 두어 Sandbox 결제로 생긴 고양이가 실제 행성에 나오지 않게 한다.
CREATE TABLE cats (
  id TEXT PRIMARY KEY,
  bundle_id TEXT NOT NULL,
  environment TEXT NOT NULL,
  app_transaction_id TEXT NOT NULL,
  total INTEGER NOT NULL,
  monthly_until INTEGER NOT NULL,
  nick TEXT NOT NULL DEFAULT '',
  word TEXT NOT NULL DEFAULT '',
  nick_pending TEXT,
  word_pending TEXT,
  coat INTEGER NOT NULL DEFAULT 0,
  mark INTEGER NOT NULL DEFAULT 0,
  ink INTEGER NOT NULL DEFAULT 1,
  -- 신고는 횟수만 센다. 누가 했는지는 받지 않는다.
  reports INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  -- 별명과 한마디를 더는 쓸 수 없게 막은 고양이
  muted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (bundle_id, environment, app_transaction_id)
);

-- 공개 목록을 만들어 둔 것. 방문자마다 고양이를 모두 읽지 않고 이 한 줄만 읽는다.
CREATE TABLE public_list (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  body TEXT NOT NULL,
  made_at INTEGER NOT NULL
);
