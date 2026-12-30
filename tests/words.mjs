import { chromium } from "playwright";
import { once } from "node:events";
import assert from "node:assert/strict";
import express from "express";
const app = express()
  .use("/rising-heroes", express.static("pages-dist"))
  .listen(0, "127.0.0.1");
await once(app, "listening");
const url = "http://127.0.0.1:" + app.address().port + "/rising-heroes/";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 375, height: 812 },
  hasTouch: true,
});
p.setDefaultTimeout(7500);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const click = (name) =>
  p
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .tap();
const see = (text) => p.getByText(text, { exact: false }).first().waitFor();
const town = () =>
  p.evaluate(
    () => JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town,
  );
const shot = async (name) => {
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "overflow on " + name,
  );
  if (process.env.WORD_SHOTS)
    await p.screenshot({ path: "work/" + name + ".png", fullPage: true });
};
// Plays a Spelling Test round, missing the listed words first.
async function spellAll(wrong = []) {
  await p.locator(".word-speaker").waitFor();
  const { round, words } = (await town()).school;
  for (const [i, c] of round.cards.entries()) {
    const { word } = (round.words || words)[c.index];
    await see("Word " + (i + 1) + " of ");
    await click("Hear word");
    if (wrong.includes(word)) {
      await p.locator(".word-card input").fill("zz");
      await click("Check answer");
      await p.locator(".grove-retry").waitFor();
    }
    await p.locator(".word-card input").fill(word);
    await click("Check answer");
    await click(i === round.cards.length - 1 ? "Submit" : "Next");
  }
  await see("Spelling Test complete!");
}
async function skip(times, label) {
  for (let i = 0; i < times; i++) {
    await click("Practice");
    await click(label);
    await p.locator("dialog").waitFor({ state: "detached" });
  }
}
async function list(title, spelling, button) {
  await click("Parents");
  await click(button);
  await p.locator('[name="title"]').fill(title);
  await p.locator('[name="spelling"]').fill(spelling);
  await p
    .locator('[name="vocabulary"]')
    .fill("harvest = to gather crops\nmeadow = a grassy field");
}
try {
  await p.goto(url);
  await list(
    "Week 1 · Farm words",
    "harvest, tractor, weather",
    "Add school words",
  );
  const { zone } = await town();
  const soon = await p.evaluate(
    (zone) =>
      new Date(Date.now() + 2 * 86400000).toLocaleDateString("en-CA", {
        timeZone: zone,
      }),
    zone,
  );
  await p.locator('[name="testDay"]').fill(soon);
  await shot("words-homework");
  await click("Save school words");
  await p.getByRole("button", { name: "Edit words" }).waitFor();
  await click("Exit");
  await click(/Word Quest/);
  await see("Test in 2 days");
  await see("0 of 3 words ready");
  await shot("words-new");
  await click(/Take the Spelling Test/);
  await spellAll(["weather"]);
  await see("2 of 3 words ready");
  await see("+5 stars");
  await shot("words-result");
  await click(/Check my words · 1/);
  await spellAll();
  await see("3 of 3 words ready");
  await shot("words-ready");
  // Next week's list keeps mastery and brings back the unfinished word.
  await skip(1, "Skip 1 week");
  await list("Week 2 · Sky words", "thunder, tractor", "New list");
  await click("Save school words");
  await p.getByRole("button", { name: "Edit words" }).waitFor();
  await see("Earlier lists");
  await p.getByText("Word by word").tap();
  await p.setViewportSize({ width: 820, height: 1080 });
  await shot("words-report");
  await p.setViewportSize({ width: 375, height: 812 });
  await click("Exit");
  await click(/Word Quest/);
  await see("1 of 2 words ready");
  await click(/Comeback words · Spelling · 1/);
  await spellAll();
  await see("Practiced:");
  await shot("words-comeback");
  assert.equal((await town()).words.weather.spell.step, 2);
  assert.deepEqual(errors, []);
  console.log(
    "Word mastery, school test day, comeback words and report passed",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(0, 1500));
  throw e;
} finally {
  await browser.close();
  app.close();
}
