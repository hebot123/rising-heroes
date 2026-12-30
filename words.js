// School word mastery. Records are kept by word, so they outlast the weekly list.
// Only the Spelling Test and Clue keeper count, because the other games show the word.
import { gaps, later } from "./mastery.js";

export const normalizeWord = (text) =>
  text
    .normalize("NFC")
    .replace(/[’‘]/g, "'")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
export const comebackSize = 5,
  starCap = 5;
export const skillOf = (mode) => (mode === "meaning" ? "mean" : "spell");
const isCheck = (mode) => mode === "test" || mode === "meaning";
const find = (s, word) => {
  const key = normalizeWord(word);
  return s.words && Object.hasOwn(s.words, key) ? s.words[key] : null;
};
// Clue keeper's choices show a spelling but not what the word means.
const reveal = (rec) => Object.assign(rec, { shown: true, told: true });
// Practice from before mastery existed: a clean last test counts as Learned.
function seed(s, entry) {
  const list = s.school,
    key = normalizeWord(entry.word),
    rec = { word: entry.word, meaning: entry.meaning };
  const i = list
    ? list.words.findIndex((x) => normalizeWord(x.word) === key)
    : -1;
  if (i === -1) return rec;
  const played = (mode) => list.played[mode]?.[i] > 0;
  const clean = (mode) =>
    played(mode) && !list.review.some((x) => x.index === i && x.mode === mode);
  if (["tiles", "spell", "meaning", "test"].some(played)) reveal(rec);
  if (clean("test"))
    rec.spell = {
      step: 1,
      ...(list.lastTest && { learned: list.lastTest.day }),
    };
  if (clean("meaning")) rec.mean = { step: 1 };
  return rec;
}
function record(s, entry) {
  const found = find(s, entry.word);
  if (found) return found;
  return ((s.words ??= {})[normalizeWord(entry.word)] = seed(s, entry));
}
function describe(x = {}, day) {
  const step = x.step || 0,
    learning = step === 1 || step === 2;
  const opens =
    step === 1
      ? x.learned && later(x.learned, gaps.practice)
      : step === 2
        ? later(x.practiced, gaps.master)
        : null;
  // Seeing the word earlier the same day would make the check too easy.
  const rested = x.seen && later(x.seen, 1);
  const next = [opens, rested].filter(Boolean).sort().at(-1) || null;
  return {
    ...x,
    step,
    next: learning && next > day ? next : null,
    due: (learning || (!step && !!x.missed)) && !(next > day),
    ready: step > 0 && !x.missed,
    needed: !!x.missed || !step || (learning && !(next > day)),
  };
}
export function wordSkill(s, entry, kind, day) {
  const rec = find(s, entry.word) || seed(s, entry);
  const other = kind === "mean" && rec.meaning !== entry.meaning;
  return describe(other ? {} : rec[kind], day);
}
// Words to ask next: not learned yet, missed, or ready for a check. Mastered words
// are only asked again when the child replays a finished list.
export const neededWords = (s, list, pool, mode, day) =>
  pool.filter((i) => wordSkill(s, list.words[i], skillOf(mode), day).needed);
export function stillLearning(s, list, pool, mode, day) {
  const now = neededWords(s, list, pool, mode, day);
  if (now.length) return now;
  const left = pool.filter(
    (i) => wordSkill(s, list.words[i], skillOf(mode), day).step < 3,
  );
  return left.length ? left : pool;
}
// Words from earlier lists that are ready for a check. Always optional.
export function comebackWords(s, kind, day) {
  const current = new Set(
    (s.school?.words || []).map((x) => normalizeWord(x.word)),
  );
  return Object.entries(s.words || {})
    .filter(([key, rec]) => !current.has(key) && describe(rec[kind], day).due)
    .map(([, rec]) => rec)
    .sort((a, b) => (a[kind].step || 0) - (b[kind].step || 0))
    .slice(0, comebackSize)
    .map(({ word, meaning }) => ({ word, meaning }));
}
export function pastWords(s) {
  const current = new Set(
    (s.school?.words || []).map((x) => normalizeWord(x.word)),
  );
  return Object.entries(s.words || {})
    .filter(([key]) => !current.has(key))
    .map(([, rec]) => rec);
}
export const otherMeanings = (s, entries) => {
  const used = new Set(entries.map((x) => normalizeWord(x.word)));
  return Object.values({ ...s.words })
    .concat(s.school?.words || [])
    .filter((x) => {
      const key = normalizeWord(x.word);
      return x.meaning && !used.has(key) && used.add(key);
    })
    .map(({ word, meaning }) => ({ word, meaning }));
};
// Rune scramble and Owl post show the word, so they are practice.
export function begin(s, round, words, day) {
  for (const card of round.cards) {
    const rec = record(s, words[card.index]);
    if (isCheck(round.mode)) {
      // Clue keeper's choices also show how other words are spelled.
      for (const i of card.choices || [])
        if (i !== card.index) record(s, words[i]).shown = true;
    } else {
      reveal(rec);
      (rec.spell ??= {}).seen = day;
    }
  }
}
export function missed(s, entry, mode, day) {
  const rec = reveal(record(s, entry));
  if (isCheck(mode))
    Object.assign((rec[skillOf(mode)] ??= {}), { seen: day, missed: day });
}
// A first-try answer. Returns the new step when the word moved up.
export function correct(s, entry, mode, day) {
  const rec = record(s, entry),
    kind = skillOf(mode),
    cold = !(kind === "mean" ? rec.told : rec.shown);
  reveal(rec);
  if (!isCheck(mode)) return 0;
  const before = describe(rec[kind], day),
    x = (rec[kind] ??= {});
  delete x.missed;
  let { step } = before;
  // Spelled from hearing alone, never having seen it here: she already knows it.
  // Clue keeper is multiple choice, so a lucky guess still needs one later check.
  if (!step) step = cold ? (kind === "spell" ? 3 : 2) : 1;
  else if (step < 3 && before.due) step++;
  if (step === before.step) return 0;
  x.step = step;
  if (step === 1) x.learned = day;
  if (step === 2) x.practiced = day;
  if (step === 3) {
    x.mastered = day;
    x.how = before.step ? "steps" : "proof";
    delete x.learned;
    delete x.practiced;
    delete x.seen;
  }
  return step;
}
// Called before a new list is saved, while the old one is still in place.
export function carryWords(s, next, editing) {
  const old = s.school?.words || [],
    keys = new Set(next.words.map((x) => normalizeWord(x.word)));
  const kept = old.filter((x) => keys.has(normalizeWord(x.word)));
  // Dropping a few words is a correction. Swapping most of them is a new week.
  const fixing = editing && kept.length * 2 > old.length;
  for (const entry of old) {
    const key = normalizeWord(entry.word);
    if (fixing && !keys.has(key)) {
      if (find(s, entry.word)) delete s.words[key];
    } else if (seed(s, entry).shown) record(s, entry);
  }
  for (const { word, meaning } of next.words) {
    const rec = find(s, word);
    if (!rec) continue;
    rec.word = word;
    if (meaning && meaning !== rec.meaning) {
      rec.meaning = meaning;
      delete rec.mean;
    }
  }
}
export function forgetList(s) {
  for (const { word } of s.school.words) {
    const rec = find(s, word);
    if (rec && rec.spell?.step !== 3 && rec.mean?.step !== 3)
      delete s.words[normalizeWord(word)];
  }
}
