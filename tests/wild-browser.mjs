import { chromium } from "playwright";
import { puzzle, games } from "../puzzles.js";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
const server = express()
  .use("/rising-heroes", express.static("pages-dist"))
  .listen(0, "127.0.0.1");
await once(server, "listening");
const url =
  process.env.PAGES_URL ||
  "http://127.0.0.1:" + server.address().port + "/rising-heroes/";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  viewport: { width: 820, height: 1060 },
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(6000);
const click = (name) =>
  p
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .click();
const shot = async (name) => {
  if (process.env.MAP_SCREEN)
    await p.screenshot({ path: "work/" + name + ".png", fullPage: true });
};
const town = () =>
  p.evaluate(
    () => JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town,
  );
async function fit() {
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "horizontal overflow",
  );
}
async function solveRounds(key = "wild") {
  await p.locator(".wild-puzzle").waitFor();
  let r = (await town())[key].round;
  while (r) {
    const item = puzzle(r);
    const choices = p.locator(
      item.type === "pie" ? ".moon-pie g" : ".wild-options button",
    );
    await p.locator(".wild-puzzle").waitFor();
    if (r.step === 0)
      await shot(r.game == null ? "land" + r.land : "game" + r.game);
    await fit();
    if (item.type === "memory") {
      assert.match(
        await p.locator(".wild-question").innerText(),
        /^Remember the symbols\./,
      );
      await click("Hide and play");
    }
    if (item.type === "pick" && r.game === 1 && r.step === 0) {
      await choices
        .nth(item.choices.findIndex((v) => v !== item.answer[0]))
        .click();
      await p.locator(".wild-puzzle .primary").click();
      await p.locator(".wild-feedback").waitFor();
      assert.equal(await p.locator(".wild-correct").count(), 0);
      assert.equal((await town())[key].round.misses, 1);
    }
    for (const v of item.answer)
      await choices.nth(item.choices.indexOf(v)).click();
    await p.locator(".wild-puzzle .primary").click();
    await p.getByText("Correct!", { exact: true }).waitFor();
    assert.equal((await town())[key].round.step, r.step);
    assert.equal(await p.locator(".wild-options button:enabled").count(), 0);
    assert.equal(await p.locator(".wild-feedback").count(), 0);
    await fit();
    if (r.game === 1 && r.step === 0) await shot("correct");
    await click(r.step + 1 === r.count ? "Submit" : "Next");
    await p.waitForFunction(
      ([step, key]) =>
        JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town[
          key
        ].round?.step !== step,
      [r.step, key],
    );
    r = (await town())[key].round;
  }
  await p.locator(".wild-finish").waitFor();
  await click(key === "wild" ? "Wilds map" : "Forest map");
}
try {
  await p.goto(url);
  await click("Guardian Grove");
  const initial = (await town()).wallet;
  await click(/Daily puzzle/);
  await solveRounds("groveArcade");
  await click(/Daily puzzle.*Solved/);
  await solveRounds("groveArcade");
  assert.equal((await town()).groveArcade.result.earned, 0);
  for (let i = 0; i < 7; i++) {
    await p.setViewportSize({ width: i % 2 ? 820 : 375, height: 1024 });
    await click("Game room");
    await p.locator(".wild-games button").nth(i).click();
    await solveRounds("groveArcade");
  }
  assert.equal((await town()).groveArcade.wins.length, 7);
  assert.equal((await town()).camp.foundIn, "Guardian Grove");
  assert.equal((await town()).wallet, initial);
  console.log("Grove daily, replay and seven games passed");
  await click("Base Camp");
  await click("Thinking Wilds");
  await shot("islands");
  const money = (await town()).wallet;
  for (let i = 0; i < 7; i++) {
    await p.locator(".wild-map button").nth(i).click();
    await p.locator(".trail-stops button").first().click();
    await solveRounds();
    await p.locator(".wild-map button").nth(i).click();
    await p.locator(".trail-stops button").nth(1).click();
    await solveRounds();
  }
  await click(/Daily puzzle/);
  await solveRounds();
  for (let i = 0; i < 8; i++) {
    await p.setViewportSize({ width: i % 2 ? 375 : 820, height: 1024 });
    await click("Game room");
    await p.locator(".wild-games button").nth(i).click();
    await solveRounds();
    console.log(games[i][0] + " cleared");
  }
  assert.equal((await town()).wallet, money);
  for (const [region, name, art] of [
    [2, "Thinking Wilds", "cards-wilds.webp"],
    [1, "Guardian Grove", "cards-grove.webp"],
  ]) {
    assert.equal((await town()).camp.rewards[region].pending, 1);
    await click("Open " + name + " card");
    await p.locator(".camp-feature .portrait").waitFor();
    assert.equal(
      await p.locator(".set-picker [aria-pressed=true] b").innerText(),
      name,
    );
    assert.equal(await p.locator(".camp-grid .collector").count(), 16);
    assert.equal(await p.locator(".camp-grid .portrait").count(), 1);
    assert.ok(
      (
        await p
          .locator(".camp-feature .portrait")
          .evaluate((el) => getComputedStyle(el).backgroundImage)
      ).includes(art),
    );
    assert.equal((await town()).camp.rewards[region].pending, 0);
    await fit();
    await shot("album-" + region);
    if (region === 2) await click(/^Guardian Grove/);
  }
  assert.equal((await town()).wallet, money);
  await p.locator("nav").getByRole("button", { name: "Base Camp" }).click();
  await click("Parents");
  await p.locator(".wild-stat").first().waitFor();
  assert.equal(await p.locator(".wild-stat").count(), 7);
  assert.deepEqual(errors, []);
  console.log("Wilds browser checks passed");
} catch (e) {
  await p.screenshot({ path: "work/wild-error.png", fullPage: true });
  throw e;
} finally {
  await b.close();
  server.close();
}
