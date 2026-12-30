import { solveModel } from "./models.mjs";
import { create } from "../ledger.js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const now = Date.now();
const first = new Date(now + 5 * 86400000).toISOString().slice(0, 10);
function family(opening) {
  const pass = randomUUID(),
    town = create({ zone: "UTC", first, opening }, now);
  let current = {};
  async function send(type, more = {}, expect = 200) {
    const r = await fetch("https://sophieville-sync.vercel.app/api/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://hebot123.github.io",
      },
      body: JSON.stringify({
        type,
        id: randomUUID(),
        rev: current.s?.rev,
        familyId: current.familyId,
        session: current.session,
        admin: current.admin,
        ...(["enableSync", "registerSync"].includes(type)
          ? { pass, town }
          : type === "unlock"
            ? { pass }
            : {}),
        ...more,
      }),
    });
    const p = await r.json();
    assert.equal(r.status, expect, type + " " + (p.error || ""));
    if (expect === 200) current = p;
    return p;
  }
  return send;
}
const a = family(1234),
  b = family(3000);
await a("enableSync", { code: process.env.RH_TEST_CODE });
await a("unlock");
const code = (await a("invite")).guild.code;
const signup = await b("registerSync");
const other = signup.familyId;
assert.notEqual(other, "home");
assert.deepEqual(signup.guild.friends, []);
assert.deepEqual((await a("state")).guild.pending, []);
await b("unlock");
await b("redeem", { code });
const req = (await a("state")).guild.pending[0];
await a("allowFriend", { target: req.key });
await a("profile", { name: "Scout", bio: "Test bio", avatar: 1 });
assert.equal((await b("state")).guild.friends[0].bio, "");
await a("publish", { share: true });
const friend = (await b("state")).guild.friends[0];
assert.equal(friend.bio, "Test bio");
assert.ok(!("wallet" in friend));
await b("state", { familyId: "home" }, 401);
const solve = (c) =>
  c.model
    ? solveModel(c.model)
    : c.q.includes("bikes")
      ? Number(c.q.split(" ")[2]) * 2
      : c.q
          .split(" × ")
          .map(Number)
          .reduce((x, y) => x * y);
await a("startFight", { kind: 1 }, 400);
const part = (await a("startFight", { kind: 1, stage: 1 })).s.fight;
assert.equal(part.cards.length, 5);
assert.ok(!part.cards[0].a);
const attempt = (index, value) =>
  a("checkFight", { index, value: String(value), target: part.id });
const miss = (await attempt(0, 999)).s.fight;
assert.equal(miss.feedback.correct, false);
assert.equal(miss.feedback.why, "");
await a("finishFight", { target: part.id }, 400);
for (const [i, card] of part.cards.entries()) {
  const { s } = await attempt(i, solve(card));
  assert.equal(s.fight.feedback.correct, true);
  assert.ok(s.fight.feedback.why);
  assert.ok(s.fight.cards.every((c) => !c.a && !c.why));
  assert.ok(!s.grove3);
}
const pass = (await a("finishFight", { target: part.id })).s;
assert.equal(pass.result.score, 4);
assert.equal(pass.grove3["0-1"], 1);
assert.equal(pass.wallet, 1234);
assert.equal((await b("state")).s.grove3, undefined);
const team = (await a("formTeam", { friends: [other], boss: 1 })).guild.teams[0]
  .id;
await b("state");
await b("acceptTeam", { target: team });
for (const f of [a, b]) {
  await f("state");
  const fight = (await f("startFight", { kind: 1, team })).s.fight;
  assert.equal(fight.cards.length, 10);
  assert.ok(!fight.cards[0].a);
  const answers = fight.cards.map(solve);
  await f("finishFight", { target: fight.id, answers });
}
for (const [f, w] of [
  [a, 1234],
  [b, 3000],
]) {
  const r = await f("state");
  assert.equal(r.s.wallet, w);
  assert.ok(r.s.badges.includes("Guild victory · Multiplicus"));
  assert.equal(r.guild.teams.length, 0);
}
console.log(
  "Independent family accounts, approval, isolated balances, server-scored team boss and badges passed.",
);
const { puzzle } = await import("../puzzles.js");
await a("state");
const mission = (await a("formTeam", { friends: [other], boss: 8 })).guild
  .teams[0].id;
