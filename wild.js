import { pausedPuzzle } from "./camp.js";
import { lands, games, groveGames, puzzle, solves } from "./puzzles.js";
import { xp, traits } from "./heroes.js";

export function unlocked(w, land, level) {
  if (land === 7)
    return (
      level === 5 && lands.slice(0, 7).every((_, i) => w?.levels?.[i] === 5)
    );
  return (
    Number.isInteger(land) &&
    land >= 0 &&
    land < 7 &&
    Number.isInteger(level) &&
    level >= 1 &&
    level <= 5 &&
    level <= (w?.levels?.[land] || 0) + 1
  );
}
export const dailyKind = (day) => Math.floor(Date.parse(day) / 86400000) % 7;
export function expedition(s, a, day) {
  const check = (ok, msg = "Open this challenge again.") => {
    if (!ok) throw Error(msg);
  };
  const grove = a.type === "groveStart" || a.type === "groveAnswer";
  const catalog = grove ? groveGames : games;
  const w = (s[grove ? "groveArcade" : "wild"] ??= {
    levels: {},
    stats: {},
    wins: [],
  });
  if (a.type === "wildStart" || a.type === "groveStart") {
    const daily = a.daily === true,
      game = a.game ?? null,
      team = a.team || null;
    if (grove) check(!team && (daily || game !== null));
    const land = daily
      ? dailyKind(day)
      : game !== null
        ? grove
          ? game
          : games[game]?.[3]
        : a.land;
    const level = daily ? 2 : game !== null ? 2 : a.level;
    check(!daily || (game === null && !team));
    check(!team || (game !== null && typeof team === "string"));
    check(
      game === null
        ? daily || unlocked(w, land, level)
        : Number.isInteger(game) && !!catalog[game],
      "Complete the earlier challenges first.",
    );
    const seed = daily ? day : team || a.id;
    w.round = {
      rules: 3,
      grove,
      id: a.id,
      seed,
      land,
      game,
      day,
      daily,
      team,
      level,
      step: 0,
      misses: 0,
      tries: 0,
      clean: 0,
      difficulty: level,
      count: daily ? 1 : land === 7 ? 7 : level === 5 ? 5 : 3,
    };
    delete w.result;
    return;
  }
  const r = w.round;
  check(r && r.id === a.target && a.step === r.step);
  check(!pausedPuzzle(r), "Restart the boss or use a lifeline.");
  const p = puzzle(r);
  if (!solves(p, a.values)) {
    delete r.saved;
    r.misses++;
    r.tries++;
    return;
  }
  const stat = (w.stats[p.kind] ??= { solved: 0, first: 0, recent: [] });
  stat.solved++;
  if (!r.misses) {
    stat.first++;
  }
  if (!r.misses || r.saved) r.clean++;
  if (r.saved) r.saves = (r.saves || 0) + 1;
  delete r.saved;
  stat.recent = [...stat.recent, r.misses === 0].slice(-10);
  if (!r.team && !r.daily)
    r.difficulty = Math.min(
      5,
      Math.max(
        1,
        r.misses >= 2
          ? r.difficulty - 1
          : r.misses === 0
            ? r.difficulty + 1
            : r.difficulty,
      ),
    );
  r.misses = 0;
  r.step++;
  if (r.step < r.count) return;
  let earned = 0,
    badge = null;
  if (r.daily) {
    if (w.lastDaily !== r.day) {
      earned = 2;
      w.lastDaily = r.day;
    }
  } else if (r.game !== null) {
    if (!r.team && !w.wins.includes(r.game)) {
      w.wins.push(r.game);
      earned = 3;
      badge = catalog[r.game][0] + " Ace";
    }
  } else if (r.level > (w.levels[r.land] || 0)) {
    w.levels[r.land] = r.level;
    earned = r.land === 7 ? 25 : r.level === 5 ? 10 : 2;
    if (r.level === 5) badge = lands[r.land][4];
  }
  if (badge && !s.badges.includes(badge)) s.badges.push(badge);
  if (earned) {
    s.bonusStars = (s.bonusStars || 0) + earned;
    xp(s, r.land === 6 ? traits[5] : traits[0], earned);
  }
  w.result = { ...r, earned, badge };
  delete w.round;
}
