import {
  Adventure,
  AdventureModal,
  adventureTitles,
  Rank,
  RankSelect,
} from "./Adventure";
import { Compass } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { DateTime } from "luxon";
import {
  House,
  Landmark,
  Heart,
  BookOpen,
  Bell,
  LockKeyhole,
  UsersRound,
  ChevronRight,
  Plus,
  Star,
  Check,
  X,
  NotebookPen,
  Trophy,
  ClipboardCheck,
  Gift,
  Wallet,
  Flower2,
  Sun,
  ArrowRight,
  Trash2,
  Pencil,
  Coins,
  PartyPopper,
  Shield,
  LogOut,
  RefreshCw,
} from "lucide-react";
import "@fontsource-variable/nunito";
import "@fontsource-variable/fredoka";
import "./style.css";
import { Homework, SchoolLink, WordQuest } from "./School.jsx";
import "./camp.css";
import { CampMap, CampPage, campPages, EarnCoins } from "./Camp.jsx";
import Art from "./Art";
import {
  finished,
  usd,
  tax,
  maturity,
  local,
  comparison,
  DAY,
  WEEK,
} from "./ledger";

import { deviceRequest, downloadBackup, syncActive } from "./device.js";
import { Paths, Starlands, Guild } from "./Starlands";
import { SundayRecap } from "./WeeklyChallenge.jsx";
import { useAppUpdate } from "./useAppUpdate.jsx";
import { traits } from "./heroes";
const onDevice = import.meta.env.MODE === "pages";
const base = import.meta.env.BASE_URL;
async function request(body) {
  if (onDevice) return deviceRequest(body);
  const response = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Sophie": "1" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}

const pages = {
  Today: House,
  Wallet,
  Bank: Landmark,
  "Wish list": Heart,
  Diary: BookOpen,
};
const cents = (v) => Math.round(Number(v) * 100);
const duration = (d) =>
  ({ 1: "1 day", 7: "1 week", 14: "2 weeks", 30: "1 month" })[d] || d + " days";
const dataOf = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
function Money({
  title = "Amount ($)",
  start = "",
  onChange,
  required = true,
}) {
  return (
    <label>
      {title}
      <input
        required={required}
        name="amount"
        type="number"
        inputMode="decimal"
        min={required ? ".01" : "0"}
        max="1000000"
        step=".01"
        placeholder="0.00"
        defaultValue={start}
        onChange={(e) => onChange?.(cents(e.target.value))}
      />
    </label>
  );
}
function Field({
  title,
  name = "name",
  value = "",
  type = "text",
  required = true,
  max = 70,
}) {
  return (
    <label>
      {title}
      <input
        name={name}
        defaultValue={value}
        required={required}
        type={type}
        maxLength={max}
      />
    </label>
  );
}
function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="line">
        <h2>{title}</h2>
        <button className="round" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Row({ children, end, icon }) {
  return (
    <div className="row">
      {icon}
      <div className="grow">{children}</div>
      {end}
    </div>
  );
}
function App() {
  const [payload, set] = useState(),
    [page, go] = useState("Today"),
    [modal, show] = useState(null),
    [error, fail] = useState(""),
    [toast, tell] = useState(""),
    [busy, setBusy] = useState(false);
  const update = useAppUpdate(busy);
  const guard = useRef(false),
    timer = useRef(),
    admin = useRef(),
    offset = useRef(0);
  function msg(t) {
    tell(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 3200);
  }
  function open(title, item) {
    fail("");
    show({ title, item });
  }
  function close() {
    fail("");
    show(null);
  }
  async function send(action = {}, next, text) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    fail("");
    const type = action.type || "state";
    try {
      const p = await request({
        id: crypto.randomUUID(),
        type,
        admin: admin.current,
        rev: payload?.s?.rev,
        fromPractice: !!payload?.demo,
        cloud: !!payload?.cloud,
        ...action,
      });
      // Older servers have no wish timestamps. Keep only dates on this device.
      for (const w of p.s?.wishes || []) {
        if (w.added != null) continue;
        const key = "wish-date:" + w.id;
        const old =
          type === "wish" && w === p.s.wishes[0]
            ? payload?.s?.wishes.find((x) => x.id === action.target)
            : null;
        let meta = { added: old?.added ?? p.now, kept: old?.kept };
        try {
          meta = JSON.parse(localStorage.getItem(key)) || meta;
          localStorage.setItem(key, JSON.stringify(meta));
        } catch {}
        Object.assign(w, meta, {
          legacy: true,
          alert: !meta.kept && p.now >= meta.added + 2 * DAY,
        });
      }
      if (
        (type === "startFight" || type === "finishFight") &&
        payload?.s?.fight
      ) {
        sessionStorage.removeItem("rh.round." + payload.s.fight.id);
      }
      admin.current = p.admin;
      offset.current = p.now - Date.now();
      set(p);
      if (next && next !== "Parents" && admin.current) {
        admin.current = null;
        p.parent = false;
      }
      if (p.locked || type !== "state") close();
      if (next) {
        go(next);
        window.scrollTo(0, 0);
      }
      if (
        type === "unlock" &&
        p.parent &&
        modal?.title === "Parents" &&
        traits.includes(modal.item?.attr)
      )
        open("New mission", { attr: modal.item.attr });
      if (type === "registerSync") open("Save your Family ID", p.familyId);
      if (text) msg(text);
    } catch (e) {
      fail(
        e.message === "Failed to fetch"
          ? "Can’t reach town. Reconnect and refresh before making changes."
          : e.message,
      );
    } finally {
      setBusy(false);
      guard.current = false;
    }
  }
  useEffect(() => {
    send();
    function refresh() {
      if (!document.hidden && !document.querySelector("dialog")) send();
    }
    // Fetch on return immediately and poll visible, linked devices every two minutes.
    // Keep the server and local-only timers at their existing cadence.
    let pulses = 0;
    const interval = setInterval(() => {
      pulses++;
      if (!onDevice || !syncActive() || pulses % 4 === 0) refresh();
    }, 30000);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    if (payload?.s && !payload.parent && page === "Parents") {
      go("Today");
      close();
    }
  }, [payload]);
  useEffect(() => {
    if (payload?.s && !payload.demo && location.search === "?inbox") {
      open("Inbox");
      history.replaceState({}, "", base);
    }
  }, [payload]);
  const warning = error && (
    <div className="warning" role="alert">
      {error}{" "}
      <button
        onClick={() => {
          close();
          send();
        }}
      >
        <RefreshCw size={16} /> Refresh
      </button>
    </div>
  );
  const logo = (
    <div className="logo">
      <img src={base + "icon.svg"} alt="" />
      Rising Heroes
    </div>
  );
  if (!payload || payload.locked)
    return (
      <main className="gate">
        {logo}
        {update.banner}
        <section>
          {payload ? (
            <form
              onSubmit={(e) => send({ type: "login", ...dataOf(e) }, "Today")}
            >
              <h2>Welcome back!</h2>
              <Field
                title="Parent password"
                type="password"
                name="pass"
                max={128}
              />
              <button className="primary">Open town</button>
            </form>
          ) : (
            <h2>Opening town…</h2>
          )}
          {warning}
        </section>
        {update.button}
      </main>
    );
  // A sync service that hasn't been updated yet can't record mastery.
  const mastery = !payload.cloud || !!payload.guild?.mastery;
  const words = !payload.cloud || !!payload.guild?.words;
  const { s, demo, parent, key, localOnly } = payload,
    now = Date.now() + offset.current;
  function nav(p) {
    tell("");
    close();
    if (page === "Parents" && !demo && p !== page) send({ type: "lock" }, p);
    else go(p);
    window.scrollTo(0, 0);
  }
  const when = (t, time = false) =>
    local(s, t).toFormat(time ? "MMM d, h:mm a" : "MMM d");
  const date = local(s, now),
    pay = DateTime.fromISO(s.next, { zone: s.zone });
  const ready = s.deposits.filter((d) => d.ready),
    locked = s.deposits.filter((d) => !d.ready);
  const sum = (arr) =>
    arr.reduce((v, d) => v + (d.ready ? maturity(d.cents) : d.cents), 0);
  const progress = s.tasks.filter((t) => finished(s, t, now)).length;
  const jobs = s.jobs.filter((j) => j.status !== "paid"),
    unread = s.notices.filter((n) => !n.read).length;
  const title = modal?.title,
    item = modal?.item;
  const moneyCards = (
    <div className="balances">
      {[
        ["wallet", "Ready to spend", s.wallet, "Wallet"],
        ["bank", "Locked in the bank", sum(locked), "Bank"],
        ...(page === "Bank"
          ? [["gold", "Ready to collect", sum(ready), "Bank"]]
          : []),
      ].map(([art, label, value, dest]) => (
        <button
          key={art}
          className={"balance " + art}
          onClick={() => nav(dest)}
        >
          <Art name={art} />
          <div>
            <span>{label}</span>
            <strong>{usd(value)}</strong>
          </div>
          <ChevronRight />
        </button>
      ))}
    </div>
  );
  const badges = (
    <section>
      <h2>
        <Trophy /> My badges
      </h2>
      <div className="badges">
        {[
          ["day", "Daily star", "Finish all your tasks"],
          ["job", "Trailblazer", "Finish a mission"],
          ["bank", "Super saver", "Save for a week"],
        ].map(([k, n, tip]) => (
          <div key={k} className={s.badges.includes(k) ? "earned" : ""}>
            <Star fill="currentColor" />
            <b>{n}</b>
            <small>{s.badges.includes(k) ? "Earned!" : tip}</small>
          </div>
        ))}
      </div>
    </section>
  );
  function jobCard(j, manage = false) {
    return (
      <div
        key={j.id}
        id={manage ? undefined : "mission-" + j.id}
        tabIndex={manage ? undefined : -1}
        className="job skill-target"
      >
        <Row
          icon={/plant/i.test(j.name) ? <Art name="plant" /> : <Gift />}
          end={<b className="pill yellow">{usd(j.cents)}</b>}
        >
          <Rank job={j} />
          <h3>{j.name}</h3>
          <small>{j.details}</small>
        </Row>
        {manage ? (
          j.status === "pending" ? (
            <div className="line">
              <button
                className="primary"
                onClick={() =>
                  send({ type: "approve", target: j.id }, null, "Reward paid!")
                }
              >
                Verify & pay
              </button>
              <button onClick={() => send({ type: "retry", target: j.id })}>
                Try again
              </button>
            </div>
          ) : (
            <div className="actions">
              <button onClick={() => open("Change rank", j)}>
                Change rank
              </button>
              <button onClick={() => send({ type: "cancelJob", target: j.id })}>
                Remove mission
              </button>
            </div>
          )
        ) : (
          <button
            className="stretch"
            disabled={j.status === "pending"}
            onClick={() => open("Finish mission", j)}
          >
            {j.status === "pending" ? "Waiting for a parent" : "I did it!"}{" "}
            {j.status === "open" && <Check size={18} />}
          </button>
        )}
      </div>
    );
  }
  function checkIn(b) {
    open("Happiness check-in", b);
  }
  async function push() {
    try {
      const allowed = await Notification.requestPermission();
      if (allowed !== "granted")
        throw Error("Notifications are off. Your inbox still works.");
      const sw = await navigator.serviceWorker.ready;
      const sub = await sw.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
      send({ type: "subscribe", sub }, null, "Notifications are on!");
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          {logo}
          <nav>
            {Object.entries(pages).map(([p, Icon]) => (
              <button
                key={p}
                className={
                  p === page || (p === "Today" && campPages.includes(page))
                    ? "active"
                    : ""
                }
                onClick={() => nav(p)}
              >
                <Icon />
                {p === "Today" ? "Base Camp" : p}
              </button>
            ))}
          </nav>
          <div className="tools">
            {demo && (
              <button
                className="practice"
                onClick={() => open("Practice mode")}
              >
                Practice
              </button>
            )}
            <button
              aria-label="Inbox"
              className="round"
              onClick={() => open("Inbox")}
            >
              <Bell />
              {!!unread && <i />}
            </button>
            <button
              className="parent"
              aria-label="Parents"
              title="Parents’ corner"
              onClick={() => (parent ? nav("Parents") : open("Parents"))}
            >
              <UsersRound size={23} aria-hidden="true" />
              <span>Parents</span>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {update.banner}
        {!modal && warning}
        {page === "Word Quest" ? (
          <WordQuest {...{ s, nav, send, busy, now, words }} />
        ) : campPages.includes(page) ? (
          <CampPage
            key={page}
            {...{ page, s, nav, send, busy, now, open, mastery, words }}
          />
        ) : [
            "Hero",
            "Arena",
            "Battle",
            "Results",
            "Guild",
            "Wilds",
            "WildPlay",
            "GrovePlay",
            "GroveGames",
          ].includes(page) ? (
          <Starlands
            {...{ page, s, nav, send, open, busy, now, mastery, words }}
            g={payload.guild}
            newMission={(attr) => {
              if (parent) {
                nav("Parents");
                open("New mission", { attr });
              } else open("Parents", { attr });
            }}
          />
        ) : page === "Today" ? (
          <>
            <CampMap
              {...{ s, nav, send, busy, now, open }}
              payday={pay.toFormat("cccc")}
            />
            <Paths s={s} nav={nav} />
            {payload.guild?.sunday && (
              <SundayRecap
                key={payload.guild.id + payload.guild.sunday}
                nav={nav}
              />
            )}
            <SchoolLink s={s} nav={nav} />
            <Adventure s={s} open={open} />
            {moneyCards}
            {s.wishes.some((w) => w.alert) && (
              <button
                className="alert stretch"
                onClick={() => nav("Wish list")}
              >
                <Heart /> Still want what you wished for? <ArrowRight />
              </button>
            )}
            {s.buys
              .filter((b) => b.alert)
              .map((b) => (
                <button
                  className="alert stretch"
                  key={b.id}
                  onClick={() => checkIn(b)}
                >
                  <Heart /> Still enjoying {b.name}? <ArrowRight />
                </button>
              ))}
            <div className="columns">
              <section id="quests" className="tasks">
                <div className="line">
                  <h2>
                    <ClipboardCheck /> Today’s quests
                  </h2>
                  <b className="pill">
                    {progress} of {s.tasks.length} done
                  </b>
                </div>
                <div className="track">
                  <div
                    style={{
                      width: (100 * progress) / (s.tasks.length || 1) + "%",
                    }}
                  />
                </div>
                {s.tasks.map((t) => {
                  const done = finished(s, t, now);
                  return (
                    <button
                      key={t.id}
                      id={"quest-" + t.id}
                      className={"task skill-target " + (done ? "done" : "")}
                      disabled={done}
                      onClick={() =>
                        send(
                          { type: "done", target: t.id },
                          null,
                          (progress + 1 === s.tasks.length
                            ? "All quests done!"
                            : "Nice work, hero!") +
                            " +1 star · " +
                            (s.camp?.today?.day === date.toISODate() &&
                            s.camp.today.done.includes("quest")
                              ? "+2 coins"
                              : "+7 coins with board bonus"),
                        )
                      }
                    >
                      <span className="tile">
                        {t.id === "starter0" ? (
                          <Art name="bed" />
                        ) : t.id === "starter1" ? (
                          <Art name="brush" />
                        ) : t.kind === "Study" ? (
                          <BookOpen />
                        ) : (
                          <Star />
                        )}
                      </span>
                      <div className="grow">
                        {t.name}
                        <small>
                          {t.freq === "daily" ? "Daily" : "Weekly"}{" "}
                          {t.kind.toLowerCase()}
                        </small>
                      </div>
                      <span className="box">{done && <Check />}</span>
                    </button>
                  );
                })}
                {!s.tasks.length && <p>You have a free day!</p>}
              </section>
              <section className="board" id="missions">
                <div className="line">
                  <h2>
                    <Compass /> Mission board
                  </h2>
                  <b className="pill yellow">
                    {jobs.length} {jobs.length === 1 ? "mission" : "missions"}
                  </b>
                </div>
                {jobs.map((j) => jobCard(j))}
                {!jobs.length && (
                  <p>
                    No missions yet. A parent can post your next adventure in
                    Guild Masters.
                  </p>
                )}
              </section>
            </div>
            {badges}
          </>
        ) : (
          <>
            <div className="heading">
              <h1>
                {page === "Parents"
                  ? "Guild Masters"
                  : page === "Diary"
                    ? "Hero Journal"
                    : page === "Bank"
                      ? "Royal Bank"
                      : page === "Wallet"
                        ? "Coin Pouch"
                        : "Trading Post"}
              </h1>
              {page === "Wallet" && (
                <button
                  className="wallet-deposit"
                  onClick={() => open("Save for a week")}
                >
                  <Landmark /> Deposit to bank
                </button>
              )}
              {page === "Parents" ? (
                <button onClick={() => nav("Today")}>
                  <LockKeyhole /> Exit
                </button>
              ) : (
                page !== "Diary" && (
                  <button
                    className="primary"
                    onClick={() =>
                      page === "Bank"
                        ? open("Save for a week")
                        : page === "Wish list"
                          ? open("Add a wish")
                          : open("Plan a purchase")
                    }
                  >
                    <Plus />
                    {page === "Bank"
                      ? "Deposit"
                      : page === "Wallet"
                        ? "Buy something"
                        : "Add a wish"}
                  </button>
                )
              )}
            </div>
            {["Wallet", "Bank"].includes(page) && moneyCards}
            {page === "Wallet" && (
              <section>
                <h2>
                  <Wallet /> Wallet history
                </h2>
                <p>Next payday · {pay.toFormat("cccc, MMM d")} · $5.00</p>
                {!s.events.length && <p>Your payments will appear here.</p>}
                {[...s.events]
                  .sort((a, b) => b.time - a.time)
                  .map((e) => (
                    <Row
                      key={e.id}
                      end={
                        <strong>
                          {e.delta > 0 ? "+" : ""}
                          {e.delta ? usd(e.delta) : "Bank"}
                        </strong>
                      }
                    >
                      {e.name}
                      <small>
                        {when(e.time, true)}
                        {e.price
                          ? " · " + usd(e.price) + " + " + usd(e.tax) + " tax"
                          : ""}
                      </small>
                    </Row>
                  ))}
              </section>
            )}
            {page === "Bank" && (
              <section>
                <h2>
                  <Landmark /> My savings
                </h2>
                <p>
                  Lock money for 7 days and earn 10%. When it’s ready, it waits
                  for you. You decide when to save again.
                </p>
                {!s.deposits.length && (
                  <p>Try saving $5 and get $5.50 back in a week!</p>
                )}
                {[...ready, ...locked].map((d) => (
                  <div className="saving" key={d.id}>
                    <Row icon={<Art name={d.ready ? "gold" : "bank"} />}>
                      <h3>
                        {d.ready
                          ? usd(d.cents) +
                            " grew to " +
                            usd(maturity(d.cents)) +
                            "!"
                          : usd(d.cents) + " locked"}
                      </h3>
                      <small>
                        {d.ready
                          ? "Ready to collect"
                          : usd(maturity(d.cents)) + " on " + when(d.end, true)}
                      </small>
                    </Row>
                    {d.ready && (
                      <div className="actions">
                        <button
                          className="primary"
                          onClick={() =>
                            send(
                              { type: "collect", target: d.id },
                              null,
                              "Money moved to your wallet!",
                            )
                          }
                        >
                          Move to wallet
                        </button>
                        <button onClick={() => open("Save again", d)}>
                          Save again for a week
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )}
            {page === "Wish list" && (
              <WishList {...{ s, now, when, open, send, nav }} />
            )}
            {page === "Diary" && (
              <section>
                <h2>
                  <BookOpen /> My purchases
                </h2>
                {!s.buys.length && (
                  <p>
                    When you buy something, you can tell me how much you enjoy
                    it here.
                  </p>
                )}
                {s.buys.map((b) => (
                  <Row
                    key={b.id}
                    end={
                      b.alert ? (
                        <button className="primary" onClick={() => checkIn(b)}>
                          Check in
                        </button>
                      ) : (
                        <strong>{b.rating || usd(b.total)}</strong>
                      )
                    }
                  >
                    <h3>{b.name}</h3>
                    <small>
                      {when(b.time)} · {usd(b.cents)} + {usd(b.fee)} tax ·
                      Expected {duration(b.days)}
                    </small>
                    <small>
                      {b.rating
                        ? b.actual
                          ? "Played for " + b.actual
                          : "Answered " + when(b.answered)
                        : "Check-in " + when(b.due, true)}
                    </small>
                  </Row>
                ))}
              </section>
            )}
            {page === "Parents" && (
              <>
                <section>
                  <div className="line">
                    <h2>
                      <Shield /> {demo ? "Practice town" : "Family ledger"}
                    </h2>
                    {demo ? (
                      <button
                        className="primary"
                        onClick={() => open("Family setup")}
                      >
                        Family setup
                      </button>
                    ) : (
                      <button onClick={() => send({ type: "logout" }, "Today")}>
                        Sign out device
                      </button>
                    )}
                  </div>
                  <p>
                    {demo
                      ? "Try anything here. Family setup starts a fresh ledger with no practice money or missions."
                      : "$5 every week · Next payday " +
                        s.next +
                        " · " +
                        s.zone}
                  </p>
                  {onDevice &&
                    (payload.cloud ? (
                      <p>
                        {s.townName && <b>{s.townName} · </b>}Automatic sync is
                        on. Changes save as you go. This device checks for
                        updates every two minutes while the app is open.
                      </p>
                    ) : (
                      <>
                        <p>
                          {demo
                            ? "New family? Choose Family setup, then create a sync account in Guild Masters. Already registered? Join with your town name or Family ID and parent password."
                            : "Create a private sync account from this browser to keep your progress across devices. No invitation needed."}
                        </p>
                        <div className="actions">
                          {!demo && (
                            <button
                              className="primary"
                              onClick={() => open("Create sync account")}
                            >
                              Create sync account
                            </button>
                          )}
                          <button onClick={() => open("Join synced town")}>
                            Join synced town
                          </button>
                        </div>
                      </>
                    ))}
                  {payload.cloud && (
                    <button onClick={() => open("Family or town name")}>
                      {s.townName ? "Change town name" : "Set town name"}
                    </button>
                  )}
                  {!demo && (
                    <div className="actions">
                      <button onClick={() => downloadBackup(s)}>
                        Download backup
                      </button>
                      <small>
                        Includes your ledger and tasks. Keep this file private.
                      </small>
                    </div>
                  )}
                  {!demo && (
                    <button onClick={() => open("Wallet correction")}>
                      Correct wallet · {usd(s.wallet)}
                    </button>
                  )}
                </section>
                <Homework
                  key={s.school?.id || "empty"}
                  {...{ s, send, busy, words }}
                />
                <Guild
                  {...{ s, send, now, mastery, words }}
                  g={payload.guild}
                  manage
                />
                <div className="columns">
                  <section>
                    <div className="line">
                      <h2>Tasks</h2>
                      <button onClick={() => open("New task")}>
                        <Plus /> Add
                      </button>
                    </div>
                    {s.tasks.map((t) => (
                      <Row
                        key={t.id}
                        end={
                          <button
                            aria-label={"Edit " + t.name}
                            onClick={() => open("Edit task", t)}
                          >
                            <Pencil size={18} />
                          </button>
                        }
                      >
                        {t.name}
                        <small>
                          {t.kind} · {t.freq}
                        </small>
                      </Row>
                    ))}
                  </section>
                  <section>
                    <div className="line">
                      <h2>Missions</h2>
                      <button onClick={() => open("New mission")}>
                        <Plus /> Post
                      </button>
                    </div>
                    {jobs.map((j) => jobCard(j, true))}
                  </section>
                </div>
                <section>
                  <h2>Cash handoffs</h2>
                  <p>
                    Give your hero the item price. The family keeps the tax.
                    Recording payment won’t change her wallet.
                  </p>
                  {s.buys.map((b) => (
                    <Row
                      key={b.id}
                      end={
                        b.paid ? (
                          "Paid " + when(b.paid)
                        ) : (
                          <button
                            onClick={() =>
                              send({ type: "handoff", target: b.id })
                            }
                          >
                            Mark paid
                          </button>
                        )
                      }
                    >
                      {b.name} · {usd(b.cents)}
                      <small>
                        Tax {usd(b.fee)} · {when(b.time)}
                      </small>
                    </Row>
                  ))}
                </section>
              </>
            )}
          </>
        )}
        <footer>
          {demo ? (
            <button onClick={() => open("Family setup")}>
              Practice mode · Start family setup <ChevronRight size={16} />
            </button>
          ) : (
            <span>
              {payload.cloud
                ? error
                  ? "Sync needs attention"
                  : "Auto-sync · Last synced " +
                    local(s, payload.now).toFormat("h:mm:ss a")
                : "Family ledger · USD" +
                  (onDevice ? " · This browser only" : "")}
            </span>
          )}
          <button
            disabled={busy}
            onClick={() =>
              send({}, null, payload.cloud ? "Synced!" : "Updated!")
            }
          >
            <RefreshCw size={16} />{" "}
            {payload.cloud ? (busy ? "Syncing…" : "Sync now") : "Refresh"}
          </button>
          {update.button}
        </footer>
      </main>
      {modal && (
        <Modal title={title} close={close} key={title}>
          {warning}
          {title === "Family or town name" && (
            <form
              onSubmit={(e) =>
                send(
                  { type: "renameTown", ...dataOf(e) },
                  null,
                  "Town name saved!",
                )
              }
            >
              <Field
                title="Family or town name"
                name="townName"
                max={32}
                value={s.townName || ""}
              />
              <p>
                Choose a unique nickname, 3–32 characters. Use it with your
                parent password to join on another device. Your Family ID still
                works.
              </p>
              <button className="primary" disabled={busy}>
                Save town name
              </button>
            </form>
          )}
          {title === "Save your Family ID" && (
            <>
              <p>
                Automatic sync is on for {s.townName || "your town"}. Keep this
                ID as a backup.
              </p>
              <strong style={{ userSelect: "all" }}>{item}</strong>
              <p>
                Choose Join synced town and enter your town name or this ID with
                your parent password. You can find the ID again in Guild
                Masters.
              </p>
              <button className="primary" onClick={close}>
                Done
              </button>
            </>
          )}
          {title === "Earn Adventure Coins" && (
            <EarnCoins {...{ s, now, nav }} />
          )}
          {title === "Return this item?" && (
            <>
              <p>
                You’ll give back <strong>{item.name}</strong> and get{" "}
                <strong>{item.coins} Adventure Coins</strong>. The item will
                leave your treehouse and basket.
              </p>
              <p>
                {item.full
                  ? "This uses your full refund for the week."
                  : "That’s 90% of " +
                    item.paid +
                    " coins, rounded to the nearest coin. Wait until Monday for a full refund."}
              </p>
              <div className="actions">
                <button className="primary" onClick={close}>
                  Keep it
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    send(
                      {
                        type: "campRefund",
                        target: item.target,
                        coins: item.coins,
                        confirm: true,
                      },
                      null,
                      item.coins + " Adventure Coins returned!",
                    )
                  }
                >
                  Return for {item.coins} coins
                </button>
              </div>
            </>
          )}
          {title === "Release to the wild?" && (
            <>
              <p>
                {item.name} will leave your treehouse. You’ll keep a picture in
                Pets I’ve met and can find another egg while exploring.
              </p>
              <p>You can’t undo this goodbye.</p>
              <div className="actions">
                <button className="primary" onClick={close}>
                  Keep my buddy
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    send(
                      { type: "campRelease", target: item.id, confirm: true },
                      "Mystery egg",
                      "Your buddy is off on a new adventure!",
                    )
                  }
                >
                  Release to the wild
                </button>
              </div>
            </>
          )}
          {title === "Start a new expedition?" && (
            <>
              <p>
                This will replace your unfinished{" "}
                {item.type === "groveStart"
                  ? "Guardian Grove game"
                  : "Wilds round"}
                . You keep all completed levels, stars and badges.
              </p>
              <div className="actions">
                <button onClick={close}>Cancel</button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    send(
                      item,
                      item.type === "groveStart" ? "GrovePlay" : "WildPlay",
                    )
                  }
                >
                  Start expedition
                </button>
              </div>
            </>
          )}
          {title === "Start over?" && (
            <>
              <p>
                You'll go back to question 1 with a fresh round. Your answers
                from the unfinished round will be cleared. You keep all your
                stars and badges.
              </p>
              <div className="actions">
                <button onClick={close}>Cancel</button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => send(item, "Battle")}
                >
                  Start over
                </button>
              </div>
            </>
          )}
          {title === "Practice mode" && (
            <>
              <p>
                Try the app with pretend money. Skip ahead to see what happens
                on payday, when savings unlock or when a check-in arrives.
              </p>
              <div className="actions">
                {[1, 7].map((days) => (
                  <button
                    key={days}
                    onClick={() =>
                      send(
                        { type: "skip", days },
                        "Today",
                        "Time jumped ahead!",
                      )
                    }
                  >
                    Skip {duration(days)}
                  </button>
                ))}
                <button onClick={() => send({ type: "reset" }, "Today")}>
                  Reset practice
                </button>
              </div>
              <button className="primary" onClick={() => open("Family setup")}>
                Start family setup
              </button>
            </>
          )}
          {title === "Inbox" && (
            <>
              <p>
                {s.notices.length
                  ? "Your town updates"
                  : "You’re all caught up!"}
              </p>
              {[...s.notices]
                .sort((a, b) => b.time - a.time)
                .map((n) => (
                  <button
                    className="notice"
                    key={n.id}
                    onClick={async () => {
                      const b = s.buys.find((b) => b.alert === n.id);
                      await send({ type: "read", target: n.id }, n.page);
                      if (b) checkIn(b);
                    }}
                  >
                    <span>
                      {!n.read ? "● " : ""}
                      {n.name.replace(/^New bounty!/, "New mission!")}
                      <small>{when(n.time, true)}</small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              {key && "PushManager" in window && "Notification" in window ? (
                <button onClick={push}>Enable notifications</button>
              ) : (
                <small>
                  Reminders stay here. Device alerts need a push-enabled family
                  server and an installed app.
                </small>
              )}
            </>
          )}
          {adventureTitles.includes(title) && (
            <AdventureModal {...{ s, send, open, title, item }} />
          )}
          {title === "Finish mission" && (
            <>
              <Rank job={item} />
              <h3>{item.name}</h3>
              <p>{item.details}</p>
              <button
                className="primary"
                onClick={() =>
                  send(
                    { type: "submit", target: item.id },
                    null,
                    "Sent for a parent check!",
                  )
                }
              >
                Send for a parent check
              </button>
            </>
          )}
          {title === "Parents" && (
            <form
              onSubmit={(e) =>
                send({ type: "unlock", ...dataOf(e) }, "Parents")
              }
            >
              <Field
                title="Parent password"
                name="pass"
                type="password"
                max={128}
              />
              <button className="primary">Unlock</button>
            </form>
          )}
          {onDevice && title === "Restore backup" && <Restore send={send} />}
          {onDevice &&
            ["Create sync account", "Join synced town"].includes(title) && (
              <form
                onSubmit={(e) =>
                  send(
                    {
                      ...dataOf(e),
                      type:
                        title === "Join synced town"
                          ? "joinSync"
                          : "registerSync",
                    },
                    "Today",
                    "Automatic sync is on!",
                  )
                }
              >
                {title === "Create sync account" ? (
                  <>
                    <Field
                      name="townName"
                      title="Family or town name"
                      max={32}
                      value={s.townName || ""}
                    />
                    <small>
                      Pick a unique nickname like Maple Hollow. Use 3–32
                      characters. This name lets your family join on other
                      devices.
                    </small>
                    <p>
                      Enter your current parent password to save this town,
                      including the {usd(s.wallet)} wallet, to private cloud
                      storage. You’ll get a Family ID. Adding friends is
                      optional and separate.
                    </p>
                  </>
                ) : (
                  <>
                    <Field
                      name="familyId"
                      title="Family or town name, or Family ID"
                    />
                    <p>
                      Use your family’s name or ID. The original founding
                      account can use home. Friend codes go in Family
                      connections after registration. This device will use the
                      shared balances. Local records stay separate and won’t be
                      merged.
                    </p>
                  </>
                )}
                <Field
                  name="pass"
                  type="password"
                  max={128}
                  title="Parent password"
                />
                <button className="primary" disabled={busy}>
                  {title === "Join synced town"
                    ? "Connect this device"
                    : "Start syncing"}
                </button>
              </form>
            )}
          {title === "Family setup" && (
            <Setup send={send} localOnly={localOnly} open={open} />
          )}
          {[
            "New task",
            "Edit task",
            "New mission",
            "Wallet correction",
          ].includes(title) && <Manage {...{ item, title, send }} />}
          {["Add a wish", "Edit wish"].includes(title) && (
            <WishForm {...{ s, item, send }} />
          )}
          {title === "Let this wish go?" && (
            <>
              <p>
                It’s okay to change your mind about {item.name}. Your wallet
                stays the same.
              </p>
              <div className="actions">
                <button onClick={close}>Keep it</button>
                <button
                  className="primary"
                  onClick={() =>
                    send(
                      { type: "forget", target: item.id },
                      null,
                      "Wish removed. Your money is still yours!",
                    )
                  }
                >
                  Let it go
                </button>
              </div>
            </>
          )}
          {title === "Plan a purchase" && (
            <Plan {...{ s, item, send, open, now, when }} />
          )}
          {["Save for a week", "Save again"].includes(title) && (
            <Deposit {...{ s, item, send, now, when }} />
          )}
          {title === "Happiness check-in" && (
            <Question {...{ item, now, send, when }} />
          )}
          {busy && <small>Updating…</small>}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}

function Restore({ send }) {
  const [file, setFile] = useState(""),
    [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) =>
        send(
          { ...dataOf(e), type: "restore", backup: file },
          "Today",
          "Welcome back!",
        )
      }
    >
      <p>
        Use a Rising Heroes backup from Guild Masters to start with your saved
        balances and tasks. This copy lives in this browser. It won’t sync with
        other devices.
      </p>
      <label>
        Backup file
        <input
          required
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            setError("");
            setFile("");
            const chosen = e.target.files[0];
            if (!chosen) return;
            try {
              setFile(await chosen.text());
            } catch {
              setError("Couldn’t read this file. Try again.");
            }
          }}
        />
      </label>
      {error && <small>{error}</small>}
      <Field
        title="Set parent password (8+ characters)"
        name="parent"
        type="password"
        max={128}
      />
      <button className="primary" disabled={!file}>
        Restore town
      </button>
    </form>
  );
}

function Setup({ send, localOnly, open }) {
  const [zone, set] = useState(DateTime.local().zoneName);
  return (
    <form
      onSubmit={(e) => {
        const a = dataOf(e);
        send(
          { type: "setup", ...a, opening: cents(a.amount) },
          "Today",
          "Welcome to your family town!",
        );
      }}
    >
      <p>
        Start fresh with two daily chores and $5 a week. Parents hold the real
        dollars and fund the 10% weekly savings reward. Practice money stays
        behind.
      </p>
      {onDevice && (
        <>
          <small>
            Use a regular tab on your hero’s device. This ledger stays in this
            browser until you enable automatic sync in Guild Masters.
          </small>
          <button type="button" onClick={() => open("Join synced town")}>
            Join synced town
          </button>
          <button type="button" onClick={() => open("Restore backup")}>
            Restore from a backup
          </button>
        </>
      )}
      {!localOnly && (
        <Field
          title="Server setup code"
          name="code"
          type="password"
          max={128}
        />
      )}
      <Field
        name="townName"
        title="Family or town name (optional)"
        required={false}
        max={32}
      />
      <small>
        Choose a nickname like Maple Hollow. You can use this name to join on
        another device when you create a sync account.
      </small>
      <label>
        Family time zone
        <select name="zone" value={zone} onChange={(e) => set(e.target.value)}>
          {[
            ...new Set([zone, ...(Intl.supportedValuesOf?.("timeZone") || [])]),
          ].map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </label>
      <label>
        First payday (today pays immediately)
        <input
          required
          type="date"
          name="first"
          min={DateTime.now().setZone(zone).toISODate()}
          defaultValue={DateTime.now()
            .setZone(zone)
            .plus({ days: 7 })
            .toISODate()}
        />
      </label>
      <Money title="Opening wallet ($)" start="0" required={false} />
      <Field
        title="Parent password (8+ characters)"
        name="parent"
        type="password"
        max={128}
      />
      <small>
        Use this password to unlock the town and open Guild Masters. Keep it
        private. Your hero can use a signed-in device on her own.
      </small>
      <button className="primary">Create family town</button>
    </form>
  );
}
function Manage({ item, title, send }) {
  const job = title === "New mission",
    fix = title === "Wallet correction";
  return (
    <form
      onSubmit={(e) => {
        const a = dataOf(e);
        send(
          {
            ...a,
            type: job
              ? "addJob"
              : fix
                ? "adjust"
                : item
                  ? "editTask"
                  : "addTask",
            target: item?.id,
            cents: cents(a.amount),
            sign: Number(a.sign),
          },
          null,
          "Saved!",
        );
      }}
    >
      <Field title={fix ? "Reason" : "Name"} value={item?.name} />
      {job ? (
        <>
          <RankSelect />
          <label>
            Hero skill
            <select name="attr" defaultValue={item?.attr || "Responsibility"}>
              {traits.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <Field title="What counts as done?" name="details" max={200} />
          <Money title="Reward ($)" />
        </>
      ) : fix ? (
        <>
          <label>
            Change
            <select name="sign">
              <option value="1">Add</option>
              <option value="-1">Subtract</option>
            </select>
          </label>
          <Money />
        </>
      ) : (
        <>
          <label>
            Type
            <select name="kind" defaultValue={item?.kind}>
              <option>Chore</option>
              <option>Study</option>
            </select>
          </label>
          <label>
            Repeat
            <select name="freq" defaultValue={item?.freq}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly · resets Monday</option>
            </select>
          </label>
        </>
      )}
      <button className="primary">{job ? "Post mission" : "Save"}</button>
      {!job && item?.id && (
        <button
          type="button"
          onClick={() => send({ type: "removeTask", target: item.id })}
        >
          Remove task
        </button>
      )}
    </form>
  );
}
function Plan({ s, item, send, open, now, when }) {
  const [price, set] = useState(item?.cents || 0),
    [days, choose] = useState(item?.days || ""),
    [custom, change] = useState(![1, 7, 14, 30].includes(item?.days || 7));
  const total = price + tax(price),
    enough = price > 0 && total <= s.wallet;
  return (
    <form
      onSubmit={(e) => {
        const a = dataOf(e),
          type = e.nativeEvent.submitter?.value || "wish";
        if (type === "deposit") open("Save for a week", { cents: total });
        else
          send(
            {
              type,
              name: a.name,
              cents: price,
              days: days || 0,
              target: item?.id,
            },
            type === "buy" ? "Diary" : "Wish list",
            type === "buy" ? "Added to your diary!" : "Wish saved!",
          );
      }}
    >
      <Field title="What would you like to buy?" value={item?.name} />
      <Money
        title="Price ($)"
        required={false}
        start={price ? price / 100 : ""}
        onChange={set}
      />
      <label>
        How long will you enjoy it?
        <select
          value={custom ? "custom" : days}
          onChange={(e) => {
            const d = Number(e.target.value);
            change(!d);
            choose(d || 3);
          }}
        >
          <option value="" disabled>
            Pick a time
          </option>
          {[1, 7, 14, 30].map((d) => (
            <option key={d} value={d}>
              {duration(d)}
              {d === 30 ? " (30 days)" : ""}
            </option>
          ))}
          <option value="custom">Custom days</option>
        </select>
      </label>
      {custom && (
        <label>
          Days
          <input
            type="number"
            min="1"
            max="365"
            required
            value={days || ""}
            onChange={(e) => choose(Number(e.target.value))}
          />
        </label>
      )}
      {days > 0 && (
        <small>We’ll check in on {when(now + days * DAY, true)}.</small>
      )}
      <div className="receipt">
        {[
          ["Wallet", s.wallet],
          ["Purchasing tax (10%)", tax(price)],
          ["Total withdrawal", total],
          ["Left to spend", s.wallet - total],
        ].map(([n, v]) => (
          <div className="line" key={n}>
            {n}
            <b>{usd(v)}</b>
          </div>
        ))}
      </div>
      {total > s.wallet && (
        <small>
          You need {usd(total - s.wallet)} more. Save this wish for later!
        </small>
      )}
      <button className="primary" value="buy" disabled={!enough || !days}>
        Buy it!
      </button>
      {price > 0 && (
        <button value="deposit" disabled={!enough}>
          Save {usd(total)} instead
        </button>
      )}
      <button value="wish">Decide later · Save wish</button>
    </form>
  );
}
function Deposit({ s, item, now, when, send }) {
  const renew = item?.ready,
    [c, set] = useState(renew ? maturity(item.cents) : item?.cents || 0);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(
          { type: renew ? "renew" : "deposit", target: item?.id, cents: c },
          "Bank",
          "Saved for a week!",
        );
      }}
    >
      {!renew && (
        <>
          <p>{usd(s.wallet)} ready to spend</p>
          <Money start={c ? c / 100 : ""} onChange={set} />
        </>
      )}
      <div className="receipt">
        Lock {usd(c)} until {when(now + WEEK, true)}. You can’t spend it before
        then.<h3>You’ll get {usd(maturity(c))} back</h3>Includes {usd(tax(c))}{" "}
        interest (10%).
      </div>
      <button className="primary" disabled={!c || (!renew && c > s.wallet)}>
        Lock {usd(c)} for 7 days
      </button>
    </form>
  );
}
function Question({ item: b, now, send, when }) {
  return (
    <form
      onSubmit={(e) => {
        const a = dataOf(e);
        send(
          {
            type: "answer",
            target: b.id,
            ...a,
            rating: e.nativeEvent.submitter.value,
          },
          "Diary",
          "Thanks for sharing!",
        );
      }}
    >
      <h3>Still enjoying {b.name}?</h3>
      <p>
        You thought you’d enjoy it for {duration(b.days)}. You spent{" "}
        {usd(b.total)} including tax.
      </p>
      <div className="receipt">
        What if you saved it? {comparison(b, now)}
        {Math.floor((now - b.time) / DAY) % 7 !== 0 &&
          " Next unlock · " +
            when(b.time + (Math.floor((now - b.time) / WEEK) + 1) * WEEK, true)}
      </div>
      <Field
        title="How long did you play with it? (optional)"
        name="actual"
        required={false}
      />
      {["Love it", "Sometimes", "I’m done"].map((x) => (
        <button key={x} value={x}>
          {x}
        </button>
      ))}
      <button
        type="button"
        onClick={() =>
          send(
            { type: "answer", target: b.id, later: true },
            "Diary",
            "See you tomorrow!",
          )
        }
      >
        Ask me later
      </button>
    </form>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register(base + "sw.js");

function WishForm({ s, item, send }) {
  const [price, set] = useState(item?.cents || 0);
  const total = price + tax(price),
    gap = total - s.wallet;
  return (
    <form
      onSubmit={(e) => {
        const a = dataOf(e);
        send(
          {
            type: "wish",
            target: item?.id,
            name: a.name,
            cents: price,
            days: item?.days || 0,
          },
          "Wish list",
          "Wish saved!",
        );
      }}
    >
      <Field title="What are you wishing for?" value={item?.name} />
      <Money
        title="Price ($) · optional"
        required={false}
        start={price ? price / 100 : ""}
        onChange={set}
      />
      {price > 0 ? (
        <div className="receipt">
          <div className="line">
            Goal with {usd(tax(price))} tax<b>{usd(total)}</b>
          </div>
          <div className="line">
            In your wallet<b>{usd(s.wallet)}</b>
          </div>
          <h3>{gap > 0 ? usd(gap) + " to go!" : "You have enough!"}</h3>
        </div>
      ) : (
        <small>Add a price to see how much you need to earn.</small>
      )}
      {!item && (
        <small>
          In two days we’ll ask if you still want it. You can change your mind
          anytime.
        </small>
      )}
      <button className="primary">Save wish</button>
    </form>
  );
}
function WishList({ s, now, when, open, send, nav }) {
  function keep(w) {
    if (!w.legacy)
      return send({ type: "keepWish", target: w.id }, null, "Wish kept!");
    try {
      localStorage.setItem(
        "wish-date:" + w.id,
        JSON.stringify({ added: w.added, kept: now }),
      );
    } catch {}
    send({}, null, "Wish kept!");
  }
  function jobs() {
    nav("Today");
    requestAnimationFrame(() =>
      document.querySelector(".board")?.scrollIntoView({ block: "center" }),
    );
  }
  return (
    <>
      <section className="wishIntro">
        <Art name="wallet" />
        <div>
          <h2>{usd(s.wallet)} ready to spend</h2>
          <p>
            See how close you are to each wish. They all use the same wallet.
            Saving a wish doesn’t spend any money.
          </p>
        </div>
      </section>
      {!s.wishes.length && (
        <section className="emptyWish">
          <Heart size={42} />
          <h2>What would you love to save for?</h2>
          <p>Pick something big or small. You can change your mind anytime.</p>
          <button onClick={() => open("Add a wish")}>Make my first wish</button>
        </section>
      )}
      <div className="goals">
        {[...s.wishes]
          .sort((a, b) => Number(!!b.alert) - Number(!!a.alert))
          .map((w) => {
            const total = w.cents + tax(w.cents),
              left = Math.max(0, total - s.wallet);
            return (
              <section className="goal" key={w.id}>
                <div className="line">
                  <h2>
                    <Heart fill="#ffc5dc" />
                    {w.name}
                  </h2>
                  <button
                    aria-label={"Edit " + w.name}
                    onClick={() => open("Edit wish", w)}
                  >
                    <Pencil size={18} />
                  </button>
                </div>
                <small>
                  Wished on {when(w.added)}
                  {w.kept
                    ? " · Still wanted on " + when(w.kept)
                    : !w.alert
                      ? " · Check-in " + when(w.added + 2 * DAY)
                      : ""}
                </small>
                {w.cents > 0 ? (
                  <>
                    <div className="goalNumbers line">
                      <strong>
                        {left ? usd(left) + " to go" : "Goal reached!"}
                      </strong>
                      <b>{usd(total)} goal</b>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={w.name + " wallet progress"}
                      aria-valuenow={Math.min(
                        100,
                        Math.floor((100 * s.wallet) / total),
                      )}
                      className="track"
                    >
                      <div
                        style={{
                          width: Math.min(100, (100 * s.wallet) / total) + "%",
                        }}
                      />
                    </div>
                    <small>
                      {usd(w.cents)} price + {usd(tax(w.cents))} tax
                    </small>
                  </>
                ) : (
                  <p>Add a price to start tracking this goal.</p>
                )}
                {w.alert && (
                  <div className="reflection">
                    <h3>Do you still want it?</h3>
                    <p>
                      You made this wish {Math.floor((now - w.added) / DAY)}{" "}
                      days ago. It’s okay if you’ve changed your mind.
                    </p>
                    <div className="actions">
                      <button onClick={() => keep(w)}>Still want it</button>
                      <button onClick={() => open("Let this wish go?", w)}>
                        Changed my mind
                      </button>
                    </div>
                  </div>
                )}
                <div className="line goalButtons">
                  {!total ? (
                    <button onClick={() => open("Edit wish", w)}>
                      Add a price
                    </button>
                  ) : left ? (
                    <button className="primary" onClick={jobs}>
                      <Compass size={20} /> See missions
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => open("Plan a purchase", w)}
                    >
                      Plan a purchase
                    </button>
                  )}
                  <button
                    aria-label={"Remove " + w.name}
                    onClick={() => open("Let this wish go?", w)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </section>
            );
          })}
      </div>
    </>
  );
}
