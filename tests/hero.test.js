import { campAction } from "../camp.js";
import test from "node:test";
import assert from "node:assert/strict";
import { battle, canFight, progress, deck } from "../heroes.js";
import { guild } from "../guild.js";
import { DAY, stars } from "../ledger.js";
import { passages } from "../grade3.js";

const hero = () => ({
  badges: [],
  jobs: [],
  wallet: 123,
  events: [],
  notices: [],
  rev: 1,
});
function play(s, kind, table = 0, miss = 0, stage = 0) {
  battle(s, { type: "startFight", id: "run", kind, table, stage }, 0);
  const answers = s.fight.cards.map((c, i) => (i < miss ? "wrong" : c.a));
  assert.equal(answers.length, stage ? 5 : table ? 12 : 20);
  battle(s, { type: "finishFight", target: "run", answers }, 1);
}
test("Every tier has eight battles, a gated finale and one-time solo rewards", () => {
  for (const tier of [0, 1, 2]) {
    const s = { ...hero(), tier };
    assert.equal(canFight(s, 7, tier), false);
    for (let i = 0; i < 8; i++) {
      if (i < 7) {
        assert.throws(() => play(s, i), /earlier/);
        assert.throws(() => play(s, i, 0, 0, 2), /earlier/);
        for (let n = 1; n <= 4; n++) {
          play(s, i, 0, 2, n);
          assert.equal(progress(s, i), n - 1);
          play(s, i, 0, 1, n);
          assert.equal(progress(s, i), n);
          assert.equal(s.result.earned, 1);
          play(s, i, 0, 0, n);
          assert.equal(s.result.earned, 0);
        }
      }
      play(s, i, 0, 3);
      assert.equal(s.result.won, false);
      play(s, i, 0, 1);
      assert.equal(s.result.won, false);
      play(s, i);
      assert.ok(s.result.earned);
      play(s, i);
      assert.equal(s.result.earned, 0);
    }
    assert.equal(s.wallet, 123);
    assert.ok(s.badges.includes("Diamond Dragon"));
  }
});
test("Times tables require 11 correct and award each milestone", () => {
  const s = hero();
  play(s, 1, 1, 2);
  assert.equal(stars(s), 0);
  for (let n = 1; n <= 12; n++) play(s, 1, n, 1);
  assert.equal(stars(s), 36);
  for (const medal of ["Bronze", "Silver", "Gold"])
    assert.ok(s.badges.includes(medal + " Dragon"));
});
test("Parents approve links and can only reward their own contribution once", () => {
  const a = { s: hero() },
    b = { s: hero() },
    g = guild(a);
  const run = (id, type, data = {}, admin = false) =>
    g.run(id, { type, ...data }, Date.now(), admin);
  assert.throws(() => run("home", "invite"));
  run("home", "invite", {}, true);
  const code = g.view("home", true).code;
  const id = g.register(b);
  assert.deepEqual(g.view(id, true).pending, []);
  assert.deepEqual(g.view("home", true).pending, []);
  assert.throws(() =>
    g.run(id, { type: "redeem", code }, Date.now() + 3 * DAY, true),
  );
  run(id, "redeem", { code }, true);
  assert.equal(g.view(id, false).friends.length, 0);
  const target = g.view("home", true).pending[0].key;
  assert.throws(() => run(id, "allowFriend", { target }, true));
  run("home", "allowFriend", { target }, true);
  run("home", "formTeam", { friends: [id], activity: 0 }, true);
  const task = { target: g.view(id, false).teams[0].id };
  for (const who of ["home", id]) run(who, "acceptTeam", task);
  for (const who of ["home", id]) run(who, "submitTeam", task);
  assert.throws(() => run(id, "verifyTeam", task));
  run("home", "verifyTeam", { ...task, cents: 50 }, true);
  assert.throws(() => run("home", "verifyTeam", { ...task, cents: 50 }, true));
  assert.equal(stars(a.s), 0);
  run(id, "verifyTeam", task, true);
  assert.equal(a.s.wallet, 173);
  assert.equal(b.s.wallet, 123);
  assert.equal(stars(a.s), 5);
  assert.equal(stars(b.s), 5);
});
test("Grade 3 questions and legacy progress", () => {
  const s = hero();
  s.badges.push("Dragon Slayer · Apprentice");
  assert.equal(progress(s, 1), 5);
  play(s, 1);
  assert.equal(s.result.earned, 0);
  for (let kind = 0; kind < 8; kind++) {
    for (let i = 0; i < 15; i++) {
      const cards = deck(kind, i % 3, 0, 20);
      assert.equal(cards.length, 20);
      for (const c of cards) {
        assert.ok(c.q && c.why);
        if (c.options) {
          assert.equal(new Set(c.options).size, 3);
          assert.ok(c.options.includes(c.a));
        } else assert.match(c.a, /^\d+$/);
        if (kind === 1 || kind === 2) assert.ok(Number(c.a) <= 100);
      }
    }
  }
});
test("Checking pauses a Guardian challenge until Submit and scores first tries", () => {
  for (const data of [
    { kind: 3, stage: 1 },
    { kind: 1, table: 7 },
  ]) {
    const s = hero();
    battle(s, { type: "startFight", ...data, id: "round" }, 0);
    const { cards } = s.fight;
    const check = (index, value) =>
      battle(s, { type: "checkFight", target: "round", index, value }, 1);
    const submit = () => battle(s, { type: "finishFight", target: "round" }, 2);
    const wrong = cards[0].options?.find((v) => v !== cards[0].a) ?? "999";
    check(0, wrong);
    assert.equal(s.fight.feedback.why, "");
    assert.throws(() => check(1, cards[1].a));
    assert.throws(submit);
    check(0, wrong);
    assert.equal(s.fight.feedback.help, cards[0].a);
    for (const [i, c] of cards.entries()) {
      check(i, c.a);
      assert.equal(s.fight.feedback.why, c.why);
      assert.throws(() => check(i, c.a));
    }
    assert.equal(stars(s), 0);
    assert.equal(s.result, undefined);
    submit();
    assert.equal(s.result.score, cards.length - 1);
    assert.equal(s.review.length, 1);
    assert.equal(s.result.won, true);
    assert.throws(submit);
    assert.equal(s.wallet, 123);
  }
});
test("Word and reading rounds change and use every question", () => {
  for (const [kind, size] of [
    [3, 12],
    [5, passages.length],
  ]) {
    const boss = new Set();
    for (let stage = 1; stage <= 4; stage++) {
      const seen = new Set(),
        rounds = new Set();
      for (let i = 0; i < 200; i++) {
        const cards = deck(kind, 0, 0, 5, stage).map((c) => c.q + c.a);
        assert.equal(new Set(cards).size, 5);
        cards.forEach((c) => seen.add(c));
        rounds.add(cards.join());
      }
      assert.equal(seen.size, size);
      assert.ok(rounds.size > 50);
    }
    for (let i = 0; i < 200; i++) {
      const cards = deck(kind, 0, 0, 20).map((c) => c.q + c.a);
      assert.equal(new Set(cards).size, 20);
      cards.forEach((c) => boss.add(c));
    }
    assert.equal(boss.size, 4 * size);
  }
});
test("Fraction choices have no fixed position by size", () => {
  const value = (v) => v.split("/").reduce((a, b) => a / b);
  for (const stage of [1, 2]) {
    const ranks = [0, 0, 0];
    for (let i = 0; i < 400; i++)
      for (const c of deck(4, 0, 0, 5, stage)) {
        assert.equal(new Set(c.options).size, 3);
        assert.ok(c.options.includes(c.a));
        assert.equal(
          c.options.filter((v) => value(v) === value(c.a)).length,
          1,
        );
        ranks[c.options.filter((v) => value(v) < value(c.a)).length]++;
      }
    assert.ok(Math.max(...ranks) / 2000 < 0.6, ranks.join());
  }
});
test("Team bosses pause after each miss, with one retry per lifeline", () => {
  const s = hero();
  battle(s, { type: "startFight", kind: 1, team: "team", id: "boss" }, 0);
  const answer = (value) =>
    battle(s, { type: "checkFight", target: "boss", index: 0, value }, 1);
  const save = () =>
    campAction(
      s,
      {
        type: "campLife",
        mode: "use",
        region: "fight",
        target: "boss",
        step: 0,
        price: 10,
      },
      "today",
    );
  assert.throws(save);
  for (let i = 0; i < 3; i++) {
    answer("999");
    assert.throws(() => answer("999"), /lifeline/);
    save();
    assert.throws(save);
  }
  assert.equal(s.camp.coins, 5);
  assert.equal(s.camp.lifelines, 0);
  answer(s.fight.cards[0].a);
  assert.equal(s.fight.first[0], s.fight.cards[0].a);
  assert.equal(s.wallet, 123);
});
