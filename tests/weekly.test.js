import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { schedule, weeklyView, updateWeekly } from "../weekly.js";
const zone = "America/New_York";
const saturday = Date.parse("2026-03-08T04:59:59.999Z"),
  sunday = saturday + 1;
const photo =
  "data:image/jpeg;base64," +
  (
    await sharp({
      create: { width: 1200, height: 900, channels: 3, background: "#4a8631" },
    })
      .withMetadata()
      .jpeg()
      .toBuffer()
  ).toString("base64");
function gallery() {
  const store = { zone, rounds: [] };
  const view = (id, time = saturday) => weeklyView(store, id, false, time);
  const act = (operation, family, extra = {}, parent = true, time = saturday) =>
    updateWeekly(
      store,
      {
        operation,
        start: schedule(time, zone).start,
        week: view(family, time).active?.id,
        ...extra,
      },
      family,
      false,
      parent,
      time,
    );
  return { view, act, store };
}
const post = { prompt: "Build a tower." },
  entry = { approved: true, photo };
test("Saturday cutoff uses the circle's local calendar, including daylight saving", () => {
  assert.equal(schedule(saturday, zone).end, sunday);
  assert.equal(schedule(sunday, zone).end, Date.parse("2026-03-15T04:00:00Z"));
  assert.equal(
    schedule(Date.parse("2026-11-01T04:00:00Z"), zone).end,
    Date.parse("2026-11-08T05:00:00Z"),
  );
});
test("One parent post, one approved entry per family and no public family identifiers or photo metadata", async () => {
  const { act, view } = gallery();
  await assert.rejects(act("post", "author", post, false), /parent/);
  await act("post", "author", post);
  await assert.rejects(act("post", "second", post), /already/);
  await assert.rejects(act("submit", "first", entry, false), /parent/);
  await assert.rejects(act("submit", "first", { photo }), /Review/);
  await assert.rejects(
    act("submit", "first", { ...entry, photo: "data:image/jpeg;base64,AAAA" }),
    /read/,
  );
  await act("submit", "first", entry);
  await assert.rejects(act("submit", "first", entry), /already/);
  const visible = view("second").active;
  assert.equal(visible.entries.length, 1);
  assert.ok(!JSON.stringify(visible).includes('"first"'));
  assert.equal(visible.entries[0].mine, false);
  const meta = await sharp(
    Buffer.from(visible.entries[0].photo.split(",")[1], "base64"),
  ).metadata();
  assert.equal(meta.exif, undefined);
  assert.ok(meta.width <= 960);
  await assert.rejects(act("edit", "author", post), /changed/);
  await assert.rejects(
    act("remove", "second", { entry: visible.entries[0].id }),
    /cannot/,
  );
  await act("remove", "author", { entry: visible.entries[0].id });
  assert.equal(view("first").active.entries.length, 0);
});
test("Votes are private, changeable once per family and locked Sunday, including ties", async () => {
  const { act, view, store } = gallery();
  await act("post", "A", post);
  await act("submit", "A", entry);
  await act("submit", "B", entry);
  const [a, b] = view("A").active.entries;
  const vote = (voter, target, previous = null) =>
    act("vote", voter, { entry: target, previous }, false);
  await assert.rejects(vote("A", a.id), /another/);
  await vote("C", a.id);
  await assert.rejects(vote("C", b.id), /changed/);
  await vote("C", b.id, a.id);
  await vote("B", a.id);
  assert.equal(view("C").active.vote, b.id);
  assert.equal(view("A").active.vote, null);
  assert.equal(view("A").active.entries[0].count, undefined);
  const first = view("A").active.id;
  await assert.rejects(
    updateWeekly(
      store,
      {
        operation: "vote",
        start: view("A").start,
        week: first,
        entry: b.id,
        previous: null,
      },
      "A",
      false,
      false,
      sunday,
    ),
    /new challenge week/,
  );
  const results = view("A", sunday).previous;
  assert.deepEqual(
    results.entries.map((e) => [e.count, e.winner]),
    [
      [1, true],
      [1, true],
    ],
  );
  await act("post", "B", post, true, sunday);
  assert.ok(view("B", sunday).active);
  assert.equal(view("A", sunday).previous.id, first);
  await act("remove", "A", { week: first, entry: a.id }, true, sunday);
  assert.equal(view("A", sunday).previous.entries[0].photo, null);
  assert.equal(view("A", sunday).previous.entries[0].count, 1);
  await act("post", "A", post, true, schedule(sunday, zone).end);
  assert.equal(store.rounds.length, 2);
  assert.ok(!store.rounds.some((r) => r.id === first));
});
