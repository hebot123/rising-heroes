import test from "node:test";
import assert from "node:assert/strict";
import { begin, wave, fire, tick, problem } from "../snowball.js";
test("Snowballs always have positive whole answers and distinct targets", () => {
  for (let level = 0; level < 3; level++) {
    for (let op = 0; op < 4; op++) {
      for (let i = 0; i < 100; i++) {
        const { q, answer } = problem(
          op,
          level,
          [1, 2, 3],
          i ? Math.random : () => 0,
        );
        const [x, , y] = q.split(" ").map(Number);
        assert.equal(answer, [x + y, x - y, x * y, x / y][op]);
        assert.ok(Number.isInteger(answer) && answer > 3 && answer <= 144);
      }
    }
    let s = begin(level, [0, 1, 2, 3]);
    for (let i = 0; i < 3; i++) {
      if (i) s = wave(s);
      assert.equal(s.seconds, [26, 19, 14][level] - 2 * i);
      for (let j = 0; j < 3; j++) s = tick(s, 2);
      assert.equal(new Set(s.balls.map((c) => c.answer)).size, s.lanes);
      for (let j = 0; j < 5; j++) {
        s = tick(s, 0.5);
        s = fire({ ...s, value: String(s.balls[0].answer) });
      }
      assert.equal(s.phase, i === 2 ? "done" : "clear");
    }
    assert.equal(s.hits, 15);
    assert.equal(s.lives, 3);
  }
});
test("Wrong answers allow retries, pausing freezes time, three crossings end a game", () => {
  let s = begin(0, [0]);
  s = fire({ ...s, value: "0" });
  assert.equal(s.lives, 3);
  const paused = { ...s, phase: "pause" };
  assert.equal(tick(paused, 100), paused);
  s = tick(s, 25.99);
  assert.equal(s.lives, 3);
  s = tick(s, 0.02);
  assert.equal(s.lives, 2);
  s = tick(tick(s, 27), 27);
  assert.equal(s.phase, "done");
  assert.equal(s.missed.length, 3);
});
