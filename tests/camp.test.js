import assert from "node:assert/strict";
import test from "node:test";
import { act, create, DAY, dateKey } from "../ledger.js";
import { campView, draw, rarity } from "../camp.js";
const now = Date.parse("2026-12-10T04:30:00Z");
const town = () =>
  create({ zone: "America/New_York", opening: 2350, first: "2026-12-15" }, now);
function run(s, type, fields = {}, time = now) {
  act(s, { id: "action", type, day: dateKey(s, time), ...fields }, time);
}
test("Every card is reachable and rarity boundaries match published odds", () => {
  const hist = {};
  for (let n = 0; n < 100; n++) {
    const name = rarity(draw(n / 100, 0)).name;
    hist[name] = (hist[name] || 0) + 1;
  }
  assert.deepEqual(hist, {
    Common: 55,
    Uncommon: 30,
    Rare: 12,
    "Ultra Rare": 3,
  });
  const ids = new Set();
  for (let i = 0; i < 100; i++)
    for (let j = 0; j < 6; j++) ids.add(draw(i / 100, j / 6));
  assert.equal(ids.size, 16);
});
test("Camp starts on existing ledgers, keeps egg warmth, protects room ownership and USD", () => {
  const s = town(),
    events = structuredClone(s.events);
  const day = dateKey(s, now);
  assert.equal(campView(s, day).coins, 15);
  assert.equal(s.camp, undefined);
  assert.throws(() => run(s, "campBonus"));
  assert.throws(() => run(s, "campBuy", { target: 10 }));
  assert.throws(() => run(s, "campMove", { target: 10, x: 40, y: 80 }));
  run(s, "campBuy", { target: 0 });
  assert.equal(s.camp.coins, 0);
  assert.throws(() => run(s, "campBuy", { target: 0 }));
  assert.throws(() => run(s, "campMove", { target: 0, x: -1, y: 101 }));
  run(s, "campMove", { target: 0, x: 42, y: 65 });
  run(s, "campStore", { target: 0 });
  run(s, "campMove", { target: 0, x: 42, y: 67 });
  run(s, "done", { target: "starter0" });
  assert.equal(s.camp.coins, 12);
  assert.throws(() => run(s, "campHatch"));
  const next = now + DAY;
  assert.throws(() => run(s, "campFind", { day }, next));
  run(s, "campFind", {}, next);
  run(s, "campFind", {}, next);
  assert.equal(s.camp.coins, 17);
  assert.equal(s.camp.today.done.length, 1);
  run(s, "campHatch", {}, next);
  assert.throws(() => run(s, "campHatch", {}, next));
  assert.ok(s.camp.owned.includes(s.camp.pet));
  run(s, "campName", { name: " Cloud " }, next);
  assert.equal(s.camp.name, "Cloud");
  assert.deepEqual(s.events, events);
  assert.equal(s.wallet, 2350);
});
test("Once per local day, bonus after three, duplicates give coins only", (t) => {
  const s = town();
  t.mock.method(Math, "random", () => 0);
  run(s, "campChest");
  assert.throws(() => run(s, "campChest"));
  run(s, "campFind");
  run(s, "campCreate");
  run(s, "campMove", { target: 9, x: 30, y: 75 });
  run(s, "campBonus");
  assert.throws(() => run(s, "campBonus"));
  assert.equal(s.camp.coins, 35);
  run(s, "campChest", {}, now + 3600000);
  assert.equal(s.camp.cards[0], 3);
  assert.equal(s.camp.coins, 40);
  assert.equal(s.wallet, 2350);
  assert.throws(() => run(s, "campBonus", {}, now + 3600000));
});

test("Each regional sheet has the same chances and distinct IDs", () => {
  for (let region = 1; region <= 2; region++) {
    for (let roll = 0; roll < 100; roll++) {
      for (let pick = 0; pick < 6; pick++) {
        const original = draw(roll / 100, pick / 6);
        const regionCard = draw(roll / 100, pick / 6, region);
        assert.equal(regionCard, original + 16 * region);
        assert.equal(rarity(regionCard), rarity(original));
      }
    }
  }
});
test("One card per region per day, only after finishing, with unopened cards saved", async () => {
  const { puzzle } = await import("../puzzles.js");
  const s = town();
  run(s, "campChest");
  const original = structuredClone(s.camp.cards);
  const play = (region, time = now) => {
    const game = region === 1 ? "grove" : "wild";
    run(s, game + "Start", { game: 0 }, time);
    const w = s[region === 1 ? "groveArcade" : "wild"];
    const before = s.camp.rewards?.[region]?.pending;
    while (w.round) {
      assert.equal(s.camp.rewards?.[region]?.pending, before);
      const r = w.round;
      run(
        s,
        game + "Answer",
        { target: r.id, step: r.step, values: puzzle(r).answer },
        time,
      );
    }
  };
  assert.throws(() => run(s, "campRegion", { region: 1 }));
  play(1);
  play(1);
  assert.equal(s.camp.rewards[1].pending, 1);
  assert.throws(() => run(s, "campRegion", { region: 2 }));
  play(2);
  play(1, now + DAY);
  assert.equal(s.camp.rewards[1].pending, 2);
  for (const region of [0, -1, "1", 3, 1.1])
    assert.throws(() => run(s, "campRegion", { region }, now + DAY));
  for (const region of [1, 2, 1]) {
    run(s, "campRegion", { region }, now + DAY);
    const id = s.camp.today["region" + region].id;
    assert.equal(Math.floor(id / 16), region);
  }
  for (const region of [1, 2])
    assert.throws(() => run(s, "campRegion", { region }, now + DAY));
  for (const [id, qty] of Object.entries(original))
    assert.equal(s.camp.cards[id], qty);
  assert.equal(s.wallet, 2350);
});
