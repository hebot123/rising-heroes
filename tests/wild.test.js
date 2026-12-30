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
  const other = g.register(b);
  play(other, { type: "redeem", code: g.view("home", true).code });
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
test("Number choices never reveal the answer by size", () => {
  const ranks = {};
  for (let i = 0; i < 12000; i++) {
    const grove = i % 3 === 0,
      wild = i % 3 === 1,
      n = Math.floor(i / 3);
    const p = puzzle({
      seed: "s" + i,
      grove,
      game: grove ? n % 7 : wild ? n % 8 : null,
      land: n % 7,
      level: (i % 5) + 1,
      step: Math.floor(i / 21) % 3,
      difficulty: (i % 5) + 1,
      rules: 2,
    });
    if (p.type !== "pick" || !p.choices.every((v) => /^\d+$/.test(v))) continue;
    assert.equal(new Set(p.choices).size, 4);
    assert.ok(solves(p, p.answer));
    assert.ok(p.choices.every((v) => Number(v) > 0));
    const rank = p.choices.filter((v) => +v < +p.answer[0]).length;
    (ranks[p.title] ??= [0, 0, 0, 0])[rank]++;
  }
  assert.equal(Object.keys(ranks).length, 8);
  for (const [title, counts] of Object.entries(ranks)) {
    const total = counts.reduce((a, b) => a + b);
    assert.ok(Math.max(...counts) / total < 0.45, title + " " + counts);
  }
});
test("The last ferry needs both seats and price, and saved rounds still work", () => {
  let exact = 0,
    cheapest = 0;
  const boat = (v) => v.match(/\d+/g).map(Number);
  for (let i = 0; i < 3000; i++) {
    const r = { seed: "f" + i, game: null, land: 6, step: 1, level: 2 };
    r.difficulty = (i % 5) + 1;
    const p = puzzle({ ...r, rules: 2 });
    const people = Number(p.art.match(/\d+/)[0]);
    const best = p.choices
      .map(boat)
      .filter(([seats]) => seats >= people)
      .sort((a, b) => a[1] - b[1]);
    assert.equal(new Set(p.choices).size, 3);
    assert.deepEqual(boat(p.answer[0]), best[0]);
    assert.ok(best.length === 2 && best[0][1] < best[1][1]);
    exact += best[0][0] === people;
    cheapest += p.choices.every((v) => boat(v)[1] >= best[0][1]);
    const old = puzzle(r);
    assert.equal(boat(old.answer[0])[0], people);
    assert.ok(solves(old, old.answer));
  }
  assert.ok(exact / 3000 < 0.6 && cheapest / 3000 < 0.6);
});
test("Wilds boss requires a fresh lifeline for every mistake or a restart", () => {
  const s = hero();
  for (let level = 1; level <= 4; level++) finish(s, { land: 0, level });
  const start = () => run(s, { type: "wildStart", land: 0, level: 5 });
  start();
  run(s, answer(s));
  const good = answer(s),
    bad = { ...good, values: [] };
  const save = () =>
    run(s, {
      type: "campLife",
      mode: "use",
      target: good.target,
      step: 1,
      region: "wild",
    });
  run(s, bad);
  assert.throws(() => run(s, good), /lifeline/);
  save();
  assert.throws(save);
  run(s, bad);
  assert.throws(() => run(s, good), /lifeline/);
  save();
  run(s, good);
  assert.equal(s.wild.round.step, 2);
  run(s, { ...answer(s), values: [] });
  start();
  assert.equal(s.wild.round.step, 0);
  assert.equal(s.wild.levels[0], 4);
});
