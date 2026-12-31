import assert from "node:assert/strict";
import test from "node:test";
import { act, create, DAY, dateKey } from "../ledger.js";
import {
  discover,
  lives,
  campView,
  draw,
  rarity,
  stageOf,
  furniture,
} from "../camp.js";
test("Shop furniture cannot replace pets or debit the wallet", () => {
  const s = town();
  const balance = s.wallet;
  s.camp = { ...campView(s, dateKey(s, now)), coins: 3000, upstairs: {} };
  for (let target = 12; target <= 16; target++)
    assert.throws(() => run(s, "campBuy", { target, price: 0 }));
  assert.equal(furniture.filter(Boolean).length, 32);
  for (let target = 17; target < furniture.length; target++) {
    const price = furniture[target][1];
    const coins = s.camp.coins;
    assert.throws(() => run(s, "campBuy", { target, price: price - 1 }));
    run(s, "campBuy", { target, price });
    assert.equal(s.camp.coins, coins - price);
    assert.throws(() => run(s, "campBuy", { target, price }));
    run(s, "campMove", { target, x: 30, y: 60 });
    run(s, "campMove", { target, x: 40, y: 70, floor: 2 });
    assert.deepEqual(s.camp.upstairs[target], [40, 70]);
    assert.equal(s.camp.layout[target], undefined);
    run(s, "campStore", { target });
  }
  assert.equal(s.wallet, balance);
});
const now = Date.parse("2026-12-10T04:30:00Z");
const town = () =>
  create({ zone: "America/New_York", opening: 2350, first: "2026-12-15" }, now);
