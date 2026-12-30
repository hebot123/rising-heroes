import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { act, create, stars, DAY } from "../ledger.js";
import { progress } from "../heroes.js";
import { comebacks, dayOf, proofDeck, skill, subjects } from "../mastery.js";

const start = Date.UTC(2027, 0, 4, 18);
const at = (days) => start + days * DAY;
const hero = () =>
  create(
    { zone: "America/Los_Angeles", first: "2027-02-05", opening: 700 },
    start,
  );
const run = (s, t, a) => act(s, { id: randomUUID(), ...a }, t);
const begin = (s, t, kind, stage, data) =>
  run(s, t, { type: "startFight", kind, stage, ...data });
function answer(s, t, misses = 0) {
  const { id, cards } = s.fight;
  cards.forEach((c, index) => {
    const send = (value) =>
      run(s, t, { type: "checkFight", target: id, index, value });
    if (index < misses)
      send(
        c.options ? c.options.find((v) => v !== c.a) : c.a === "9" ? "8" : "9",
      );
    send(c.a);
  });
  run(s, t, { type: "finishFight", target: id });
  return s.result;
}
function play(s, t, kind, stage, misses = 0, data) {
  begin(s, t, kind, stage, data);
  return answer(s, t, misses);
}
const see = (s, t, kind = 1, stage = 1) => skill(s, kind, stage, dayOf(s, t));

test("A skill is learned, practiced after 3 days and mastered after 3 weeks", () => {
  const s = hero();
  assert.equal(play(s, at(0), 1, 1).earned, 1);
  assert.equal(see(s, at(0)).step, 1);
  // Early replays are welcome but do not count as checks.
  assert.equal(play(s, at(2), 1, 1).earned, 0);
  assert.equal(see(s, at(2)).due, false);
  assert.equal(play(s, at(3), 1, 1, 1).earned, 2);
  assert.equal(see(s, at(3)).step, 2);
  assert.equal(play(s, at(23), 1, 1).earned, 0);
  const r = play(s, at(24), 1, 1);
  assert.equal(r.earned, 3);
  assert.equal(r.pick, true);
  assert.equal(stars(s), 6);
  assert.equal(s.wallet, 700);
  // Mastered means done: never due, no more proof rounds, no more stars.
  const later = see(s, at(400));
  assert.equal(later.step, 3);
  assert.equal(later.due, false);
  assert.equal(later.canProve, false);
  assert.deepEqual(comebacks(s, dayOf(s, at(400))), []);
  assert.equal(play(s, at(400), 1, 1).earned, 0);
  assert.equal(play(s, at(401), 1, 1, 4).earned, 0);
  assert.equal(see(s, at(401)).step, 3);
});
test("A missed check keeps the step, reopens tomorrow and can't be rerolled", () => {
  const s = hero();
  play(s, at(0), 1, 1);
  assert.equal(play(s, at(4), 1, 1, 2).won, false);
  assert.equal(see(s, at(4)).step, 1);
  assert.equal(see(s, at(4)).due, false);
  assert.equal(play(s, at(4), 1, 1).earned, 0);
  assert.equal(see(s, at(5)).due, true);
  begin(s, at(5), 1, 1);
  run(s, at(5), {
    type: "checkFight",
    target: s.fight.id,
    index: 0,
    value:
      s.fight.cards[0].options?.find((v) => v !== s.fight.cards[0].a) ?? "999",
  });
  begin(s, at(5), 1, 1);
  assert.equal(s.fight.check, undefined);
  assert.equal(answer(s, at(5)).earned, 0);
  assert.equal(play(s, at(6), 1, 1).earned, 2);
});
test("Prove it masters an open skill in one go, with one miss allowed", () => {
  const s = hero();
  assert.throws(() => begin(s, at(0), 1, 2, { proof: true }));
  assert.throws(() => begin(s, at(0), 3, 1, { proof: true }));
  const r = play(s, at(0), 1, 1, 1, { proof: true });
  assert.equal(r.count, 10);
  assert.equal(r.earned, 6);
  assert.equal(progress(s, 1), 1);
  assert.equal(see(s, at(0)).how, "proof");
  assert.throws(() => begin(s, at(9), 1, 1, { proof: true }));
  // Two misses close it for a week. The normal steps still work.
  assert.equal(play(s, at(0), 1, 2, 2, { proof: true }).won, false);
  assert.equal(progress(s, 1), 1);
  assert.throws(() => begin(s, at(6), 1, 2, { proof: true }), /right now/);
  assert.equal(play(s, at(6), 1, 2).earned, 1);
  assert.equal(play(s, at(7), 1, 2, 0, { proof: true }).earned, 5);
  assert.equal(stars(s), 12);
});
test("Restarting Prove it after a miss uses that week's try", () => {
  const s = hero();
  begin(s, at(0), 1, 1, { proof: true });
  begin(s, at(0), 1, 1, { proof: true });
  run(s, at(0), {
    type: "checkFight",
    target: s.fight.id,
    index: 0,
    value:
      s.fight.cards[0].options?.find((v) => v !== s.fight.cards[0].a) ?? "999",
  });
  assert.throws(() => begin(s, at(0), 1, 1, { proof: true }), /next week/);
  assert.equal(play(s, at(0), 1, 1).earned, 1);
});
test("Earlier progress counts as learned and higher modes share mastery", () => {
  const s = hero();
  s.badges.push("Dragon Slayer · Apprentice");
  s.grove3 = { "0-0": 2 };
  const before = stars(s);
  assert.equal(see(s, at(0), 1, 4).step, 1);
  assert.equal(comebacks(s, dayOf(s, at(0))).length, 3);
  assert.equal(stars(s), before);
  for (const stage of [1, 2]) play(s, at(0), 0, stage, 0, { proof: true });
  for (const stage of [1, 2, 3, 4])
    play(s, at(0), 1, stage, 0, { proof: true });
  s.tier = 2;
  assert.equal(progress(s, 1), 4);
  // Wolfwood uses larger numbers in Champion after its first stop.
  assert.equal(progress(s, 0), 1);
  assert.equal(see(s, at(0), 0, 2).step, 0);
});
test("Prove it always has ten different questions", () => {
  for (const kind of subjects)
    for (let stage = 1; stage <= 4; stage++)
      for (let i = 0; i < 60; i++)
        assert.equal(proofDeck(kind, stage, i % 3).length, 10);
});
test("A mastered skill lets her choose one missing card, once", () => {
  const s = hero();
  play(s, at(0), 1, 1, 0, { proof: true });
  const pick = (target, region = 1) =>
    run(s, at(0), { type: "campPick", region, target });
  assert.throws(() => pick(3));
  assert.throws(() => pick(3, 0));
  pick(31);
  assert.equal(s.camp.cards[31], 1);
  assert.throws(() => pick(30));
});
