import { pausedFight } from "./camp.js";
export const traits = [
  "Knowledge",
  "Responsibility",
  "Kindness",
  "Creativity",
  "Courage",
  "Financial Wisdom",
];
export const pets = [
  "🐇 Rabbit",
  "🦊 Fox",
  "🐼 Panda",
  "🐅 Tiger",
  "🦉 Owl",
  "🐉 Dragon",
  "🐆 Snow leopard",
];
export const levels = [
  "Rookie Explorer",
  "Trail Scout",
  "Forest Ranger",
  "Treasure Hunter",
  "Crystal Guardian",
  "Dragon Rider",
  "Royal Champion",
  "Master Explorer",
  "Legendary Hero",
  "Guardian of the Starlands",
];
export const thresholds = [0, 10, 25, 50, 100, 175, 275, 400, 700, 1000];
export const gear = [
  "🧭 Compass",
  "🎒 Scout pack",
  "🪶 Ranger hat",
  "🛡️ Wing shield",
  "💎 Crystal staff",
  "🪁 Sky cape",
  "👑 Royal crown",
  "🔭 Telescope",
  "⚔️ Star blades",
  "🌟 Guardian armor",
];
export const tiers = ["Apprentice", "Adventurer", "Champion"];
export const bosses = [
  [
    "🐺",
    "Timberfang",
    "Addition & subtraction",
    "Number Scout",
    10,
    "🐾 Paw boots",
  ],
  ["🐲", "Multiplicus", "Times tables", "Dragon Slayer", 20, "🔥 Fire cape"],
  [
    "🐙",
    "Professor Octavius",
    "Division",
    "Division Master",
    20,
    "🐚 Shell helm",
  ],
  ["🧙", "Spellbinder", "Spelling", "Word Wizard", 15, "🪄 Spell wand"],
  ["🗿", "Fraction Golem", "Fractions", "Fraction Hero", 25, "🔨 Stone hammer"],
  [
    "🦉",
    "Ancient Librarian",
    "Reading",
    "Master Reader",
    20,
    "📜 Magic scroll",
  ],
  [
    "👑",
    "King Coin",
    "Money skills",
    "Financial Wizard",
    25,
    "🪙 Gold pendant",
  ],
  [
    "🐉",
    "Shadow Dragon",
    "Mixed challenge",
    "Legendary Scholar",
    50,
    "🌙 Moon cloak",
  ],
];
export function xp(s, attr, n = 1) {
  s.traits ??= {};
  const key = traits.includes(attr) ? attr : traits[1];
  s.traits[key] = (s.traits[key] || 0) + n;
}
export function award(s, key, points, attr) {
  if (s.badges.includes(key)) return false;
  s.badges.push(key);
  s.bonusStars = (s.bonusStars || 0) + points;
  xp(s, attr, points);
  return true;
}
export function kit(s, total) {
  const level = thresholds.filter((t) => total >= t).length;
  const items = [
    ...gear.slice(0, level),
    ...(s.badges.includes("Wilds Champion") ? ["🔱 Oracle crown"] : []),
    ...bosses
      .filter((b) => s.badges.some((x) => x.startsWith(b[3] + " ·")))
      .map((b) => b[5]),
  ];
  const companions = pets.filter(
    (p, i) => p === s.starter || i < level || !s.starter,
  );
  if (s.badges.includes("Memory Keeper")) companions.push("🦦 Marsh otter");
  return { level, items, companions };
}
export const badgeName = (k) =>
  ({ job: "Trailblazer", day: "Daily star", bank: "Super saver" })[k] || k;
import { gradeDeck as deck } from "./grade3.js";
export { deck };
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
export const cleared = (s, kind, tier = s.tier || 0) =>
  s.badges.includes(bosses[kind][3] + " · " + tiers[tier]);
export const progress = (s, kind, tier = s.tier || 0) =>
  cleared(s, kind, tier) ? 5 : s.grove3?.[tier + "-" + kind] || 0;
