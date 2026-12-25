import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createPrivateKey, sign } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createApple, InvalidProof, warmUp } from "../lib/planet/apple.ts";
import { planetApps } from "../lib/planet/apps.ts";
import { summarize } from "../lib/planet/donations.ts";
import { handlers } from "../lib/planet/http.ts";
import { parseLook } from "../lib/planet/looks.ts";
import { createPlanet } from "../lib/planet/planet.ts";
import { issueToken, readToken, SESSION_MS } from "../lib/planet/session.ts";
import { openSqlite } from "../lib/planet/sqlite.ts";

const app = planetApps[0];
const TIP = "com.spamcall070.app.tip.5000";
const MONTHLY = "com.spamcall070.app.supporter.monthly.3000";
const NOW = 1_800_000_000_000;
const LOOK = { nick: "제주바람", word: "", coat: 1, mark: 2, ink: 3 };

const b64 = (value) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
const unsigned = (payload) => `${b64({ alg: "ES256" })}.${b64(payload)}.${b64("x")}`;

const proof = (receiptType, extra = {}) => ({
  receiptType, bundleId: app.bundleId, appAppleId: app.appAppleId, appTransactionId: "A1", receiptCreationDate: Date.now(), ...extra,
});
const purchase = (environment, transactionId, productId, extra = {}) => ({
  environment, transactionId, productId, bundleId: app.bundleId, appTransactionId: "A1", signedDate: Date.now(), ...extra,
});

/** 거래 목록을 마음대로 바꿀 수 있는 가짜 Apple */
async function setup() {
  const db = openSqlite(":memory:");
  const state = { now: NOW, transactions: [], asked: 0 };
  const owner = (id) => ({ app, environment: "Production", appTransactionId: id });
  const apple = {
    ownerFromApp: async (id) => { if (id === "fake") throw new InvalidProof(); return owner(id); },
    ownerFromNotification: async (id) => (id === "none" ? null : owner(id)),
    history: async () => { state.asked++; return state.transactions; },
  };
  const planet = createPlanet({ db, apple, secret: "s", shows: "Production", now: () => state.now });
  const rows = async () => (await db.query("SELECT * FROM cats")).rows;
  return { db, state, planet, rows };
}

test("total counts each purchase once and drops refunds", () => {
  const month = (id, extra) => ({ transactionId: id, productId: MONTHLY, expiresDate: NOW + Number(id), ...extra });
  assert.deepEqual(
    summarize(app, [{ transactionId: "9", productId: TIP }, { transactionId: "9", productId: TIP }, month("1"), month("2")]),
    { total: 11_000, monthlyUntil: NOW + 2 },
  );
  const refunded = { transactionId: "9", productId: TIP, revocationDate: 1 };
  for (const list of [[refunded, { transactionId: "9", productId: TIP }], [{ transactionId: "9", productId: TIP }, refunded]]) {
    assert.equal(summarize(app, list).total, 0);
  }
  assert.deepEqual(summarize(app, [month("1", { revocationDate: 1 })]), { total: 0, monthlyUntil: 0 });
  assert.equal(summarize(app, [{ transactionId: "1", productId: "com.other" }]).total, 0);
});

test("same donor finds the same cat, and sending twice does not grow it", async () => {
  const { state, planet, rows } = await setup();
  assert.equal(await planet.enter("A1"), null);
  assert.equal((await rows()).length, 0);

  state.transactions = [{ transactionId: "1", productId: TIP }];
  const first = await planet.mine(await planet.enter("A1"));
  const again = await planet.mine(await planet.enter("A1"));
  assert.equal(first.id, again.id);
  assert.equal(again.total, 5_000);
  assert.notEqual((await planet.mine(await planet.enter("A2"))).id, first.id);
});

test("notifications grow and shrink existing cats only", async () => {
  const { state, planet, rows } = await setup();
  state.transactions = [{ transactionId: "1", productId: MONTHLY, expiresDate: NOW + 10 }];
  await planet.notified("A1");
  await planet.notified("none");
  assert.equal((await rows()).length, 0);
  assert.equal(state.asked, 0);

  const token = await planet.enter("A1");
  state.transactions = [...state.transactions, { transactionId: "2", productId: MONTHLY, expiresDate: NOW + 20 }];
  await planet.notified("A1");
  assert.equal((await planet.mine(token)).total, 6_000);

  state.transactions = state.transactions.map((t) => ({ ...t, revocationDate: 1 }));
  await planet.notified("A1");
  assert.equal(await planet.mine(token), null);
  assert.equal(await planet.enter("A1"), null);
});