await b("state");
await b("acceptTeam", { target: mission });
for (const f of [a, b]) {
  await f("state");
  let round = (await f("wildStart", { game: 0, team: mission })).s.wild.round;
  while (round) {
    round = (
      await f("wildAnswer", {
        target: round.id,
        step: round.step,
        values: puzzle(round).answer,
      })
    ).s.wild.round;
  }
}
for (const [f, wallet] of [
  [a, 1234],
  [b, 3000],
]) {
  const p = await f("state");
  assert.equal(p.s.wallet, wallet);
  assert.ok(p.s.badges.includes("Guild victory · Bridge Builder"));
  assert.ok(!JSON.stringify(p.guild).includes("stats"));
}
console.log("Wilds team game and wallet isolation passed.");
for (const daily of [true, false]) {
  const start = await a("groveStart", daily ? { daily } : { game: 4 });
  let round = start.s.groveArcade.round;
  while (round) {
    const data = await a("groveAnswer", {
      target: round.id,
      step: round.step,
      values: puzzle(round).answer,
    });
    round = data.s.groveArcade.round;
    if (!round) assert.equal(data.s.groveArcade.result.earned, daily ? 2 : 3);
  }
}
const finalTown = (await a("state")).s;
assert.equal(finalTown.wallet, 1234);
assert.ok(finalTown.badges.includes("Moon Bakery Ace"));
assert.ok(!(await b("state")).s.groveArcade);
console.log("Synced Guardian Grove daily puzzle and Game Room passed.");
const withCard = (await a("campChest")).s;
assert.equal(withCard.wallet, 1234);
assert.ok(withCard.camp.today.done.includes("puzzle"));
assert.equal(Object.keys(withCard.camp.cards).length, 1);
await a("campChest", {}, 400);
await a("campMove", { target: 9, x: 35, y: 75 });
assert.deepEqual((await a("state")).s.camp.layout[9], [35, 75]);
assert.ok(!JSON.stringify((await b("state")).guild).includes("warmth"));
console.log("Synced Base Camp and private cards passed.");

for (const region of [1, 2]) {
  const card = (await a("campRegion", { region })).s;
  const found = card.camp.today["region" + region];
  assert.equal(Math.floor(found.id / 16), region);
  assert.equal(card.wallet, 1234);
  await a("campRegion", { region }, 400);
}
const otherHero = await b("state");
assert.equal(otherHero.s.camp.rewards[2].pending, 1);
assert.deepEqual(otherHero.s.camp.cards, {});
assert.ok(!JSON.stringify(otherHero.guild).includes('"cards"'));
console.log("Private exploration sets and daily limits passed.");

const nest = (await a("state")).s.camp;
assert.ok(nest.foundIn);
await a("campFind", { day: nest.today.day });
await a("campCreate", { day: nest.today.day });
const hatched = (await a("campHatch")).s.camp;
assert.ok(hatched.pet);
await a("campFeed", { snack: "Blueberries" });
await a("campPlay");
const cared = (await a("state")).s.camp;
assert.equal(cared.today.snack, "Blueberries");
assert.equal(cared.today.played, true);
await a("campRelease", { target: cared.pet }, 400);
await a("campRelease", { target: cared.pet, confirm: true }, 400);
const young = (await a("state")).s;
assert.equal(young.camp.growth, 2);
assert.equal(young.wallet, 1234);
assert.equal(young.camp.pet, cared.pet);
assert.ok(!JSON.stringify((await b("state")).guild).includes("growth"));
console.log(
  "Synced discovery, hatch, care and adult-only release guard passed.",
);
