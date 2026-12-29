import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  act,
  tick,
  DAY,
  WEEK,
  comparison,
  tax,
  finished,
} from "../ledger.js";
const at = Date.parse("2026-02-01T12:00:00Z");
function town(opening = 3000, first = "2027-01-01") {
  return create({ zone: "UTC", first, opening }, at);
}
const buy = { id: "toy", name: "NeeDoh", type: "buy", cents: 1000, days: 7 };
test("missed allowances catch up once", () => {
  const s = town(0, "2026-02-01");
  for (let i = 0; i < 2; i++) tick(s, at + 3 * WEEK);
  assert.equal(s.wallet, 2000);
  assert.equal(s.events.length, 4);
});
test("job and parent boundaries", () => {
  const s = town(0);
  act(
    s,
    {
      id: "job",
      name: "Plant",
      details: "Water it",
      type: "addJob",
      cents: 100,
    },
    at,
    true,
  );
  act(s, { id: "submit", type: "submit", target: "job" }, at);
  const a = { type: "approve", id: "approve", target: "job" };
  assert.throws(() => act(s, a, at));
  act(s, a, at, true);
  assert.throws(() => act(s, a, at, true));
  assert.equal(s.wallet, 100);
});
test("day six, day seven, no automatic renewal, collection and reinvestment", () => {
  const s = town(1000);
  act(s, { id: "d", type: "deposit", cents: 1000 }, at);
  const collect = { id: "c", type: "collect", target: "d" };
  assert.throws(() => act(s, collect, at + 6 * DAY));
  assert.equal(s.wallet, 0);
  tick(s, at + WEEK);
  assert.ok(s.deposits[0].ready);
  tick(s, at + 3 * WEEK);
  assert.equal(s.events.length, 3);
  const copy = structuredClone(s);
  act(copy, collect, at + 3 * WEEK);
  assert.equal(copy.wallet, 1100);
  assert.throws(() => act(copy, collect, at + 3 * WEEK));
  act(s, { ...collect, type: "renew" }, at + 3 * WEEK);
  tick(s, at + 4 * WEEK);
  act(s, { ...collect, id: "c2", target: "c" }, at + 4 * WEEK);
  assert.equal(s.wallet, 1210);
});
test("tax, handoff, check-in, snooze and rating leave balance intact", () => {
  const s = town();
  act(s, buy, at);
  assert.equal(s.wallet, 1900);
  act(s, { id: "cash", type: "handoff", target: "toy" }, at, true);
  const b = s.buys[0];
  tick(s, at + 6 * DAY);
  assert.ok(!b.alert);
  assert.match(comparison(b, at + 6 * DAY), /locked/);
  tick(s, at + WEEK);
  assert.ok(b.alert);
  assert.match(comparison(b, at + WEEK), /12\.10/);
  act(
    s,
    { id: "later", type: "answer", target: "toy", later: true },
    at + WEEK,
  );
  tick(s, at + 8 * DAY);
  assert.ok(b.alert);
  act(
    s,
    { id: "answer", type: "answer", target: "toy", rating: "Sometimes" },
    at + 8 * DAY,
  );
  tick(s, at + 2 * WEEK);
  assert.equal(b.rating, "Sometimes");
  assert.ok(!b.alert);
  assert.equal(b.actual, undefined);
  assert.equal(s.wallet, 1900);
});
test("half-up, exact balance and insufficient funds", () => {
  assert.equal(tax(5), 1);
  assert.equal(tax(4), 0);
  const s = town(1100);
  act(s, buy, at);
  assert.equal(s.wallet, 0);
  assert.throws(() => act(town(1099), buy, at));
  assert.throws(() => act(town(), { ...buy, cents: 0.5 }, at));
});
test("daily tasks reset", () => {
  const s = town();
  act(s, { id: "task", type: "done", target: "starter0" }, at);
  assert.ok(finished(s, s.tasks[0], at));
  assert.ok(!finished(s, s.tasks[0], at + DAY));
});
test("wishes do not spend money and get one two-day reminder, even after edits", () => {
  const s = town(100);
  const wish = { type: "wish", id: "wish1", name: "Toy", cents: 5000, days: 0 };
  act(s, wish, at);
  act(s, { ...wish, id: "edit", target: "wish1", cents: 4500 }, at + DAY);
  tick(s, at + 2 * DAY - 1);
  assert.equal(s.notices.length, 0);
  tick(s, at + 2 * DAY);
  tick(s, at + 3 * DAY);
  assert.equal(s.notices.length, 1);
  assert.equal(s.notices[0].page, "Wish list");
  act(s, { type: "keepWish", target: "wish1", id: "keep" }, at + 3 * DAY);
  tick(s, at + 5 * DAY);
  assert.equal(s.notices.length, 1);
  assert.ok(s.notices[0].read);
  assert.ok(s.wishes[0].kept);
  act(s, { type: "forget", target: "wish1", id: "remove" }, at + 6 * DAY);
  assert.equal(s.wallet, 100);
  assert.equal(s.wishes.length, 0);
});
test("missions pay stars once and older records count as bronze", async () => {
  const { stars } = await import("../ledger.js");
  const s = town(0);
  act(
    s,
    {
      id: "m",
      type: "addJob",
      name: "Adventure",
      details: "Find a clue",
      cents: 100,
    },
    at,
    true,
  );
  assert.throws(() =>
    act(s, { id: "r", target: "m", type: "rankMission", rank: "Gold" }, at),
  );
  act(s, { id: "r", target: "m", type: "rankMission", rank: "Gold" }, at, true);
  act(s, { id: "go", type: "submit", target: "m" }, at);
  assert.equal(stars(s), 0);
  act(s, { id: "yes", type: "approve", target: "m" }, at, true);
  assert.equal(stars(s), 8);
  delete s.jobs[0].rank;
  assert.equal(stars(s), 3);
  act(s, { type: "done", id: "done", target: "starter0" }, at);
  assert.equal(stars(s), 4);
  assert.equal(s.wallet, 100);
});
