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
    ...bosses
      .filter((b) => s.badges.some((x) => x.startsWith(b[3] + " ·")))
      .map((b) => b[5]),
  ];
  const companions = pets.filter(
    (p, i) => p === s.starter || i < level || !s.starter,
  );
  return { level, items, companions };
}
export const badgeName = (k) =>
  ({ job: "Trailblazer", day: "Daily star", bank: "Super saver" })[k] || k;
const words =
  "bridge castle treasure island lantern forest village compass adventure mountain courage explore dragon journey river knight shield friend garden flower bright gentle magic whisper autumn captain careful curious question answer village kingdom challenge beautiful mysterious knowledge strength wonderful adventure tomorrow lightning different discover impossible enormous champion creature invisible dangerous excellent imagine patience".split(
    " ",
  );
const shuffle = (xs) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
export function deck(kind, tier, table, count) {
  const cards = [];
  const add = (q, a, why, options) =>
    cards.push({ q, a: String(a), why, options });
  if (kind === 7)
    return shuffle(range(7).flatMap((i) => deck(i - 1, tier, 0, 3))).slice(
      0,
      count,
    );
  const size = [20, 100, 500][tier];
  if (kind === 3) {
    for (const w of new Set(words.slice(tier * 10, tier * 10 + 30))) {
      const i = Math.floor(w.length / 2),
        bad = w.slice(0, i) + w.slice(i + 1),
        other = w.slice(0, i) + w[i] + w.slice(i);
      add(
        "Which word is spelled correctly?",
        w,
        "Look closely at " + w.split("").join(" "),
        shuffle([w, bad, other]),
      );
    }
  } else if (kind === 5) {
    const names = ["Ari", "Zoe", "Kai", "Luna", "Pip"],
      places = ["lake", "tower", "garden", "cave", "bridge"];
    for (const name of names)
      for (const place of places) {
        const [obj, alt, third] = shuffle([
          "lantern",
          "map",
          "compass",
          "rope",
          "kite",
        ]);
        const [next, last] = shuffle(places.filter((p) => p !== place));
        const text =
          name +
          " picked up a " +
          obj +
          " by the " +
          place +
          ". Then " +
          name +
          " visited the " +
          next +
          " before reaching the " +
          last +
          ".";
        add(
          text +
            " " +
            [
              "What did " + name + " find?",
              "Where did " + name + " go second?",
              "Which stop came just before the " + last + "?",
            ][tier],
          tier ? next : obj,
          tier
            ? "Follow the order: " + place + ", " + next + ", " + last + "."
            : "Read the first sentence again.",
          shuffle(tier ? [place, next, last] : [obj, alt, third]),
        );
      }
  } else if (kind === 1 || kind === 2) {
    for (const x of table
      ? [table]
      : range(kind === 1 ? 12 : [5, 10, 12][tier]))
      for (const y of range(12)) {
        if (kind === 1 && !table && x > y) continue;
        if (kind === 1)
          add(
            x + " × " + y,
            x * y,
            y + " groups of " + x + " make " + x * y + ".",
          );
        else add(x * y + " ÷ " + x, y, x + " × " + y + " = " + x * y);
      }
  } else if (kind === 4) {
    for (const d of range(10).slice(1))
      for (let n = 1; n < d; n++) {
        const m = tier + 2;
        if (!tier)
          add(
            n +
              " of " +
              d +
              " gems are red. What is the top number in the fraction of red gems?",
            n,
            "Count only the red gems.",
          );
        else if (tier === 1)
          add(
            n + "/" + d + " = ?/" + d * m,
            n * m,
            "Multiply both numbers by " + m + ".",
          );
        else
          add(
            "What is " + n + "/" + d + " of " + d * m + " stars?",
            n * m,
            "Divide by " + d + ", then multiply by " + n + ".",
          );
      }
  } else
    for (let i = 1; i <= 40; i++) {
      const x = Math.floor(Math.random() * size) + i + 1,
        y = i;
      if (kind === 0)
        add(
          i % 2 ? x + " + " + y : x + " − " + y,
          i % 2 ? x + y : x - y,
          i % 2
            ? "Count forward " + y + " from " + x + "."
            : "Count back " + y + " from " + x + ".",
        );
      else if (!tier)
        add(
          "Pay 100¢ for a " + i * 2 + "¢ snack. Change in cents?",
          100 - i * 2,
          "Subtract " + i * 2 + " from 100.",
        );
      else
        add(
          (tier === 1
            ? "With 10% tax, what does a $"
            : "After one week at 10%, what is a $") +
            i * 10 +
            (tier === 1
              ? " item cost in dollars?"
              : " deposit worth in dollars?"),
          11 * i,
          "Add one tenth of " + 10 * i + " to the original amount.",
        );
    }
  return shuffle(cards).slice(0, count);
}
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
      table = a.table || 0;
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
    const count = a.team ? 10 : table ? 12 : 20;
    const cards = deck(kind, tier, table, count);
    check(cards.length === count);
    s.fight = {
      id: a.id,
      kind,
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
  check(Array.isArray(a.answers) && a.answers.length === f.cards.length);
  const misses = f.cards.filter((q, i) => q.a !== String(a.answers[i]).trim());
  const score = f.cards.length - misses.length,
    won = score >= (f.team ? 8 : f.table ? 11 : 18);
  const b = bosses[f.kind],
    key = f.table ? "Table " + f.table : b[3] + " · " + tiers[f.tier];
  let earned = 0;
  if (
    won &&
    !f.team &&
    award(s, key, f.table ? 3 : b[4], f.kind === 6 ? traits[5] : traits[0])
  )
    earned = f.table ? 3 : b[4];
  if (!f.team && f.kind === 1) {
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
    if (!f.table && score === 20) award(s, "Diamond Dragon", 0, traits[0]);
  }
  s.review = misses;
  s.result = {
    kind: f.kind,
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
