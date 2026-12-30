import { schoolAction } from "./school.js";
import { campAction, discover, earnPick, earnRegion } from "./camp.js";
import { expedition } from "./wild.js";
import { DateTime } from "luxon";
import { battle, traits, xp, kit, tiers } from "./heroes.js";
export const ranks = [
  "Bronze",
  "Silver",
  "Gold",
  "Platinum",
  "Diamond",
  "Legendary",
];
export const missionStars = (j) =>
  [3, 5, 8, 12, 20, 30][ranks.indexOf(j.rank)] ?? 3;
export const stars = (s) =>
  (s.questStars || 0) +
  (s.bonusStars || 0) +
  s.jobs.reduce((n, j) => n + (j.status === "paid" ? missionStars(j) : 0), 0);
export const DAY = 86400000,
  WEEK = DAY * 7;
export const tax = (c) => Math.floor((c + 5) / 10),
  maturity = (c) => c + tax(c);
export const usd = (c) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    c / 100,
  );
export function requireThat(v, msg = "Check your entries.") {
  if (!v) throw new Error(msg);
}
function amount(c) {
  requireThat(
    Number.isSafeInteger(c) && c > 0 && c <= 100000000,
    "Enter a positive dollar amount up to $1,000,000.",
  );
  return c;
}
function label(x, max = 70) {
  requireThat(
    typeof x === "string" && x.trim() && x.length <= max,
    "Enter a short description.",
  );
  return x.trim();
}
export const local = (s, t) => DateTime.fromMillis(t, { zone: s.zone });
export const dateKey = (s, t) => local(s, t).toISODate();
export const period = (s, task, t) =>
  task.freq === "weekly"
    ? local(s, t).startOf("week").toISODate()
    : dateKey(s, t);
