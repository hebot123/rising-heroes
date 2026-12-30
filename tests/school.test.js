import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { act, create, DAY, stars } from "../ledger.js";
import { parseSchool } from "../school.js";
import { guild } from "../guild.js";
const now = Date.parse("2026-08-01T12:00:00Z");
const family = () =>
  create({ zone: "UTC", first: "2026-08-03", opening: 1234 }, now);
const input = {
  type: "setSchool",
  previous: null,
  title: "Mountain",
  spelling: "1. river\n2. bridge, can’t, high-five",
  vocabulary:
    "river = a stream of water\nvalley - land between hills\nridge: a long, narrow hill\nforest",
};
function run(s, a, parent = false, time = now) {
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
    time,
    parent,
  );
}
test("Only a parent can publish, update or clear a private list", () => {
  const s = family();
  assert.throws(() => run(s, input), /parent/);
  run(s, input, true);
  const l = s.school;
  assert.equal(l.words.length, 7);
  assert.equal(l.words[0].meaning, "a stream of water");
  assert.equal(l.words[5].meaning, "a long, narrow hill");
  assert.throws(() => run(s, input, true), /changed/);
  assert.throws(
    () => parseSchool({ ...input, vocabulary: "river = water\nriver = car" }),
    /one meaning/,
  );
  assert.throws(() =>
    run(s, { ...input, previous: l.id, spelling: "", vocabulary: "" }, true),
  );
  assert.throws(() => run(s, { ...input, previous: l.id, clear: true }));
  const g = guild({
    s,
    guild: {
      families: { friend: { s: family() } },
      bonds: [{ pair: ["home", "friend"], ok: true }],
      teams: [],
      mail: [],
      invites: [],
    },
  });
  assert.ok(!JSON.stringify(g.view("friend", true)).includes("Mountain"));
  run(s, { ...input, previous: l.id, clear: true }, true);
  assert.equal(s.school, undefined);
});
test("Practice rotates all words, validates steps, reviews misses and awards once per day", () => {
  const s = family();
  run(s, input, true);
  const start = (mode) => run(s, { type: "wordStart", mode });
  function solve(time = now) {
    const r = s.school.round;
    const word = s.school.words[r.cards[r.step].index].word;
    run(
      s,
      { type: "wordCheck", value: word.toUpperCase().replace("’", "'") },
      false,
      time,
    );
    assert.throws(() => run(s, { type: "wordCheck", value: word }));
    run(s, { type: "wordNext" }, false, time);
  }
  start("spell");
  const first = s.school.round;
  assert.throws(() => run(s, { type: "wordNext" }));
  run(s, { type: "wordCheck", value: "oops" });
  assert.throws(() => run(s, { type: "wordNext" }));
  while (s.school.round) solve();
  assert.equal(s.school.result.first, 4);
  assert.equal(s.school.review.length, 1);
  assert.equal(stars(s), 3);
  assert.equal(s.camp.rewards[1].pending, 1);
  assert.deepEqual(s.camp.today.done, ["puzzle"]);
  start("spell");
  assert.equal(s.school.round.cards.length, 2);
  assert.equal(
    new Set([...first.cards, ...s.school.round.cards].map((c) => c.index)).size,
    7,
  );
  while (s.school.round) solve();
  run(s, { type: "wordStart", mode: "spell", review: true });
  assert.equal(s.school.round.cards.length, 1);
  solve();
  assert.equal(s.school.review.length, 0);
  assert.equal(stars(s), 3);
  start("meaning");
  assert.equal(s.school.round.cards.length, 3);
  for (const c of s.school.round.cards)
    assert.ok(c.choices.includes(c.index) && c.choices.length === 3);
  while (s.school.round) solve(now + DAY);
  assert.equal(stars(s), 6);
  assert.equal(s.wallet, 1234);
});
test("Edits keep practiced words and invalidate stale rounds", () => {
  const s = family();
  run(s, { ...input, spelling: "fox", vocabulary: "" }, true);
  run(s, { type: "wordStart", mode: "tiles" });
  const old = s.school;
  run(s, { type: "wordCheck", value: "fox" });
  run(s, { type: "wordNext" });
  run(s, { type: "wordStart", mode: "spell" });
  run(
    s,
    { ...input, editing: true, previous: old.id, spelling: "owl, fox" },
    true,
  );
  assert.equal(s.school.played.tiles[1], 1);
  assert.throws(() =>
    run(s, {
      type: "wordCheck",
      target: old.round.id,
      list: old.id,
      step: 0,
      value: "fox",
    }),
  );
});

test("Town names resolve only to one family and stable IDs work after renames", () => {
  const root = { s: family() },
    g = guild(root);
  const id = g.register({ s: { ...family(), townName: "  Magic   Maple " } });
  assert.equal(g.resolve("magic MAPLE"), id);
  assert.equal(g.resolve(id), id);
  assert.throws(
    () => g.register({ s: { ...family(), townName: "Magic Maple" } }),
    /taken/,
  );
  assert.throws(() =>
    g.run(id, { type: "renameTown", townName: "Magic Hill" }, now, false),
  );
  assert.throws(() =>
    g.run(id, { type: "renameTown", townName: "home" }, now, true),
  );
  g.run(id, { type: "renameTown", townName: "Magic Hill" }, now, true);
  assert.equal(g.resolve("Magic Maple"), undefined);
  assert.equal(g.resolve("magic hill"), id);
  assert.equal(g.resolve(id), id);
  assert.equal(g.resolve("home"), "home");
});
test("Full spelling test covers only assigned spelling, including lists over five", () => {
  const s = family();
  run(s, { ...input, spelling: "sun, moon, sky, lake, river, fox" }, true);
  run(s, { type: "wordStart", mode: "test" });
  const r = s.school.round;
  assert.equal(r.cards.length, 6);
  for (const c of r.cards) {
    const w = s.school.words[c.index];
    assert.ok(w.spelling);
    if (r.step === 0) run(s, { type: "wordCheck", value: "oops" });
    run(s, { type: "wordCheck", value: w.word });
    run(s, { type: "wordNext" });
  }
  assert.equal(s.school.lastTest.first, 5);
  run(s, { type: "wordStart", mode: "test", review: true });
  assert.equal(s.school.round.cards.length, 1);
});
