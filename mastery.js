// Math mastery. A trail stop goes from Learned to Practiced to Mastered, or
// straight to Mastered with a Prove it round. A mastered skill is never due again.
import { DateTime } from "luxon";
import { progress } from "./heroes.js";
import { gradeDeck, trails } from "./grade3.js";

// Word, reading and fraction stops need more questions before they can join.
export const subjects = [0, 1, 2, 6];
export const steps = ["Not started", "Learned", "Practiced", "Mastered"];
export const gaps = { practice: 3, master: 21, proof: 7 };
export const proofCount = 10,
  proofPass = 9;
export const tracked = (kind, stage) =>
  subjects.includes(kind) && stage >= 1 && stage <= 4;
// Only Wolfwood's later stops change with the difficulty. Elsewhere the three
// modes ask the same questions, so they share one record.
export const skillKey = (kind, stage, tier) =>
  kind + "-" + stage + (kind === 0 && stage > 1 ? "-" + tier : "");
export const dayOf = (s, now) =>
  DateTime.fromMillis(now, { zone: s.zone || "UTC" }).toISODate();
export const later = (day, days) =>
  DateTime.fromISO(day).plus({ days }).toISODate();
export const isMastered = (s, kind, stage, tier) =>
  tracked(kind, stage) && s.mastery?.[skillKey(kind, stage, tier)]?.step === 3;

export function skill(s, kind, stage, day, tier = s.tier || 0) {
  const key = skillKey(kind, stage, tier),
    rec = s.mastery?.[key] || {};
  const cleared = [0, 1, 2].some(
    (t) => skillKey(kind, stage, t) === key && progress(s, kind, t) >= stage,
  );
  const step = rec.step || Number(cleared);
  // Stops cleared before mastery existed have no date, so they are ready now.
  const opens =
    step === 1
      ? rec.learned && later(rec.learned, gaps.practice)
      : step === 2
        ? later(rec.practiced, gaps.master)
        : null;
  const next = [opens, rec.wait].filter(Boolean).sort().at(-1) || null;
  const learning = step === 1 || step === 2;
  const open = stage <= progress(s, kind, tier) + 1;
  return {
    ...rec,
    kind,
    stage,
    step,
    next: learning && next > day ? next : null,
    due: learning && open && !(next > day),
    canProve: step < 3 && open && !(rec.proofWait > day),
  };
}
export const skillsOf = (s, kind, day, tier) =>
  [1, 2, 3, 4].map((stage) => skill(s, kind, stage, day, tier));
// Optional suggestions. Mastered skills and stops she has not cleared stay out.
export const comebacks = (s, day) =>
  subjects
    .flatMap((kind) => skillsOf(s, kind, day))
    .filter((x) => x.due)
    .sort((a, b) =>
      (a.practiced || a.learned || "").localeCompare(
        b.practiced || b.learned || "",
      ),
    )
    .slice(0, 3);
export const skillName = (kind, stage) => trails[kind][stage + 1];

export function proofDeck(kind, stage, tier) {
  const cards = new Map();
  for (let i = 0; i < 100 && cards.size < proofCount; i++)
    for (const c of gradeDeck(kind, tier, 0, 5, stage))
      cards.set(c.q + "\n" + c.a + "\n" + JSON.stringify(c.model), c);
  return [...cards.values()].slice(0, proofCount);
}
const record = (s, f) =>
  ((s.mastery ??= {})[skillKey(f.kind, f.stage, f.tier)] ??= {});
// Restarting after a miss uses up that attempt, so a check can't be rerolled.
export function abandon(s, day) {
  const f = s.fight;
  if (!f || !(f.proof || f.check)) return;
  if (!(f.first || []).some((v, i) => v !== f.cards[i].a)) return;
  if (f.proof) record(s, f).proofWait = later(day, gaps.proof);
  else record(s, f).wait = later(day, 1);
}
// Runs after the score is known. `before` is the skill as it stood before this
// round, so a first clear only ever counts as Learned.
export function advance(s, f, before, score, won, seconds, day) {
  const rec = record(s, f),
    count = f.cards.length;
  rec.recent = [...(rec.recent || []), [score, count]].slice(-5);
  let best = false;
  if (!f.proof) {
    const old = rec.best;
    if (
      !old ||
      score > old[0] ||
      (score === old[0] && seconds != null && !(old[1] <= seconds))
    ) {
      best = !!old;
      rec.best = [score, seconds];
    }
  }
  let step = before.step,
    earned = 0;
  if (step < 3 && f.proof) {
    if (won) {
      earned = step < 2 ? 5 : 3;
      step = 3;
      rec.how = "proof";
    } else rec.proofWait = later(day, gaps.proof);
  } else if (step === 0 && won) {
    step = 1;
    rec.learned = day;
  } else if ((step === 1 || step === 2) && f.check) {
    if (won) {
      step++;
      earned = step;
      if (step === 2) rec.practiced = day;
      else rec.how = "steps";
    } else rec.wait = later(day, 1);
  }
  if (step > before.step) {
    rec.step = step;
    delete rec.wait;
    if (step === 3) {
      rec.mastered = day;
      delete rec.proofWait;
    }
  }
  return { earned, step, up: step > before.step, best };
}