export const finished = (s, task, t) => task.last === period(s, task, t);
export function townName(value) {
  requireThat(typeof value === "string", "Choose a family or town name.");
  const name = value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/’/g, "'");
  requireThat(
    name.length >= 3 &&
      name.length <= 32 &&
      /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '&-]*$/u.test(name) &&
      !/^(home|[0-9a-f]{18})$/i.test(name),
    "Choose a name with 3–32 letters, numbers, spaces, apostrophes, & or hyphens. Home and Family IDs are reserved.",
  );
  return name;
}
export function create({ zone, first, opening, townName: preferred }, now) {
  const start = DateTime.fromISO(first, { zone });
  requireThat(
    start.isValid &&
      start.toISODate() === first &&
      first >= DateTime.fromMillis(now, { zone }).toISODate(),
    "Choose a valid time zone and a first payday today or later.",
  );
  const s = {
    zone,
    next: first,
    ...(preferred?.trim() ? { townName: townName(preferred) } : {}),
    wallet: 0,
    tasks: ["Make my bed", "Brush my teeth"].map((name, i) => ({
      id: "starter" + i,
      name,
      kind: "Chore",
      freq: "daily",
    })),
    jobs: [],
    events: [],
    deposits: [],
    wishes: [],
    buys: [],
    badges: [],
    notices: [],
    rev: 0,
  };
  if (opening !== 0)
    post(s, "opening", "Opening balance", amount(opening), now);
  tick(s, now);
  return s;
}
function post(s, id, name, delta, time, extra = {}) {
  requireThat(!s.events.some((e) => e.id === id), "Already recorded.");
  requireThat(
    Number.isSafeInteger(s.wallet + delta) && s.wallet + delta >= 0,
    "There isn’t enough money in your wallet.",
  );
  s.wallet += delta;
  s.events.unshift({ id, name, delta, time, ...extra });
}
function notice(s, id, name, page, time) {
  s.notices.unshift({ id, name, page, time });
}
function badge(s, key) {
  if (!s.badges.includes(key)) s.badges.push(key);
}
export function tick(s, now) {
  const today = dateKey(s, now);
  while (s.next <= today) {
    const key = "pay-" + s.next,
      time = DateTime.fromISO(s.next, { zone: s.zone }).toMillis();
    post(s, key, "Weekly allowance", 500, time);
    notice(s, key, "Payday! $5 landed in your wallet.", "Wallet", time);
    s.next = DateTime.fromISO(s.next, { zone: s.zone })
      .plus({ weeks: 1 })
      .toISODate();
  }
  for (const d of s.deposits)
    if (!d.ready && now >= d.end) {
      d.ready = true;
      badge(s, "bank");
      post(s, "earn-" + d.id, "Bank interest +" + usd(tax(d.cents)), 0, d.end, {
        interest: tax(d.cents),
      });
      notice(
        s,
        "ready-" + d.id,
        usd(d.cents) +
          " grew to " +
          usd(maturity(d.cents)) +
          "! Choose what to do next.",
        "Bank",
        d.end,
      );
    }
  for (const w of s.wishes) {
    if (w.added != null && !w.kept && !w.alert && now >= w.added + 2 * DAY) {
      w.alert = "wish-" + w.id;
      notice(
        s,
        w.alert,
        "Still wishing for " + w.name + "?",
        "Wish list",
        w.added + 2 * DAY,
      );
    }
  }
  for (const b of s.buys)
    if (!b.rating && b.due <= now && !b.alert) {
      b.alert = "ask-" + b.id + "-" + b.due;
      notice(s, b.alert, "Still enjoying " + b.name + "?", "Diary", b.due);
    }
}
export const parentActions = [
  "setSchool",
  "addTask",
  "editTask",
  "removeTask",
  "addJob",
  "rankMission",
  "difficulty",
  "publish",
  "approve",
  "retry",
  "handoff",
  "adjust",
  "cancelJob",
];
export function act(s, a, now, parent = false) {
  const { type, id, target, cents } = a;
  requireThat(typeof id === "string" && /^[a-zA-Z0-9-]{1,64}$/.test(id));
  if (parentActions.includes(type))
    requireThat(parent, "Unlock the parent area first.");
  const find = (list) => {
    const row = list.find((x) => x.id === target);
    requireThat(row, "This has already changed.");
    return row;
  };
  const remove = (list) => list.splice(list.indexOf(find(list)), 1);
  const read = (key) => {
    const n = s.notices.find((x) => x.id === key);
    if (n) n.read = true;
  };
  const lock = (c) => {
    s.deposits.unshift({
      id,
      cents: c,
      start: now,
      end: now + WEEK,
      ready: false,
    });
  };
  switch (type) {
    case "setSchool":
    case "wordStart":
    case "wordStop":
    case "wordCheck":
    case "wordNext":
      schoolAction(s, a, dateKey(s, now));
      break;
    case "groveStart":
    case "groveAnswer":
    case "wildStart":
    case "wildAnswer":
      expedition(s, a, dateKey(s, now));
      if (type === "groveAnswer" || type === "wildAnswer") {
        const game = type === "groveAnswer" ? s.groveArcade : s.wild;
        if (!game.round)
          earnRegion(
            s,
            dateKey(s, now),
            type === "groveAnswer" ? 1 : 2,
            game.result,
          );
        if (!game.round || game.round.step > a.step)
          discover(s, dateKey(s, now), "puzzle");
      }
      break;
    case "difficulty":
      requireThat(Number.isInteger(a.tier) && tiers[a.tier]);
      s.tier = a.tier;
      break;
    case "publish":
      requireThat(s.profile, "Create a hero profile first.");
      s.sharedProfile = a.share
        ? { name: s.profile.name, avatar: s.profile.avatar, bio: s.profile.bio }
        : null;
      break;
    case "startFight":
    case "checkFight":
    case "finishFight":
      battle(s, a, now);
      if (type === "finishFight" && s.result.won) {
        earnRegion(s, dateKey(s, now), 1, s.result);
        discover(s, dateKey(s, now), "puzzle");
        if (s.result.mastery?.up && s.result.mastery.step === 3)
          earnPick(s, dateKey(s, now), 1, s.result);
      }
      break;
    case "equip": {
      const { items, companions } = kit(s, stars(s));
      requireThat(
        items.includes(a.gear) &&
          companions.includes(a.pet) &&
          Array.isArray(a.showcase) &&
          a.showcase.length <= 5 &&
          a.showcase.every((x) => s.badges.includes(x)),
        "Pick unlocked items and up to five badges.",
      );
      s.starter ??= a.pet;
      s.pet = a.pet;
      s.gear = a.gear;
      s.showcase = a.showcase;
      break;
    }
    case "profile": {
      requireThat(Number.isInteger(a.avatar) && a.avatar >= 0 && a.avatar < 6);
      s.profile = {
        name: label(a.name, 24),
        avatar: a.avatar,
        bio: a.bio ? label(a.bio, 300) : "",
        dream: a.dream ? label(a.dream, 100) : "",
      };
      break;
    }
    case "done": {
      const t = find(s.tasks);
      requireThat(!finished(s, t, now), "Already complete!");
      t.last = period(s, t, now);
      discover(s, dateKey(s, now), "quest");
      s.camp.coins += 2;
      xp(s, t.kind === "Study" ? traits[0] : traits[1]);
      s.questStars = (s.questStars || 0) + 1;
      if (s.tasks.every((t) => finished(s, t, now))) badge(s, "day");
      break;
    }
    case "addTask":
    case "editTask": {
      requireThat(
        ["Chore", "Study"].includes(a.kind) &&
          ["daily", "weekly"].includes(a.freq),
      );
      const row = { name: label(a.name), freq: a.freq, kind: a.kind };
      if (type === "addTask") s.tasks.push({ id, ...row });
      else Object.assign(find(s.tasks), row);
      break;
    }
    case "removeTask":
      remove(s.tasks);
      break;
    case "rankMission": {
      const j = find(s.jobs);
      requireThat(j.status === "open" && ranks.includes(a.rank));
      j.rank = a.rank;
      break;
    }
    case "addJob":
      requireThat(ranks.includes(a.rank ?? "Bronze"));
      s.jobs.unshift({
        id,
        name: label(a.name),
        details: label(a.details, 200),
        cents: amount(cents),
        attr: traits.includes(a.attr) ? a.attr : traits[1],
        rank: a.rank ?? "Bronze",
        status: "open",
      });
      notice(s, id, "New mission! " + a.name, "Today", now);
      break;
    case "cancelJob":
      requireThat(find(s.jobs).status === "open");
      remove(s.jobs);
      break;
    case "submit":
    case "retry":
    case "approve": {
      const j = find(s.jobs);
      requireThat(
        j.status === (type === "submit" ? "open" : "pending"),
        "Mission already updated.",
      );
      if (type === "submit") j.status = "pending";
      if (type === "retry") {
        j.status = "open";
        notice(s, id, "Try again with " + j.name, "Today", now);
      }
      if (type === "approve") {
        xp(s, j.attr, missionStars(j));
        j.status = "paid";
        discover(s, dateKey(s, now), "quest");
        s.camp.coins += 5;
        post(s, "job-" + j.id, j.name, j.cents, now);
        badge(s, "job");
        notice(
          s,
          id,
          "Mission complete! " +
            j.name +
            " earned you " +
            usd(j.cents) +
            " and " +
            missionStars(j) +
            " stars!",
          "Wallet",
          now,
        );
      }
      break;
    }
    case "deposit":
      xp(s, traits[5]);
      post(s, id, "Saved for a week", -amount(cents), now);
      lock(cents);
      break;
    case "collect":
    case "renew": {
      const d = find(s.deposits);
      requireThat(d.ready, "Still locked.");
      const c = maturity(d.cents);
      if (type === "collect") post(s, id, "Moved from bank", c, now);
      else {
        post(s, id, "Saved " + usd(c) + " again", 0, now);
        lock(c);
      }
      read("ready-" + d.id);
      remove(s.deposits);
      break;
    }
    case "keepWish": {
      const w = find(s.wishes);
      if (w.alert) read(w.alert);
      w.alert = null;
      w.kept = now;
      break;
    }
    case "forget":
      if (find(s.wishes).alert) read(find(s.wishes).alert);
      remove(s.wishes);
      break;
    case "wish":
    case "buy": {
      const w = {
        id,
        name: label(a.name),
        cents: type === "wish" && !cents ? 0 : amount(cents),
        days: a.days,
      };
      requireThat(
        Number.isInteger(a.days) &&
          a.days >= (type === "wish" ? 0 : 1) &&
          a.days <= 365,
      );
      const previous = target ? find(s.wishes) : null;
      if (previous?.alert && type === "buy") read(previous.alert);
      if (target) remove(s.wishes);
      if (type === "wish") {
        s.wishes.unshift({
          ...previous,
          ...w,
          id: previous?.id ?? id,
          added: previous?.added ?? now,
        });
      } else {
        const fee = tax(cents),
          total = cents + fee;
        post(s, id, w.name, -total, now, { price: cents, tax: fee });
        s.buys.unshift({
          ...w,
          time: now,
          due: now + a.days * DAY,
          total,
          fee,
        });
      }
      break;
    }
    case "answer": {
      const b = find(s.buys);
      requireThat(b.alert && !b.rating);
      read(b.alert);
      b.alert = null;
      if (a.later) b.due = now + DAY;
      else {
        requireThat(["Love it", "Sometimes", "I’m done"].includes(a.rating));
        xp(s, traits[5]);
        b.rating = a.rating;
        b.answered = now;
        if (a.actual) b.actual = label(a.actual);
      }
      break;
    }
    case "handoff": {
      const b = find(s.buys);
      requireThat(!b.paid);
      b.paid = now;
      break;
    }
    case "adjust":
      requireThat(a.sign === 1 || a.sign === -1);
      post(s, id, "Correction · " + label(a.name), amount(cents) * a.sign, now);
      break;
    case "read":
      find(s.notices).read = true;
      break;
    default:
      campAction(s, a, dateKey(s, now));
  }
}
export function comparison(b, now) {
  const days = Math.floor((now - b.time) / DAY),
    weeks = Math.floor(days / 7);
  let c = b.total;
  for (let i = 0; i < weeks; i++) c = maturity(c);
  const assumption = days > 7 ? "Imagine saving again each week. " : "";
  return (
    assumption +
    (days % 7 === 0 && weeks
      ? "You could collect " + usd(c) + " today."
      : usd(c) +
        " would still be locked. You could collect " +
        usd(maturity(c)) +
        " in " +
        (7 - (days % 7)) +
        (days % 7 === 6 ? " day." : " days."))
  );
}
