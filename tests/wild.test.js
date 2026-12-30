import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { act, create, stars } from "../ledger.js";
import { lands, games, puzzle, solves } from "../puzzles.js";
import { guild } from "../guild.js";
import { kit } from "../heroes.js";
const now = Date.now();
const hero = () =>
  create(
    {
      zone: "UTC",
      first: new Date(now + 4 * 86400000).toISOString().slice(0, 10),
      opening: 1500,
    },
    now,
  );
const run = (s, a) => act(s, { id: randomUUID(), ...a }, now, false);
function answer(s) {
  const r = s.wild.round;
  return {
    type: "wildAnswer",
    target: r.id,
    step: r.step,
    values: puzzle(r).answer,
  };
}
function finish(s, data) {
  run(s, { type: "wildStart", ...data });
  while (s.wild.round) run(s, answer(s));
  return s.wild.result;
}
test("All levels, hidden Oracle, collectible gear and private stars", () => {
  const s = hero();
  assert.throws(() => run(s, { type: "wildStart", land: 7, level: 5 }));
  for (let land = 0; land < 7; land++) {
    assert.throws(() => run(s, { type: "wildStart", land, level: 3 }));
    for (let level = 1; level <= 5; level++) {
      const result = finish(s, { land, level });
      assert.ok(result.earned > 0);
      assert.equal(finish(s, { land, level }).earned, 0);
    }
    assert.ok(s.badges.includes(lands[land][4]));
  }
  assert.equal(finish(s, { land: 7, level: 5 }).count, 7);
  assert.ok(kit(s, stars(s)).items.includes("🔱 Oracle crown"));
  assert.ok(kit(s, stars(s)).companions.includes("🦦 Marsh otter"));
  assert.equal(s.wallet, 1500);
});
test("Game rounds, duplicate submissions, hints and daily rewards", () => {
  const s = hero();
  for (let game = 0; game < games.length; game++) {
    run(s, { type: "wildStart", game });
    const a = answer(s);
    run(s, { ...a, values: [] });
    run(s, { ...a, values: [] });
    run(s, a);
    assert.equal(s.wild.round.difficulty, 1);
    assert.throws(() => run(s, a));
    while (s.wild.round) run(s, answer(s));
    assert.equal(s.wild.result.clean, 2);
    assert.equal(finish(s, { game }).earned, 0);
  }
  assert.equal(finish(s, { daily: true }).earned, 2);
  assert.equal(finish(s, { daily: true }).earned, 0);
  assert.equal(s.wallet, 1500);
});
test("Every generated puzzle is playable across 5000 seeds", () => {
  for (let i = 0; i < 5000; i++) {
    const p = puzzle({
      seed: String(i),
      game: i % 16 < 8 ? i % 8 : null,
      land: i % 7,
      level: (i % 5) + 1,
      step: i % 3,
      difficulty: (i % 5) + 1,
    });
    assert.ok(solves(p, p.answer), p.title);
    assert.ok(!solves(p, []));
    assert.equal(new Set(p.choices).size, p.choices.length);
  }
});
test("Approved game teams only share completion and need every hero", () => {
  const a = { s: hero() },
    b = { s: hero() },
    g = guild(a);
  const play = (id, data) =>
    g.run(id, { id: randomUUID(), ...data }, now, true);
  play("home", { type: "invite" });
  const other = g.register(g.view("home", true).code, b, now);
  play("home", {
    type: "allowFriend",
    target: g.view("home", true).pending[0].key,
  });
  play("home", { type: "formTeam", friends: [other], boss: 8 });
  const target = g.view("home", true).teams[0].id;
  play(other, { type: "acceptTeam", target });
  for (const [id, record] of [
    ["home", a],
    [other, b],
  ]) {
    assert.throws(() => play(id, { type: "wildStart", game: 2, team: target }));
    play(id, { type: "wildStart", game: 0, team: target });
    while (record.s.wild.round) play(id, answer(record.s));
    if (id === "home") assert.equal(stars(a.s), 0);
  }
  for (const s of [a.s, b.s]) {
    assert.equal(stars(s), 5);
    assert.equal(s.wallet, 1500);
  }
  assert.ok(!JSON.stringify(g.view(other, false)).includes("stats"));
});
test("Grove arcade has independent rewards and no wallet or trail changes", () => {
  const s = hero();
  function play(data) {
    run(s, { type: "groveStart", ...data });
    while (s.groveArcade.round) {
      const r = s.groveArcade.round,
        p = puzzle(r);
      assert.ok(solves(p, p.answer));
      run(s, {
        type: "groveAnswer",
        target: r.id,
        step: r.step,
        values: p.answer,
      });
    }
    return s.groveArcade.result.earned;
  }
  assert.equal(play({ daily: true }), 2);
  assert.equal(play({ daily: true }), 0);
  assert.equal(finish(s, { daily: true }).earned, 2);
  for (let game = 0; game < 7; game++) {
    assert.equal(play({ game }), 3);
    assert.equal(play({ game }), 0);
  }
  assert.equal(s.wallet, 1500);
  assert.equal(s.grove3, undefined);
  assert.equal(s.wild.wins.length, 0);
});
