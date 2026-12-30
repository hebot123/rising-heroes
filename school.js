import { discover, earnRegion } from "./camp.js";
import { xp, traits } from "./heroes.js";
import {
  begin,
  carryWords,
  comebackWords,
  correct,
  forgetList,
  missed,
  normalizeWord,
  otherMeanings,
  skillOf,
  starCap,
  stillLearning,
} from "./words.js";
export { normalizeWord };

function check(ok, message = "Reopen the word quest to see the latest list.") {
  if (!ok) throw Error(message);
}
const clean = (text) =>
  text
    .trim()
    .replace(/^(?:\d+[.)]|[-*•])\s*/, "")
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFC");
export function parseSchool({ spelling, vocabulary, title }) {
  check(
    [spelling, vocabulary, title].every((x) => typeof x === "string") &&
      title.length <= 50,
    "Choose a shorter list name.",
  );
  check(
    new TextEncoder().encode(JSON.stringify([spelling, vocabulary, title]))
      .length <= 10000,
    "Please split this into smaller lists.",
  );
  const words = [];
  function add(text, vocab, meaning = "") {
    const word = clean(text),
      key = normalizeWord(word);
    check(
      /^[\p{L}][\p{L}\p{M}’' -]*$/u.test(word) && word.length <= 32,
      "Check “" +
        word.slice(0, 32) +
        "”. Use up to 32 letters, spaces, hyphens or apostrophes.",
    );
    check(
      meaning.length <= 200,
      "Shorten the meaning for " + word + " to 200 characters.",
    );
    const existing = words.find((x) => normalizeWord(x.word) === key);
    if (existing) {
      check(
        !existing.meaning || !meaning || existing.meaning === meaning,
        "Use one meaning for " + word + ".",
      );
      existing.meaning ||= meaning;
      existing.vocab ||= vocab;
      existing.spelling ||= !vocab;
    } else words.push({ word, meaning, vocab, spelling: !vocab });
  }
  for (const raw of spelling.split(/[\n,;]+/)) if (raw.trim()) add(raw, false);
  for (const raw of vocabulary.split("\n")) {
    if (!raw.trim()) continue;
    const parts = raw.trim().match(/^(.+?)(?:\s*[:=–—\t]\s*|\s+-\s+)(.*)$/);
    if (parts) add(parts[1], true, parts[2].trim());
    else for (const w of raw.split(/[,;]+/)) if (w.trim()) add(w, true);
  }
  check(
    words.length > 0 && words.length <= 60,
    "Enter 1 to 60 different words.",
  );
  return { title: title.trim() || "School words", words };
}
export const modes = ["tiles", "spell", "meaning", "test"];
export function wordPool(list, mode) {
  const onlySpelling = mode === "test" && list.words.some((w) => w.spelling);
  return list.words
    .map((_, i) => i)
    .filter((i) =>
      onlySpelling
        ? list.words[i].spelling
        : mode !== "meaning" || list.words[i].meaning,
    );
}
export function nextPool(list, mode, pool = wordPool(list, mode)) {
  const counts = list.played[mode] || [];
  const least = Math.min(...pool.map((i) => counts[i] || 0));
  return pool.filter((i) => (counts[i] || 0) === least);
}
function mix(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
export function schoolAction(s, a, day) {
  const list = s.school;
  if (a.type === "setSchool") {
    check(
      (list?.id ?? null) === a.previous,
      "The list changed. Reopen Homework before saving.",
    );
    if (a.clear === true) {
      forgetList(s);
      delete s.school;
      return;
    }
    const testDay = a.testDay || "";
    check(
      typeof testDay === "string" &&
        (!testDay ||
          (/^\d{4}-\d\d-\d\d$/.test(testDay) &&
            !Number.isNaN(Date.parse(testDay)))),
      "Check the school test date.",
    );
    const next = {
      ...parseSchool(a),
      ...(testDay && { testDay }),
      id: a.id,
      played: {},
      review: [],
    };
    carryWords(s, next, a.editing === true);
    if (list && a.editing === true) {
      next.words.forEach((entry, i) => {
        const old = list.words.findIndex(
          (x) => normalizeWord(x.word) === normalizeWord(entry.word),
        );
        if (old === -1) return;
        for (const mode of modes) {
          if (mode === "meaning" && list.words[old].meaning !== entry.meaning)
            continue;
          if (list.played[mode]?.[old])
            (next.played[mode] ??= [])[i] = list.played[mode][old];
        }
        for (const miss of list.review) {
          if (
            miss.index === old &&
            (miss.mode !== "meaning" ||
              list.words[old].meaning === entry.meaning)
          )
            next.review.push({ index: i, mode: miss.mode });
        }
      });
    }
    s.school = next;
    return;
  }
  check(list && a.list === list.id);
  if (a.type === "wordStart") {
    const mode = a.mode;
    check(modes.includes(mode));
    // Comeback words come from earlier lists, so the round carries its own words.
    const comeback =
      a.comeback === true && comebackWords(s, skillOf(mode), day);
    if (comeback) check(mode === "test" || mode === "meaning");
    const words = comeback
      ? [...comeback, ...(mode === "meaning" ? otherMeanings(s, comeback) : [])]
      : list.words;
    const pool = comeback ? words.map((_, i) => i) : wordPool(list, mode);
    const focus = a.focus === true && mode === "test";
    const learning = () => stillLearning(s, list, pool, mode, day);
    list.played[mode] ??= [];
    // Visit the whole list before repeating words in this game.
    const indices = comeback
      ? mix(comeback.map((_, i) => i))
      : a.review
        ? list.review
            .filter((miss) => miss.mode === mode)
            .map((miss) => miss.index)
        : mix(
            mode === "test"
              ? focus
                ? learning()
                : [...pool]
              : nextPool(list, mode, learning()),
          );
    check(indices.length, "No words to practice here yet.");
    const cards = indices
      .slice(0, mode === "test" ? indices.length : 5)
      .map((index) => {
        const entry = words[index];
        if (mode === "meaning") {
          const others = mix(
            pool.filter(
              (i) =>
                normalizeWord(words[i].meaning) !==
                normalizeWord(entry.meaning),
            ),
          );
          return { index, choices: mix([index, ...others.slice(0, 3)]) };
        }
        if (mode === "tiles") {
          const letters = Array.from(normalizeWord(entry.word)).filter(
            (c) => !/[ '-]/.test(c),
          );
          const tiles = mix([...letters]);
          if (tiles.join("") === letters.join("")) tiles.push(tiles.shift());
          return { index, tiles };
        }
        return { index };
      });
    list.round = {
      id: a.id,
      mode,
      cards,
      step: 0,
      review: !!a.review,
      ...(focus && { focus }),
    };
    if (comeback) {
      // Keep only the words this round can show.
      const used = [...new Set(cards.flatMap((c) => c.choices || [c.index]))];
      list.round.words = used.map((i) => words[i]);
      for (const c of cards) {
        c.index = used.indexOf(c.index);
        if (c.choices) c.choices = c.choices.map((i) => used.indexOf(i));
      }
    }
    begin(s, list.round, list.round.words || list.words, day);
    delete list.result;
    return;
  }
  const r = list.round;
  check(r && r.id === a.target && r.step === a.step);
  if (a.type === "wordStop") {
    delete list.round;
    return;
  }
  const card = r.cards[r.step],
    entry = (r.words || list.words)[card.index],
    { word } = entry;
  if (a.type === "wordCheck") {
    check(
      !card.solved &&
        typeof a.value === "string" &&
        a.value.trim() &&
        a.value.length <= 80,
    );
    if (normalizeWord(a.value) !== normalizeWord(word)) {
      if (!card.misses) missed(s, entry, r.mode, day);
      card.misses = (card.misses || 0) + 1;
      return;
    }
    card.solved = true;
    const step = !card.misses && correct(s, entry, r.mode, day);
    if (step) card.step = step;
    return;
  }
  check(a.type === "wordNext" && card.solved, "Solve this word first.");
  if (!r.words) {
    const plays = list.played[r.mode];
    plays[card.index] = (plays[card.index] || 0) + 1;
    list.review = list.review.filter(
      (miss) => miss.index !== card.index || miss.mode !== r.mode,
    );
    if (card.misses) list.review.push({ index: card.index, mode: r.mode });
  }
  if (++r.step < r.cards.length) return;
  const daily = s.wordRewardDay === day ? 0 : 3;
  const moved = r.cards
    .filter((c) => c.step)
    .map((c) => ({
      word: (r.words || list.words)[c.index].word,
      step: c.step,
    }));
  const bonus = Math.min(starCap, moved.filter((x) => x.step === 3).length);
  const earned = daily + bonus;
  const result = (list.result = {
    mode: r.mode,
    count: r.cards.length,
    first: r.cards.filter((c) => !c.misses).length,
    earned,
    ...(moved.length && { moved, bonus }),
  });
  const whole = r.cards.length === wordPool(list, "test").length;
  if (r.mode === "test" && !r.review && !r.words && whole)
    list.lastTest = {
      day,
      first: result.first,
      count: result.count,
      missed: r.cards
        .filter((c) => c.misses)
        .map((c) => list.words[c.index].word),
    };
  if (earned) {
    s.bonusStars = (s.bonusStars || 0) + earned;
    xp(s, traits[0], earned);
  }
  if (daily) {
    s.wordRewardDay = day;
    discover(s, day, "puzzle");
    earnRegion(s, day, 1, result);
  }
  delete list.round;
}
