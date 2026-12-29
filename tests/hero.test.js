import test from "node:test";
import assert from "node:assert/strict";
import { battle, canFight } from "../heroes.js";
import { guild } from "../guild.js";
import { DAY, stars } from "../ledger.js";

const hero = () => ({
  badges: [],
  jobs: [],
  wallet: 123,
  events: [],
  notices: [],
  rev: 1,
});
function play(s, kind, table = 0, miss = 0) {
  battle(s, { type: "startFight", id: "run", kind, table }, 0);
  const answers = s.fight.cards.map((c, i) => (i < miss ? "wrong" : c.a));
  assert.equal(answers.length, table ? 12 : 20);
  battle(s, { type: "finishFight", target: "run", answers }, 1);
}
test("Every tier has eight battles, a gated finale and one-time solo rewards", () => {
  for (const tier of [0, 1, 2]) {
    const s = { ...hero(), tier };
    assert.equal(canFight(s, 7, tier), false);
    for (let i = 0; i < 8; i++) {
      play(s, i, 0, 3);
      assert.equal(s.result.won, false);
      play(s, i, 0, 2);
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
  assert.throws(() => g.register(code, b, Date.now() + 3 * DAY));
  const id = g.register(code, b, Date.now());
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
