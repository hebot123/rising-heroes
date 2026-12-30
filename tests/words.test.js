import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { act, create, DAY, stars } from "../ledger.js";
import { comebackWords, wordSkill } from "../words.js";
import { dayOf } from "../mastery.js";
const now = Date.parse("2026-08-01T12:00:00Z");
const family = () =>
  create({ zone: "UTC", first: "2027-08-02", opening: 0 }, now);
const at = (days) => now + days * DAY;
function run(s, a, days = 0, parent = false) {
  const r = s.school?.round;
  act(
    s,
    {
      id: randomUUID(),
      list: s.school?.id,
      target: r?.id,
      step: r?.step,
      ...a,
    },
    at(days),
    parent,
  );
}
const save = (s, spelling, extra = {}, days = 0) =>
  run(
    s,
    {
      type: "setSchool",
      previous: s.school?.id ?? null,
      title: "Week",
      vocabulary: "",
      spelling,
      ...extra,
    },
    days,
    true,
  );
// Plays a whole round, missing the listed words on the first try.
function play(s, start, days = 0, wrong = []) {
  run(s, { type: "wordStart", ...start }, days);
  const asked = [];
  while (s.school.round) {
    const r = s.school.round,
      { word } = (r.words || s.school.words)[r.cards[r.step].index];
    asked.push(word);
    if (wrong.includes(word)) run(s, { type: "wordCheck", value: "zz" }, days);
    run(s, { type: "wordCheck", value: word }, days);
    run(s, { type: "wordNext" }, days);
  }
  return asked.sort();
}
const spell = (s, word, days = 0, kind = "spell") =>
  wordSkill(
    s,
    s.school.words.find((x) => x.word === word),
    kind,
    dayOf(s, at(days)),
  );

