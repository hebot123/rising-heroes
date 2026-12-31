export const modes = [
  ["Breeze", 26, 1],
  ["Gust", 19, 2],
  ["Storm", 14, 3],
];
export const signs = ["+", "−", "×", "÷"];
export function settings(level, wave) {
  const [, seconds, count] = modes[level];
  return { seconds: seconds - 2 * wave, lanes: count + Math.min(wave, 1) };
}
export function problem(op, level, used = [], random = Math.random) {
  const pick = (max) => 1 + Math.floor(random() * max);
  const max = [10, 25, 49][level],
    factor = [5, 10, 12][level];
  for (let i = 0; ; i++) {
    const x = pick(max),
      y = pick(max),
      a = pick(factor),
      b = pick(level === 2 ? 12 : 10);
    const [left, right, answer] = [
      [x, y, x + y],
      [x + y, y, x],
      [a, b, a * b],
      [a * b, a, b],
    ][op];
    if (!used.includes(answer))
      return { q: left + " " + signs[op] + " " + right, answer };
    if (i === 30) {
      const n = [1, 2, 3, 4, 5].find(
        (k) => !used.includes(op === 0 ? k + 1 : k),
      );
      return problemFallback(op, n);
    }
  }
}
function problemFallback(op, n) {
  return {
    q: [n + " + 1", n + 1 + " − 1", n + " × 1", n * 2 + " ÷ 2"][op],
    answer: op === 0 ? n + 1 : n,
  };
}
export function begin(level, ops) {
  return wave({
    level,
    ops,
    score: 0,
    lives: 3,
    streak: 0,
    hits: 0,
    missed: [],
    wave: -1,
  });
}
export function wave(s) {
  const index = s.wave + 1;
  return tick(
    {
      ...s,
      wave: index,
      ...settings(s.level, index),
      balls: [],
      elapsed: 0,
      spawn: 0,
      sent: 0,
      phase: "play",
      value: "",
      flash: null,
    },
    0,
  );
}
function finish(s) {
  if (!s.lives || (s.sent === 5 && !s.balls.length))
    s.phase = !s.lives || s.wave === 2 ? "done" : "clear";
  return s;
}
export function tick(s, dt) {
  if (s.phase !== "play") return s;
  s = { ...s, elapsed: s.elapsed + dt };
  if (s.flash && s.elapsed - s.flash.time > 0.55) s.flash = null;
  const remaining = [];
  for (const c of s.balls) {
    if (s.elapsed - c.start >= s.seconds) {
      s.lives--;
      s.streak = 0;
      s.value = "";
      s.missed = [...s.missed, c];
      s.flash = { time: s.elapsed, text: c.q + " = " + c.answer };
      if (!s.lives) break;
    } else remaining.push(c);
  }
  s.balls = remaining;
  if (
    s.lives &&
    s.sent < 5 &&
    remaining.length < s.lanes &&
    s.elapsed >= s.spawn
  ) {
    const lane = Array.from(
      { length: s.lanes },
      (_, i) => (i + s.sent) % s.lanes,
    ).find((i) => !remaining.some((c) => c.lane === i));
    const op = s.ops[(5 * s.wave + s.sent) % s.ops.length];
    remaining.push({
      ...problem(
        op,
        s.level,
        remaining.map((c) => c.answer),
      ),
      lane,
      id: s.sent++,
      start: s.elapsed,
    });
    s.spawn = s.elapsed + Math.min(1.8, (s.seconds / s.lanes) * 0.55);
  }
  return finish(s);
}
export function fire(s) {
  if (s.phase !== "play" || !s.value || !s.balls.length) return s;
  const hit = s.balls.find((c) => c.answer === Number(s.value));
  if (!hit)
    return {
      ...s,
      value: "",
      streak: 0,
      flash: { time: s.elapsed, text: "Try again!" },
    };
  const points = 10 + Math.min(s.streak, 5) * 2;
  return finish({
    ...s,
    value: "",
    streak: s.streak + 1,
    hits: s.hits + 1,
    score: s.score + points,
    balls: s.balls.filter((c) => c !== hit),
    spawn: Math.min(s.spawn, s.elapsed + 0.4),
    flash: { time: s.elapsed, hit, text: "+" + points },
  });
}