test("new nicknames and words wait for approval", async () => {
  const { db, state, planet, rows } = await setup();
  state.transactions = [{ transactionId: "1", productId: MONTHLY, expiresDate: NOW + 1000 }];
  const token = await planet.enter("A1");
  const mine = await planet.dress(token, { ...LOOK, word: "안녕" });
  assert.deepEqual([mine.nick, mine.word, mine.waiting, mine.coat], ["제주바람", "안녕", true, 1]);
  let [row] = await rows();
  assert.deepEqual([row.nick, row.word, row.nick_pending, row.word_pending], ["", "", "제주바람", "안녕"]);

  await db.query("UPDATE cats SET nick = nick_pending, word = word_pending, nick_pending = NULL, word_pending = NULL");
  assert.equal((await planet.dress(token, { ...LOOK, word: "안녕" })).waiting, false);
  await planet.dress(token, { ...LOOK, nick: "", word: "안녕" });
  [row] = await rows();
  assert.deepEqual([row.nick, row.nick_pending, row.word], ["", null, "안녕"]);

  // 월 후원이 끝나면 한마디를 바꿀 수 없다.
  state.now += 2000;
  assert.equal((await planet.dress(token, { ...LOOK, word: "바꿈" })).word, "안녕");
});

test("public list has only approved text and no amounts", async () => {
  const { db, state, planet } = await setup();
  state.transactions = [{ transactionId: "1", productId: MONTHLY, expiresDate: NOW + 1000 }];
  const token = await planet.enter("A1");
  await planet.dress(token, { ...LOOK, word: "안녕" });
  let { count, cats: [cat] } = await planet.list();
  assert.equal(count, 1);
  assert.deepEqual(Object.keys(cat).sort(), ["coat", "id", "ink", "mark", "nick", "tall", "word"]);
  assert.deepEqual([cat.nick, cat.word, cat.tall], ["", "", 1.4]);

  assert.equal((await planet.review()).length, 1);
  assert.equal(await planet.moderate(cat.id, "approve-nick", "그 사이 바뀐 별명"), false);
  assert.equal(await planet.moderate(cat.id, "approve-nick", "제주바람"), true);
  assert.equal(await planet.moderate(cat.id, "approve-word", "안녕"), true);
  assert.equal((await planet.review()).length, 0);
  [cat] = (await planet.list()).cats;
  assert.deepEqual([cat.nick, cat.word], ["제주바람", "안녕"]);

  state.now += 2000;
  assert.equal((await planet.list()).cats[0].word, "안녕", "5분 동안은 만들어 둔 목록을 준다");
  state.now += 5 * 60_000;
  assert.equal((await planet.list()).cats[0].word, "");
  await db.query("UPDATE cats SET environment = 'Sandbox'");
  state.now += 5 * 60_000;
  assert.deepEqual(await planet.list(), { count: 0, cats: [] });
});

test("reported cats can be hidden and muted", async () => {
  const { state, planet } = await setup();
  state.transactions = [{ transactionId: "1", productId: TIP }];
  const token = await planet.enter("A1");
  const { id } = await planet.mine(token);
  await planet.report(id);
  assert.equal((await planet.review()).length, 0, "글이 없는 고양이는 신고할 것이 없다");
  await planet.dress(token, LOOK);
  await planet.moderate(id, "approve-nick", LOOK.nick);
  await planet.report(id);
  assert.equal((await planet.review())[0].reports, 1);

  await planet.moderate(id, "mute");
  assert.deepEqual([(await planet.list()).cats[0].nick, (await planet.review())[0].reports], ["", 0]);
  const mine = await planet.dress(token, { ...LOOK, nick: "다시", coat: 4 });
  assert.deepEqual([mine.nick, mine.muted, mine.coat], ["", true, 4]);
  await planet.moderate(id, "hide");
  assert.equal((await planet.list()).count, 0);
});

test("only the developer can review", async () => {
  const { planet } = await setup();
  const password = "p".repeat(20);
  const status = async (given, expected, method = "GET", body) => (await handlers[method === "GET" ? "review" : "moderate"](
    () => planet, new Request("http://x/", { method, body, headers: { authorization: `Bearer ${given}` } }), expected)).status;
  assert.equal(await status(password, password), 200);
  assert.equal(await status("wrong", password), 401);
  assert.equal(await status("", ""), 401);
  assert.equal(await status("short", "short"), 401);
  assert.equal(await status(password, password, "POST", '{"id":"x","action":"toString"}'), 400);
  assert.equal(await status(password, password, "POST", '{"id":"x","action":"hide"}'), 409);
});

test("leaving deletes everything", async () => {
  const { state, planet, rows } = await setup();
  state.transactions = [{ transactionId: "1", productId: TIP }];
  const token = await planet.enter("A1");
  assert.equal(await planet.leave("x.1.y"), false);
  assert.equal(await planet.leave(token), true);
  assert.equal((await rows()).length, 0);
});