function run(s, type, fields = {}, time = now) {
  act(s, { id: "action", type, day: dateKey(s, time), ...fields }, time);
}
test("Refunds honor receipts, remove placed items and reset Monday in town time", () => {
  const s = town();
  const sunday = Date.parse("2026-12-14T04:59:59Z");
  const c = (s.camp = {
    ...campView(s, dateKey(s, sunday)),
    coins: 200,
    upstairs: {},
    pet: 13,
  });
  c.owned.push(13, 6, 0);
  c.layout[6] = [50, 52];
  c.upstairs[0] = [25, 80];
  const refund = (target, coins, time = sunday, confirm = true) =>
    run(s, "campRefund", { target, coins, confirm }, time);
  for (const id of [2, 3, 9, 12, 13, 14, 100])
    assert.throws(() => refund(id, 0));
  assert.throws(() => refund(6, 25, sunday, false));
  assert.throws(() => refund(6, 1000));
  refund(6, 25);
  assert.equal(s.camp.layout[6], undefined);
  assert.equal(s.camp.coins, 225);
  assert.throws(() => refund(6, 25));
  assert.throws(() => refund(0, 85));
  refund(0, 77);
  assert.equal(s.camp.upstairs[0], undefined);
  assert.equal(s.camp.coins, 302);
  run(s, "campBuy", { target: 6, price: 25 }, sunday);
  assert.equal(s.camp.paid[6], 25);
  refund(6, 23);
  assert.equal(s.camp.coins, 300);
  run(s, "campBuy", { target: 6, price: 25 }, sunday);
  assert.throws(() => refund(6, 23, sunday + 1000));
  refund(6, 25, sunday + 1000);
  assert.equal(s.camp.coins, 300);
  assert.equal(s.camp.paid[6], undefined);
  assert.equal(s.wallet, 2350);
});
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
  s.camp = { ...campView(s, day), foundIn: "Guardian Grove" };
  assert.throws(() => run(s, "campBonus"));
  assert.throws(() => run(s, "campBuy", { target: 10, price: 55 }));
  assert.throws(() => run(s, "campMove", { target: 10, x: 40, y: 80 }));
  s.camp.coins = 85;
  assert.throws(() => run(s, "campBuy", { target: 0, price: 15 }));
  run(s, "campBuy", { target: 0, price: 85 });
  assert.equal(s.camp.coins, 0);
  assert.throws(() => run(s, "campBuy", { target: 0, price: 85 }));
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
test("No starter egg, real encounters, free care, release and four distinct pets", async (t) => {
  const { puzzle } = await import("../puzzles.js");
  const s = town();
  const random = t.mock.method(Math, "random", () => 0.99);
  run(s, "campFind");
  assert.equal(s.camp.warmth, 0);
  assert.throws(() => run(s, "campFeed", { snack: "Apple" }));
  assert.throws(() => run(s, "campPlay"));
  function finish(time) {
    run(s, "wildStart", { daily: true }, time);
    const r = s.wild.round;
    run(
      s,
      "wildAnswer",
      { target: r.id, step: 0, values: puzzle(r).answer },
      time,
    );
  }
  finish(now);
  finish(now);
  assert.equal(s.camp.foundIn, undefined);
  finish(now);
  assert.equal(s.camp.foundIn, "Thinking Wilds");
  assert.ok(s.wild.result.foundEgg);
  const seen = new Set();
  for (let i = 1; i <= 5; i++) {
    let time = now + i * 5 * DAY;
    if (i > 1) {
      random.mock.mockImplementation(() => 0);
      finish(time);
      assert.ok(s.wild.result.foundEgg);
    }
    run(s, "campCreate", {}, time);
    run(s, "campFind", {}, time);
    run(s, "campMove", { target: 9, x: i + 40, y: 75 }, time);
    assert.equal(stageOf(s.camp), 0);
    run(s, "campHatch", {}, time);
    const { coins, pet, lastPet } = s.camp;
    assert.notEqual(pet, lastPet);
    if (i === 1) assert.equal(pet, 16);
    if (i <= 4) assert.ok(!seen.has(pet));
    seen.add(pet);
    run(s, "campName", { name: "Moss" }, time);
    assert.throws(() => run(s, "campFeed", { snack: "bad" }, time));
    run(s, "campFeed", { snack: "Apple" }, time);
    run(s, "campPlay", {}, time);
    run(s, "campFeed", { snack: "Carrot" }, time);
    run(s, "campPlay", {}, time);
    assert.equal(s.camp.growth, 2);
    assert.equal(stageOf(s.camp), 1);
    assert.throws(() =>
      run(s, "campRelease", { target: pet, confirm: true }, time),
    );
    time += DAY * 2;
    run(s, "campPlay", {}, time);
    assert.equal(stageOf(s.camp), 2);
    run(s, "campFeed", { snack: "Apple" }, time);
    time += DAY;
    run(s, "campPlay", {}, time);
    assert.equal(stageOf(s.camp), 2);
    assert.throws(() =>
      run(s, "campRelease", { target: pet, confirm: true }, time),
    );
    run(s, "campFeed", { snack: "Apple" }, time);
    assert.equal(stageOf(s.camp), 3);
    assert.throws(() => run(s, "campRelease", { target: pet }, time));
    assert.throws(() =>
      run(
        s,
        "campRelease",
        { target: 13 + ((pet - 12) % 4), confirm: true },
        time,
      ),
    );
    run(s, "campRelease", { target: pet, confirm: true }, time);
    assert.equal(s.camp.journal[pet].name, "Moss");
    assert.equal(s.camp.warmth, 0);
    assert.equal(s.camp.pet, undefined);
    assert.equal(s.camp.layout[pet], undefined);
    assert.deepEqual(s.camp.owned, [2, 3, 9]);
    assert.equal(s.camp.coins, coins);
    assert.equal(s.wallet, 2350);
  }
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

test("A second floor costs 200 once, protects the wallet and moves unique items", () => {
  const s = town();
  const buy = () => run(s, "campFloor", { confirm: true });
  const move = () => run(s, "campMove", { target: 9, floor: 2, x: 44, y: 70 });
  assert.throws(move);
  s.camp.coins = 199;
  assert.throws(buy);
  s.camp.coins = 200;
  assert.throws(() => run(s, "campFloor"));
  buy();
  assert.equal(s.camp.coins, 0);
  assert.deepEqual(s.camp.upstairs, {});
  assert.ok(s.camp.layout[9]);
  s.camp.coins = 300;
  assert.throws(buy);
  move();
  assert.equal(s.camp.layout[9], undefined);
  assert.deepEqual(s.camp.upstairs[9], [44, 70]);
  assert.ok(s.camp.layout[2]);
  run(s, "campStore", { target: 9 });
  assert.deepEqual(s.camp.upstairs, {});
  assert.equal(s.wallet, 2350);
});
test("Three distinct adventures earn one daily lifeline and extra lives cost coins only", () => {
  const s = town();
  assert.equal(lives(s.camp), 2);
  for (const key of ["room", "room", "find", "puzzle", "more"])
    discover(s, "today", key);
  assert.equal(lives(s.camp), 3);
  s.camp.coins = 10;
  const buy = () => run(s, "campLife", { mode: "buy", price: 10 });
  buy();
  assert.equal(lives(s.camp), 4);
  assert.equal(s.camp.coins, 0);
  assert.throws(buy);
  assert.equal(s.wallet, 2350);
});
