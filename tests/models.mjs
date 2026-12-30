// Solve multiplication from the same clues shown to the player.
export function solveModel(m) {
  if (m.type === "key") return m.count * m.unit;
  if (m.type === "array") return m.rows * m.cols;
  if (m.type === "chart") return m.rows[0][1] * m.rows[1][1];
  throw Error("Unknown multiplication diagram");
}