test("Words she already knows are mastered at once and leave the practice pool", () => {
  const s = family();
  save(s, "river, bridge, forest");
  play(s, { mode: "test" }, 0, ["forest"]);
  assert.equal(spell(s, "river").step, 3);
  assert.equal(spell(s, "forest").step, 0);
  assert.equal(s.school.result.bonus, 2);
  assert.equal(stars(s), 5);
  assert.deepEqual(play(s, { mode: "spell" }), ["forest"]);
  assert.deepEqual(play(s, { mode: "test", focus: true }), ["forest"]);
  assert.equal(spell(s, "forest").step, 1);
  assert.deepEqual(s.school.lastTest.missed, ["forest"]);
  // A replay of the full test never pays again.
  play(s, { mode: "test" });
  assert.equal(stars(s), 5);
});
test("Practiced words need spaced checks, and a check never follows practice", () => {
  const s = family();
  save(s, "river");
  play(s, { mode: "tiles" });
  play(s, { mode: "test" });
  assert.equal(spell(s, "river").step, 1);
  play(s, { mode: "test" }, 2);
  assert.equal(spell(s, "river", 2).step, 1);
  play(s, { mode: "spell" }, 3);
  play(s, { mode: "test" }, 3);
  assert.equal(spell(s, "river", 3).step, 1);
  play(s, { mode: "test" }, 4);
  assert.equal(spell(s, "river", 4).step, 2);
  play(s, { mode: "test" }, 24);
  assert.equal(spell(s, "river", 24).step, 2);
  play(s, { mode: "test" }, 25, ["river"]);
  assert.equal(spell(s, "river", 25).step, 2);
  assert.equal(spell(s, "river", 25).ready, false);
  play(s, { mode: "test" }, 25);
  assert.equal(spell(s, "river", 25).step, 2);
  play(s, { mode: "test" }, 26);
  assert.equal(spell(s, "river", 26).step, 3);
  play(s, { mode: "test" }, 27, ["river"]);
  assert.equal(spell(s, "river", 27).step, 3);
  assert.equal(spell(s, "river", 27).ready, false);
});
test("Leaving a round after a miss keeps the miss", () => {
  const s = family();
  save(s, "river");
  run(s, { type: "wordStart", mode: "test" });
  run(s, { type: "wordCheck", value: "zz" });
  run(s, { type: "wordStop" });
  play(s, { mode: "test" });
  assert.equal(spell(s, "river").step, 1);
});
test("A lucky clue is not mastery, and choices spoil a cold spelling check", () => {
  const s = family();
  save(s, "", {
    vocabulary: "river = moving water\nhill = high land\ncave = a hole in rock",
  });
  play(s, { mode: "meaning" });
  assert.equal(spell(s, "river", 0, "mean").step, 2);
  play(s, { mode: "meaning" }, 21);
  assert.equal(spell(s, "river", 21, "mean").step, 3);
  play(s, { mode: "test" }, 21);
  assert.equal(spell(s, "river", 21).step, 1);
});
test("Mastery outlasts the list, and unfinished words come back", () => {
  const s = family();
  save(s, "river, constructor", { vocabulary: "cave = a hole in rock" });
  play(s, { mode: "test" }, 0, ["constructor"]);
  play(s, { mode: "meaning" }, 0, ["cave"]);
  save(s, "ocean, river", {}, 7);
  assert.equal(spell(s, "river", 7).step, 3);
  assert.equal(spell(s, "ocean", 7).step, 0);
  const day = dayOf(s, at(7));
  assert.deepEqual(
    comebackWords(s, "spell", day).map((x) => x.word),
    ["constructor"],
  );
  const { played, review } = structuredClone(s.school);
  assert.deepEqual(play(s, { mode: "test", comeback: true }, 7), [
    "constructor",
  ]);
  assert.equal(s.words.constructor.spell.step, 1);
  assert.deepEqual(s.school.review, review);
  assert.deepEqual(s.school.played.meaning, played.meaning);
  assert.equal(s.school.lastTest, undefined);
  assert.deepEqual(comebackWords(s, "spell", day), []);
  assert.throws(() =>
    run(s, { type: "wordStart", mode: "test", comeback: true }, 7),
  );
  assert.throws(() =>
    run(s, { type: "wordStart", mode: "tiles", comeback: true }, 10),
  );
  assert.deepEqual(play(s, { mode: "meaning", comeback: true }, 7), ["cave"]);
});
test("Edits drop corrected words, keep a swapped week and reset a new meaning", () => {
  const s = family();
  save(s, "river, bridge, recieve", { vocabulary: "cave = a hole" });
  play(s, { mode: "test" });
  play(s, { mode: "meaning" });
  save(s, "river, bridge, receive", {
    editing: true,
    vocabulary: "cave = a hole in rock",
  });
  assert.equal(s.words.recieve, undefined);
  assert.equal(spell(s, "river").step, 3);
  assert.equal(spell(s, "cave", 0, "mean").step, 0);
  save(s, "ocean", { editing: true });
  assert.equal(s.words.river.spell.step, 3);
  assert.throws(() => save(s, "ocean", { testDay: "Friday" }), /date/);
  save(s, "ocean", { testDay: "2026-08-07" });
  assert.equal(s.school.testDay, "2026-08-07");
  play(s, { mode: "test" }, 0, ["ocean"]);
  save(s, "", { clear: true });
  assert.equal(s.words.ocean, undefined);
  assert.ok(s.words.river);
});
test("Practice from before mastery counts as Learned", () => {
  const s = family();
  save(s, "river, bridge");
  s.school.played = { test: [1, 1] };
  s.school.review = [{ index: 1, mode: "test" }];
  s.school.lastTest = {
    day: "2026-07-20",
    first: 1,
    count: 2,
    missed: ["bridge"],
  };
  assert.equal(spell(s, "river").step, 1);
  assert.ok(spell(s, "river").due);
  assert.equal(spell(s, "bridge").step, 0);
  play(s, { mode: "test" });
  assert.equal(spell(s, "river").step, 2);
  assert.equal(spell(s, "bridge").step, 1);
});
test("A first check of the whole list is also the last test score", () => {
  const s = family();
  save(s, "river, bridge");
  play(s, { mode: "test", focus: true }, 0, ["bridge"]);
  assert.equal(s.school.lastTest.first, 1);
  play(s, { mode: "test", focus: true });
  assert.equal(s.school.lastTest.first, 1);
});