test("looks are limited", () => {
  assert.equal(parseLook({ ...LOOK, nick: "  가  나 " }).nick, "가 나");
  assert.equal(parseLook({ ...LOOK, nick: "👨‍👩‍👧".repeat(10) }).nick.length, 80);
  for (const bad of [
    { nick: "가".repeat(11) }, { word: "가".repeat(21) }, { nick: "a\u202eb" }, { nick: "a\u200bb" }, { nick: 1 },
    { coat: 8 }, { mark: -1 }, { ink: 1.5 }, { coat: "1" },
  ]) assert.throws(() => parseLook({ ...LOOK, ...bad }), JSON.stringify(bad));
});

test("tokens expire and cannot be forged", () => {
  const token = issueToken("cat", "s", NOW);
  assert.equal(readToken(token, "s", NOW), "cat");
  assert.equal(readToken(token, "s", NOW + SESSION_MS), null);
  assert.equal(readToken(token, "other", NOW), null);
  assert.equal(readToken(token.replace("cat", "dog"), "s", NOW), null);
  assert.equal(readToken("", "s", NOW), null);
});

test("requests answer with the right status", async () => {
  const { state, planet } = await setup();
  const call = (name, body, token = "") => handlers[name](() => planet, new Request("http://x/", {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { authorization: `Bearer ${token}` },
  }));
  for (const bad of ["{", "null", "{}", { proof: 1 }, { proof: "fake" }]) assert.equal((await call("enter", bad)).status, 400);
  state.transactions = [{ transactionId: "1", productId: TIP }];
  const { token } = await (await call("enter", { proof: "A1" })).json();
  assert.equal((await call("mine", {}, token)).status, 200);
  assert.equal((await call("mine", {}, "bad")).status, 401);
  assert.equal((await call("dress", LOOK, token)).status, 200);
  assert.equal((await call("dress", { ...LOOK, coat: 99 }, token)).status, 400);
  assert.equal((await call("notified", { signedPayload: "A1" })).status, 200);
});

// 아래는 가짜 Apple이 아니라 실제 검증 라이브러리로 확인한다.

test("unsigned Xcode proofs are accepted only on a local machine", async () => {
  const signed = unsigned(proof("Xcode"));
  const local = createApple({ allowsLocal: true, key: null });
  const owner = await local.ownerFromApp(signed);
  assert.equal(owner.appTransactionId, "A1");
  assert.equal((await local.history(owner, [unsigned(purchase("Xcode", "1", TIP))]))[0].productId, TIP);

  const deployed = createApple({ allowsLocal: false, key: null });
  await assert.rejects(deployed.ownerFromApp(signed), InvalidProof);
  for (const environment of ["Production", "Sandbox"]) {
    for (const apple of [local, deployed]) {
      await assert.rejects(apple.ownerFromApp(unsigned(proof(environment))), InvalidProof);
    }
  }
  await assert.rejects(local.ownerFromApp(unsigned(proof("Xcode", { bundleId: "com.other" }))), InvalidProof);
  await assert.rejects(local.ownerFromApp("쓰레기"), InvalidProof);
});

test("Apple's own certificate is recognized before the first request", async () => {
  assert.equal(await warmUp(), true);
});

