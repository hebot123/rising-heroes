import { chromium } from "playwright";
import { once } from "node:events";
import assert from "node:assert/strict";
import express from "express";
import { gradeDeck } from "../grade3.js";
const app = express()
  .use("/rising-heroes", express.static("pages-dist"))
  .listen(0, "127.0.0.1");
await once(app, "listening");
const url =
  process.env.PAGES_URL ||
  "http://127.0.0.1:" + app.address().port + "/rising-heroes/";
const models = new Map();
for (let trial = 0; trial < 12; trial++)
  for (const kind of [0, 1, 2, 4, 6])
    for (let stage = 1; stage <= 4; stage++)
      for (const card of gradeDeck(kind, 1, 0, 5, stage))
        if (card.model) models.set(card.model.type, card);
assert.equal(models.size, 9);
const cards = [...models.values(), ...gradeDeck(5, 0, 0, 5, 3)];
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 375, height: 840 },
  hasTouch: true,
});
p.setDefaultTimeout(7000);
const tap = (name) =>
  p
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .tap();
try {
  await p.goto(url);
  await p.locator(".paths").waitFor();
  await p.evaluate((cards) => {
    const key = "rising-heroes.practice.v1",
      state = JSON.parse(sessionStorage.getItem(key));
    state.town.fight = {
      id: "visualPractice",
      stage: 1,
      kind: 0,
      tier: 0,
      cards,
      started: Date.now(),
    };
    sessionStorage.setItem(key, JSON.stringify(state));
  }, cards);
  await p.reload();
  await tap("Guardian Grove");
  await tap(/Resume Wolfwood/);
  for (const [index, c] of cards.entries()) {
    await p.getByText("Question " + (index + 1) + " of ").waitFor();
    assert.equal(
      await p.locator(".battle h3").getAttribute("data-question"),
      c.q,
    );
    if (c.model) {
      await p.locator(".visual-clue").waitFor();
      if (process.env.SHOT)
        await p
          .locator(".battle")
          .screenshot({ path: "work/" + c.model.type + ".png" });
    }
    for (const width of [375, 820]) {
      await p.setViewportSize({ width, height: 960 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        c.q,
      );
    }
    if (c.options)
      await p
        .locator(".grove-answer .choices button")
        .nth(c.options.indexOf(c.a))
        .tap();
    else await p.getByLabel("Answer", { exact: true }).fill(c.a);
    await tap("Check answer");
    await p.getByText("Correct!", { exact: true }).waitFor();
    if (index + 1 < cards.length) await tap("Next");
  }
  console.log(
    "All nine diagrams and a full reading round passed on mobile and tablet.",
  );
} finally {
  await browser.close();
  app.close();
}
