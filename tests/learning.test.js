import assert from "node:assert/strict";
import test from "node:test";
import { gradeDeck } from "../grade3.js";
import { puzzle, solves } from "../puzzles.js";
import { newTexts, editing } from "../learning.js";
import { solveModel } from "./models.mjs";

test("Every stop can be answered and includes two new practice problems", () => {
  const seen = new Set();
  for (let kind = 0; kind < 7; kind++)
    for (let stage = 1; stage <= 4; stage++)
      for (let j = 0; j < 100; j++) {
        const cards = gradeDeck(kind, j % 3, 0, 5, stage);
        assert.equal(cards.length, 5);
        assert.equal(
          cards.filter(
            (c) =>
              "model" in c ||
              newTexts.some((t) => c.q.startsWith(t[0])) ||
              editing[stage - 1].some(([q]) => q === c.q),
          ).length,
          2,
        );
        for (const c of cards) {
          const m = c.model;
          assert.ok(c.q && c.why);
          if (c.options) {
            assert.equal(c.options.length, 3);
            assert.equal(new Set(c.options).size, 3);
            assert.ok(c.options.includes(c.a));
          } else assert.match(c.a, /^\d{1,5}$/);
          if (!m) continue;
          seen.add(m.type);
          if (kind === 1) assert.equal(solveModel(m), Number(c.a));
          if (m.type === "grid")
            assert.equal(Number(c.a), (m.rows - 1) * m.cols);
          if (m.type === "fence") assert.equal(Number(c.a), m.w + 2 * m.h);
          if (m.type === "double") assert.equal(Number(c.a), 2 * m.fill);
          if (m.type === "line" || (m.type === "strip" && !m.unknown)) {
            const part =
              c.q.includes("left") || c.q.includes("closed")
                ? m.count - m.fill
                : m.fill;
            assert.equal(c.a, part + "/" + m.count);
          }
          if (m.title === "Library book drive") {
            const [a, b, d] = m.rows.map((row) => row[1]);
            assert.equal(
              Number(c.a),
              stage === 2 ? a + b : stage === 3 ? a - b : a - b - d,
            );
          }
          if (m.title === "Workshop schedule") {
            const minutes = m.rows
              .map((row) => row[1].split(" ")[0].split(":").map(Number))
              .map(([h, m]) => 60 * h + m);
            assert.equal(Number(c.a), minutes[1] - minutes[0]);
          }
        }
      }
  assert.equal(seen.size, 9);
});
test("All seven Wilds paths have deterministic reasoning rounds with unique choices and preserve saved rules", () => {
  for (let land = 0; land < 7; land++)
    for (let i = 0; i < 120; i++) {
      const r = {
        land,
        level: [2, 4, 5][i % 3],
        rules: 3,
        seed: String(i),
        step: 1,
        difficulty: (i % 5) + 1,
        game: null,
      };
      const p = puzzle(r);
      assert.deepEqual(p, puzzle(r));
      assert.ok(p.model || p.title === "Hidden signal");
      assert.equal(new Set(p.choices).size, p.choices.length);
      assert.ok(solves(p, p.answer));
      for (const v of p.choices)
        assert.equal(solves(p, [v]), p.answer[0] === v);
      assert.notEqual(p.title, puzzle({ ...r, rules: 2 }).title);
    }
});
