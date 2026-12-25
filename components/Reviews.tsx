"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HomeDictionary, Locale } from "@/i18n";
import { REVIEWS_ORIGIN, REVIEWS_URL, type Review } from "@/data/reviews";

type Labels = HomeDictionary["reviews"];

const AUTO_MS = 5000;
const flag = (country: string) => String.fromCodePoint(...[...country].map((letter) => 0x1f1a5 + letter.charCodeAt(0)));

function Stars({ rating, t }: { rating: number; t: Labels }) {
  return (
    <span aria-label={t.stars.replace("{count}", String(rating))} className="h-r-stars" role="img">
      {"★".repeat(rating)}<i>{"★".repeat(5 - rating)}</i>
    </span>
  );
}

/** 답글 칸은 리뷰 도구의 주소에서 불러온다. 이 페이지에는 답글을 등록할 권한이 없다. */
function ReplyFrame({ review, onSaved, onCancel }: { review: Review; onSaved: (reply: string) => void; onCancel: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(172);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== REVIEWS_ORIGIN || event.source !== frame.current?.contentWindow) return;
      if (event.data.type === "size") setHeight(event.data.height);
      if (event.data.type === "saved") onSaved(event.data.reply);
      if (event.data.type === "cancel") onCancel();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onSaved, onCancel]);

  return <iframe className="h-r-frame" ref={frame} src={`${REVIEWS_ORIGIN}/embed?key=${encodeURIComponent(review.key)}`} style={{ height }} title="답글 쓰기" />;
}