export const passMark = (f) => (f.stage ? 4 : f.team ? 10 : f.table ? 11 : 20);
export function canFight(s, kind, tier) {
  return (
    kind !== 7 ||
    bosses
      .slice(0, 7)
      .every((b) => s.badges.includes(b[3] + " · " + tiers[tier]))
  );
}
export function battle(s, a, now) {
  const check = (ok, msg) => {
    if (!ok) throw Error(msg || "Check your battle.");
  };
  if (a.type === "startFight") {
    const tier = s.tier || 0,
      kind = a.kind,
      table = a.table || 0,
      stage = a.stage ?? 0;
    check(Number.isInteger(stage) && stage >= 0 && stage <= 4);
    check(!stage || (!a.team && !table && kind !== 7));
    check(
      Number.isInteger(kind) &&
        bosses[kind] &&
        Number.isInteger(table) &&
        table >= 0 &&
        table <= 12,
    );
    check(!table || kind === 1);
    check(
      canFight(s, kind, tier),
      "Defeat the first seven guardians at this difficulty.",
    );
    if (!table && !a.team && kind !== 7)
      check(
        (stage || 5) <= progress(s, kind, tier) + 1,
        "Finish the earlier trail stops first.",
      );
    const count = stage ? 5 : a.team ? 10 : table ? 12 : 20;
    const cards = deck(kind, tier, table, count, stage);
    check(cards.length === count);
    s.fight = {
      id: a.id,
      kind,
      stage,
      tier,
      table,
      team: a.team || null,
      cards,
      started: now,
      timed: !!a.timed,
    };
    return;
  }
  const f = s.fight;
  check(f && a.target === f.id, "Start a fresh battle.");
  if (a.type === "checkFight") {
    const { index, value } = a;
    check(!pausedFight(f), "Restart the boss or use a lifeline.");
    const last = f.feedback;
    const card = f.cards[index];
    check(Number.isInteger(index) && card && typeof value === "string");
    check(
      card.options ? card.options.includes(value) : /^\d{1,5}$/.test(value),
    );
    // Older rounds kept their already submitted answers in session storage.
    const previous = f.first ?? a.previous ?? [];
    if (last)
      check(
        index === last.index + Number(last.correct),
        "Resume the current question.",
      );
    else
      check(
        Array.isArray(previous) &&
          previous.length === index &&
          previous.every((v) => typeof v === "string" && v.length <= 300),
      );
    f.first = [...previous];
    if (index === previous.length) f.first.push(value);
    const correct = value === card.a;
    const saved = last?.index === index && last.saved;
    if (saved && correct) {
      f.first[index] = value;
      f.saves = (f.saves || 0) + 1;
    }
    const tries = (last?.index === index ? last.tries : 0) + 1;
    f.feedback = {
      index,
      value,
      correct,
      tries,
      why: correct || tries >= 2 ? card.why : "",
      help: !correct && tries >= 2 ? card.a : "",
    };
    return;
  }
  // Keep finish-only submissions working for clients with the previous app open.
  if (f.first)
    check(
      f.feedback?.correct && f.feedback.index === f.cards.length - 1,
      "Check every answer before submitting.",
    );
  const answers = f.first ?? a.answers;
  check(Array.isArray(answers) && answers.length === f.cards.length);
  const misses = f.cards.filter((q, i) => q.a !== String(answers[i]).trim());
  const score = f.cards.length - misses.length,
    won = score >= passMark(f);
  const b = bosses[f.kind],
    key = f.stage
      ? "Stop " + f.stage
      : f.table
        ? "Table " + f.table
        : b[3] + " · " + tiers[f.tier];
  let earned = 0;
  if (f.stage && won && f.stage > progress(s, f.kind, f.tier)) {
    s.grove3 ??= {};
    s.grove3[f.tier + "-" + f.kind] = f.stage;
    earned = 1;
    s.bonusStars = (s.bonusStars || 0) + earned;
    xp(s, f.kind === 6 ? traits[5] : traits[0], earned);
  }
  if (
    won &&
    !f.stage &&
    !f.team &&
    award(s, key, f.table ? 3 : b[4], f.kind === 6 ? traits[5] : traits[0])
  )
    earned = f.table ? 3 : b[4];
  if (!f.team && !f.stage && f.kind === 1) {
    for (const [start, end, title] of [
      [1, 5, "Bronze Dragon"],
      [6, 10, "Silver Dragon"],
      [11, 12, "Gold Dragon"],
    ]) {
      if (
        range(end)
          .slice(start - 1)
          .every((i) => s.badges.includes("Table " + i))
      )
        award(s, title, 0, traits[0]);
    }
    if (!f.table && !f.saves && score === 20)
      award(s, "Diamond Dragon", 0, traits[0]);
  }
  s.review = misses;
  s.result = {
    firstTry: !!f.first,
    saves: f.saves || 0,
    kind: f.kind,
    stage: f.stage || 0,
    tier: f.tier,
    table: f.table,
    team: f.team,
    score,
    count: f.cards.length,
    won,
    key,
    earned,
    seconds: f.timed ? Math.round((now - f.started) / 1000) : null,
  };
  delete s.fight;
}
