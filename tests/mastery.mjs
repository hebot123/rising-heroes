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
  if (process.env.MASTERY_SHOTS)
    await p.screenshot({ path: "work/" + name + ".png", fullPage: true });
};
async function answerAll(wrong = 0) {
  await p.locator(".grove-answer").waitFor();
  const { fight } = await town();
  for (const [i, c] of fight.cards.entries()) {
    const give = async (v) => {
      if (c.options)
        await p.locator(".choices button").getByText(v, { exact: true }).tap();
      else await p.getByLabel("Answer").fill(v);
      await click("Check answer");
    };
    if (i < wrong) {
      await give(c.options ? c.options.find((v) => v !== c.a) : "99999");
      await p.locator(".grove-retry").waitFor();
    }
    await give(c.a);
    await click(i === fight.cards.length - 1 ? "Submit" : "Next");
  }
}
async function skip(times, label) {
  for (let i = 0; i < times; i++) {
    await click("Practice");
    await click(label);
    await p.locator("dialog").waitFor({ state: "detached" });
  }
}
const ridge = async () => {
  await click("Base Camp");
  await click(/Guardian Grove/);
  await click(/^Dragon Ridge/);
};
try {
  await p.goto(url);
  await ridge();
  await see("0 of 4 mastered");
  await shot("mastery-trail-new");
  await click("Prove it");
  await see("9 of 10 on the first try");
  await answerAll(1);
  await see("Skill mastered!");
  await see("+6 stars");
  await shot("mastery-won");
  await click("Choose a card you’re missing");
  await see("You mastered a skill!");
  await click(/Choose Shadow Dragon/);
  await p.getByRole("heading", { name: "Shadow Dragon" }).waitFor();
  assert.equal((await town()).camp.cards[31], 1);
  await ridge();
  await see("1 of 4 mastered");
  await p.locator(".trail-stops button").filter({ hasText: "Threes" }).tap();
  await answerAll();
  await see("A check opens in 3 days");
  await skip(3, "Skip 1 day");
  await click("Base Camp");
  await click(/^Board/);
  await see("Comeback Trail");
  assert.equal(await p.getByRole("button", { name: "Check it" }).count(), 1);
  await shot("mastery-comeback");
  await click("Check it");
  await see("Mastery check");
  await answerAll(2);
  await see("This check opens again tomorrow");
  await skip(1, "Skip 1 day");
  await ridge();
  await see("Ready for a check");
  await p.locator(".trail-stops button").filter({ hasText: "Threes" }).tap();
  await answerAll();
  await see("Skill practiced!");
  await ridge();
  await see("Next check from");
  await shot("mastery-trail");
  await click("Base Camp");
  await click(/My hero/);
  await see("Math mastery");
  await shot("mastery-hero");
  await click("Parents");
  await p.locator(".report-card").waitFor();
  await see("1 of 16 math skills mastered");
  await see("Proved it on");
  await shot("report-375");
  await p.setViewportSize({ width: 820, height: 1100 });
  await shot("report-820");
  if (process.env.MASTERY_SHOTS)
    await p.locator(".report-card").screenshot({ path: "work/report.png" });
  assert.deepEqual(errors, []);
  console.log("Mastery browser checks passed");
} catch (e) {
  await p.screenshot({ path: "work/mastery-failed.png" });
  throw e;
} finally {
  await browser.close();
  app.close();
}