export default function Reviews({ reviews, appNames, locale, t }: { reviews: Review[]; appNames: Record<string, string>; locale: Locale; t: Labels }) {
  const [rows, setRows] = useState(reviews);
  const [admin, setAdmin] = useState(false);
  const [offline, setOffline] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState({ app: "", rating: "", waiting: false });
  const track = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const target = useRef<string | null>(null);
  const hold = useRef(false);

  const appName = (review: Review) => appNames[review.appId] ?? review.app;
  const waiting = rows.filter((review) => !review.reply);
  const ordered = admin ? [...waiting, ...rows.filter((review) => review.reply)] : rows;
  const shown = ordered.filter((review) => (!filter.app || appName(review) === filter.app)
    && (!filter.rating || review.rating === Number(filter.rating))
    && (!filter.waiting || !review.reply));

  // 관리자 화면만 리뷰 도구에 직접 묻는다. 방문자의 브라우저는 이 페이지에 든 사본만 본다.
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(REVIEWS_URL, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      setRows((await response.json()).reviews);
      setOffline(false);
      return true;
    } catch {
      setOffline(true);
      return false;
    }
  }, []);

  // 로그인한 브라우저에만 있는 표시다. 단추를 보일지만 정하고, 권한은 답글 칸이 따로 확인한다.
  useEffect(() => {
    if (!document.cookie.split("; ").includes("reviewer=1")) return;
    setAdmin(true);
    refresh();
  }, [refresh]);

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = useCallback((direction: 1 | -1, whole: boolean) => {
    const box = track.current;
    const [first, second] = box?.children ?? [];
    if (!box || !second) return;
    const card = (second as HTMLElement).offsetLeft - (first as HTMLElement).offsetLeft;
    const end = box.scrollWidth - box.clientWidth;
    if (direction > 0 && box.scrollLeft >= end - 4) return box.scrollTo({ left: 0, behavior: "instant" });
    if (direction < 0 && box.scrollLeft <= 4) return box.scrollTo({ left: end, behavior: "instant" });
    const count = whole ? Math.max(1, Math.round(box.clientWidth / card)) : 1;
    box.scrollBy({ left: direction * count * card, behavior: still() ? "instant" : "smooth" });
  }, []);

  useEffect(() => { if (!still()) setPlaying(true); }, []);
  useEffect(() => {
    if (!playing || open) return;
    const timer = setInterval(() => { if (!hold.current && !document.hidden) move(1, false); }, AUTO_MS);
    return () => clearInterval(timer);
  }, [playing, open, move]);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("h2")?.focus();
    if (target.current) list.current?.querySelector(`[data-key="${target.current}"]`)?.scrollIntoView({ block: "start" });
  }, [open]);

  const show = (key: string | null, onlyWaiting = false) => {
    target.current = key;
    setFilter({ app: "", rating: "", waiting: onlyWaiting });
    setOpen(true);
  };
  const cancel = useCallback(() => setEditing(null), []);
  const saved = useCallback((reply: string) => {
    setRows((current) => current.map((review) => (review.key === editing ? { ...review, reply } : review)));
    setEditing(null);
  }, [editing]);

  if (rows.length === 0) return null;
  const regions = new Intl.DisplayNames([locale], { type: "region" });
  const holdOn = () => { hold.current = true; };
  const holdOff = () => { hold.current = false; };

  return (
    <section aria-label={t.title} className="h-r-dock">
      <div className="h-r-in">
        <div className="h-r-bar">
          <h2>{t.title}<span>{rows.length}</span></h2>
          {admin && waiting.length > 0 && <button className="h-r-btn h-r-wait" onClick={() => show(null, true)} type="button">답글 대기 {waiting.length}</button>}
          <span className="h-r-gap" />
          <button aria-label={t.previous} className="h-r-btn" onClick={() => move(-1, true)} type="button">‹</button>
          <button aria-label={playing ? t.pause : t.play} className="h-r-btn" onClick={() => setPlaying(!playing)} type="button">
            <svg aria-hidden="true" fill="currentColor" height="12" width="12"><path d={playing ? "M2 1h3v10H2zM7 1h3v10H7z" : "M2 1l9 5-9 5z"} /></svg>
          </button>
          <button aria-label={t.next} className="h-r-btn" onClick={() => move(1, true)} type="button">›</button>
          <button className="h-r-btn h-r-link" onClick={() => show(null)} type="button">{t.expand}</button>
        </div>
        <ul className="h-r-track" onBlur={holdOff} onFocus={holdOn} onPointerEnter={holdOn} onPointerLeave={holdOff} ref={track}>
          {ordered.map((review) => (
            <li key={review.key}>
              <button className="h-r-card" onClick={() => show(review.key)} type="button">
                <span className="h-r-top">
                  <Stars rating={review.rating} t={t} />
                  <span className="h-r-app">{appName(review)}</span>
                  {admin && !review.reply && <span className="h-r-wait">답글 대기</span>}
                </span>
                <span className="h-r-say">{review.title && <b>{review.title} </b>}{review.body}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <dialog
        aria-labelledby="reviews-title"
        className="h-r-all"
        onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}
        onClose={() => { setOpen(false); setEditing(null); }}
        ref={dialog}
      >
        {open && (
          <>
            <div className="h-r-head">
              <h2 id="reviews-title" tabIndex={-1}>{t.title}<span>{shown.length}</span></h2>
              <select aria-label={t.app} onChange={(event) => setFilter({ ...filter, app: event.target.value })} value={filter.app}>
                <option value="">{t.allApps}</option>
                {[...new Set(rows.map(appName))].map((name) => <option key={name}>{name}</option>)}
              </select>
              <select aria-label={t.rating} onChange={(event) => setFilter({ ...filter, rating: event.target.value })} value={filter.rating}>
                <option value="">{t.allRatings}</option>
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>★ {rating}</option>)}
              </select>
              {admin && (
                <select aria-label="답글" onChange={(event) => setFilter({ ...filter, waiting: event.target.value === "waiting" })} value={filter.waiting ? "waiting" : ""}>
                  <option value="">답글 전체</option>
                  <option value="waiting">답글 대기</option>
                </select>
              )}
              <button aria-label={t.close} className="h-r-btn h-r-close" onClick={() => dialog.current?.close()} type="button">
                <svg aria-hidden="true" height="18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 18 18" width="18"><path d="M3 3l12 12M15 3L3 15" /></svg>
              </button>
            </div>
            {offline && <p className="h-r-off" role="status">맥이 꺼져 있거나 연결되지 않아 지금은 답글을 달 수 없습니다.</p>}
            <ul className="h-r-list" ref={list}>
              {shown.length === 0 && <li className="h-r-none">{t.none}</li>}
              {shown.map((review) => (
                <li data-key={review.key} key={review.key}>
                  <div className="h-r-meta">
                    <Stars rating={review.rating} t={t} />
                    <strong>{appName(review)}</strong>
                    {review.country && <span aria-label={regions.of(review.country)} role="img" title={regions.of(review.country)}>{flag(review.country)}</span>}
                    {admin && !review.reply && <span className="h-r-wait">답글 대기</span>}
                    <time dateTime={review.date}>{review.date}</time>
                  </div>
                  {review.title && <h3>{review.title}</h3>}
                  <p className="h-r-text">{review.body}</p>
                  {review.reply && <div className="h-r-reply"><small>{t.reply}</small>{review.reply}</div>}
                  {admin && (editing === review.key
                    ? <ReplyFrame onCancel={cancel} onSaved={saved} review={review} />
                    : <button className="h-r-btn h-r-link h-r-act" onClick={async () => { if (await refresh()) setEditing(review.key); }} type="button">{review.reply ? "답글 고치기" : "답글 달기"}</button>)}
                </li>
              ))}
            </ul>
          </>
        )}
      </dialog>
    </section>
  );
}