/** Apple과 같은 모양의 인증서 사슬을 openssl로 만들어 서명한다. */
function makeSigner() {
  const dir = mkdtempSync(join(tmpdir(), "planet-"));
  const run = (...args) => execFileSync("openssl", args, { cwd: dir, stdio: "pipe" });
  const oid = { mid: "1.2.840.113635.100.6.2.1", leaf: "1.2.840.113635.100.6.11.1" };
  for (const name of ["root", "mid", "leaf"]) {
    run("ecparam", "-name", "prime256v1", "-genkey", "-noout", "-out", `${name}.key`);
    run("req", "-new", "-key", `${name}.key`, "-subj", `/CN=${name}`, "-out", `${name}.csr`);
    writeFileSync(join(dir, `${name}.ext`), [
      `basicConstraints=critical,CA:${name === "leaf" ? "FALSE" : "TRUE"}`, ...(oid[name] ? [`${oid[name]}=ASN1:NULL`] : []),
    ].join("\n"));
    const issuer = name === "root" ? ["-signkey", "root.key"]
      : ["-CA", `${name === "mid" ? "root" : "mid"}.pem`, "-CAkey", `${name === "mid" ? "root" : "mid"}.key`, "-CAcreateserial"];
    run("x509", "-req", "-in", `${name}.csr`, ...issuer, "-days", "2", "-extfile", `${name}.ext`, "-out", `${name}.pem`);
    run("x509", "-in", `${name}.pem`, "-outform", "der", "-out", `${name}.der`);
  }
  const der = (name) => readFileSync(join(dir, `${name}.der`));
  const key = createPrivateKey(readFileSync(join(dir, "leaf.key")));
  const x5c = ["leaf", "mid", "root"].map((name) => der(name).toString("base64"));
  return {
    root: der("root"),
    sign(payload, head = {}) {
      const body = `${b64({ alg: "ES256", x5c, ...head })}.${b64(payload)}`;
      return `${body}.${sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
    },
  };
}

test("signed proofs and notifications pass, tampered or foreign ones do not", async () => {
  const signer = makeSigner();
  const trusted = createApple({ allowsLocal: false, key: null, roots: [signer.root], checksOnline: false });
  const good = signer.sign(proof("Production"));
  assert.equal((await trusted.ownerFromApp(good)).environment, "Production");

  const [head, , signature] = good.split(".");
  await assert.rejects(
    trusted.ownerFromApp(`${head}.${b64(proof("Production", { appTransactionId: "남의 번호" }))}.${signature}`), InvalidProof);
  await assert.rejects(trusted.ownerFromApp(signer.sign(proof("Production", { appAppleId: 1 }))), InvalidProof);
  await assert.rejects(trusted.ownerFromApp(signer.sign(proof("Production", { appTransactionId: undefined }))), InvalidProof);
  // 앞에서 확인해 기억한 인증서라도 유효 기간과 모양은 매번 본다.
  const days = 24 * 60 * 60 * 1000;
  for (const receiptCreationDate of [Date.now() - 2 * days, Date.now() + 4 * days]) {
    await assert.rejects(trusted.ownerFromApp(signer.sign(proof("Production", { receiptCreationDate }))), InvalidProof);
  }
  await assert.rejects(trusted.ownerFromApp(`${good}.x`), InvalidProof);
  await assert.rejects(trusted.ownerFromApp(makeSigner().sign(proof("Production"))), InvalidProof);
  await assert.rejects(trusted.ownerFromApp(signer.sign(proof("Production"), { alg: "none" })), InvalidProof);
  // 진짜 Apple 인증서만 믿는 기본 설정에서는 우리가 만든 사슬이 거절된다.
  await assert.rejects(
    createApple({ allowsLocal: false, key: null, checksOnline: false }).ownerFromApp(good), InvalidProof);

  const notice = (environment, transaction) => signer.sign({
    notificationType: "DID_RENEW", notificationUUID: "u", version: "2.0", signedDate: Date.now(),
    data: { environment, bundleId: app.bundleId, appAppleId: app.appAppleId, signedTransactionInfo: transaction },
  });
  const renewal = purchase("Production", "7", MONTHLY);
  assert.equal((await trusted.ownerFromNotification(notice("Production", signer.sign(renewal)))).appTransactionId, "A1");
  await assert.rejects(trusted.ownerFromNotification(notice("Production", unsigned(renewal))), InvalidProof);
  await assert.rejects(trusted.ownerFromNotification(notice("Sandbox", signer.sign(renewal))), InvalidProof);
});

test("every app sells the same amounts under its own product ids", () => {
  const amounts = (group) => Object.values(group).toSorted((a, b) => a - b);
  for (const { bundleId, tips, monthly } of planetApps) {
    assert.deepEqual(amounts(tips), [1_000, 5_000, 10_000, 50_000, 100_000]);
    assert.deepEqual(amounts(monthly), [1_000, 3_000, 5_000]);
    for (const [id, won] of Object.entries(tips)) assert.equal(id, `${bundleId}.tip.${won}`);
    for (const [id, won] of Object.entries(monthly)) assert.equal(id, `${bundleId}.supporter.monthly.${won}`);
  }
  assert.equal(new Set(planetApps.map((one) => one.appAppleId)).size, planetApps.length);
});

test("every word on the planet page has an English version", () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
  const [page, stage, words, looks] = ["public/planet/index.html", "public/planet/stage.js", "public/planet/words.js", "lib/planet/looks.ts"].map(read);
  const known = new Set([...words.matchAll(/'([^']+)': '/g)].map((m) => m[1]));
  const body = page.slice(page.indexOf("<body>"));
  const shown = [...body.matchAll(/>([^<>]*[가-힣][^<>]*)</g), ...body.matchAll(/aria-label="([^"]*[가-힣][^"]*)"/g)].map((m) => m[1].trim());
  const code = stage.split("\n").map((line) => line.replace(/(^|\s)\/\/.*$/, "")).join("\n");
  const said = [...code.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map((m) => m[1]).filter((text) => !["WebGL2 없음", "목록 없음"].includes(text));
  const refused = [...looks.matchAll(/InvalidLook\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(shown.length > 10 && said.length > 40 && refused.length > 2);
  assert.deepEqual([...shown, ...said, ...refused].filter((text) => !known.has(text)), []);
});
