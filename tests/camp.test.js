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
