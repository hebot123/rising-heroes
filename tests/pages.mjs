import { solveModel } from "./models.mjs";
import { chromium } from "playwright";
import express from "express";
import { once } from "node:events";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const app = express();
app.use("/rising-heroes", express.static("pages-dist"));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const url =
  process.env.PAGES_URL ||
  "http://127.0.0.1:" + server.address().port + "/rising-heroes/";
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
  const errors = [];
  const password = randomUUID();
  const tab = async () => {
    const p = await browser.newPage({
      viewport: { width: 820, height: 1024 },
      hasTouch: true,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.url().includes("/api")) errors.push(r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(8000);
    await p.goto(url);
    return p;
  };
  const click = (p, name) =>
    p
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .click();
  const see = (p, text) => p.getByText(text).first().waitFor();
  const fill = (p, name, val) => p.locator('[name="' + name + '"]').fill(val);
  const p = await tab();
  await see(p, "Starlands");
  await click(p, /Guardian Grove/i);
  assert.equal(await p.locator(".grove-pin").count(), 8);
  assert.ok(await p.getByRole("button", { name: /Hidden path/ }).isDisabled());
  if (process.env.MAP_SCREEN) {
    await p.screenshot({ path: "work/forest.png" });
    await p.setViewportSize({ width: 375, height: 820 });
    await p.screenshot({ path: "work/phone.png" });
    await p.setViewportSize({ width: 820, height: 1024 });
  }
  async function checkTrails(tab, indices) {
    for (const index of indices) {
      await tab.locator(".grove-pin").nth(index).click();
      const rows = tab.locator(".trail-stops button:has(.marker)");
      await rows.first().waitFor();
      assert.equal(await rows.count(), index === 7 ? 1 : 5);
      for (const width of [375, 820, 1200]) {
        await tab.setViewportSize({ width, height: 1024 });
        const fits = await rows.evaluateAll((list) =>
          list.every((row) => {
            const box = row.getBoundingClientRect();
            const [circle, text, icon] = [...row.children].map((el) =>
              el.getBoundingClientRect(),
            );
            return (
              box.width >= row.parentElement.clientWidth - 1 &&
              box.right <= innerWidth &&
              circle.right <= text.left &&
              text.right <= icon.left &&
              text.bottom <= box.bottom &&
              row.scrollWidth <= row.clientWidth + 1
            );
          }),
        );
        assert.ok(fits, "Overlapping trail " + index + " at " + width);
        if (process.env.MAP_SCREEN && index === 0 && width === 820)
          await tab.screenshot({ path: "work/wolfwood.png" });
      }
      await click(tab, "Forest map");
    }
    await tab.setViewportSize({ width: 820, height: 1024 });
  }
  await checkTrails(p, [0, 1, 2, 3, 4, 5, 6]);
  const completed = await tab();
  await see(completed, "Starlands");
  await completed.evaluate(() => {
    const key = "rising-heroes.practice.v1";
    const data = JSON.parse(sessionStorage.getItem(key));
    data.town.badges = [
      "Number Scout",
      "Dragon Slayer",
      "Division Master",
      "Word Wizard",
      "Fraction Hero",
      "Master Reader",
      "Financial Wizard",
    ].map((s) => s + " · Apprentice");
    sessionStorage.setItem(key, JSON.stringify(data));
  });
  await completed.reload();
  await click(completed, /Guardian Grove/i);
  await checkTrails(completed, [7]);
  await completed.setViewportSize({ width: 375, height: 820 });
  await click(completed, /Whispering Woods/);
  await completed.locator(".trail-stops button").first().click();
  await completed.locator(".grove-answer").waitFor();
  for (let i = 0; i < 5; i++) {
    const card = await completed.evaluate(
      (i) =>
        JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town
          .fight.cards[i],
      i,
    );
    const options = completed.locator(".grove-answer .choices button");
    if (i === 0) {
      await options.nth(card.options.findIndex((x) => x !== card.a)).click();
      await click(completed, "Check answer");
      await see(completed, "Try again!");
      assert.equal(await completed.locator(".wild-correct").count(), 0);
    }
    await options.nth(card.options.indexOf(card.a)).click();
    await click(completed, "Check answer");
    await see(completed, "Correct!");
    await see(completed, card.why);
    assert.ok(
      await completed.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(
      await completed.locator(".grove-answer button:enabled").count(),
      0,
    );
    await click(completed, i === 4 ? "Submit" : "Next");
  }
  await see(completed, "4 / 5 correct on the first try");
  await completed.close();
  await click(p, /Dragon Ridge/);
  assert.ok(await p.getByRole("button", { name: /Multiplicus/ }).isDisabled());
  for (const name of [
    /Groups of 2/,
    /Threes and fours/,
    /Sixes and sevens/,
    /Eights and nines/,
    /Multiplicus/,
  ]) {
    await click(p, name);
    const boss = name.source === "Multiplicus";
    for (let i = 0; i < (boss ? 20 : 5); i++) {
      const q = await p.locator(".battle h3").getAttribute("data-question");
      const model = await p.evaluate(
        (i) =>
          JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town
            .fight.cards[i].model,
        i,
      );
      const answer = model
        ? solveModel(model)
        : q.includes("bikes")
          ? 2 * Number(q.split(" ")[2])
          : q
              .split(" × ")
              .map(Number)
              .reduce((x, y) => x * y);
      assert.ok(answer <= 100);
      if (boss && i === 1) {
        await p.getByLabel("Answer", { exact: true }).fill("999");
        await click(p, "Check answer");
        await see(p, "Boss paused!");
        assert.ok(
          await p
            .getByRole("button", { name: "Check answer", exact: true })
            .isDisabled(),
        );
        await click(p, "Use a lifeline");
        await see(p, "Another miss will need");
      }
      await p.getByLabel("Answer", { exact: true }).fill(String(answer));
      await click(p, "Check answer");
      await see(p, "Correct!");
      await see(p, "Question " + (i + 1) + " of ");
      await click(p, i === (boss ? 19 : 4) ? "Submit" : "Next");
    }
    await see(p, "Victory!");
    if (boss) {
      await see(p, "Dragon Slayer");
      await click(p, "Forest map");
      await see(p, "1 / 7");
      await p.reload();
      await click(p, /Guardian Grove/i);
      await see(p, "1 / 7");
      await click(p, /Dragon Ridge/);
    } else await click(p, "Back to trail");
  }
  await p.getByLabel("Show stopwatch").check();
  await click(p, "× 7");
  const firstQ = await p.locator(".battle h3").getAttribute("data-question");
  for (let tries = 0; tries < 2; tries++) {
    await p.getByLabel("Answer", { exact: true }).fill("0");
    await click(p, "Check answer");
    await see(p, "Try again!");
    await p.waitForFunction(
      (n) =>
        JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town
          .fight.feedback.tries === n,
      tries + 1,
    );
  }
  await p.getByLabel("Answer", { exact: true }).fill(
    String(
      firstQ
        .split(" × ")
        .map(Number)
        .reduce((x, y) => x * y),
    ),
  );
  await click(p, "Check answer");
  await see(p, "Correct!");
  await see(p, "7 groups of " + firstQ.split(" × ")[1]);
  if (process.env.MAP_SCREEN)
    await p.screenshot({ path: "work/grove-correct.png", fullPage: true });
  await click(p, "Next");
  await click(p, "Restart challenge");
  await click(p, "Cancel");
  await see(p, "Question 2 of 12");
  await click(p, "Back to trail");
  await click(p, "Restart challenge");
  await click(p, "Start over");
  await see(p, "Question 1 of 12");
  await see(p, /Table 7 .*\d+s/);
  await p.getByLabel("Answer", { exact: true }).fill("123");
  await click(p, "Restart challenge");
  await click(p, "Start over");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(await p.getByLabel("Answer", { exact: true }).inputValue(), "");
  for (let i = 0; i < 12; i++) {
    const question = await p
      .locator(".battle h3")
      .getAttribute("data-question");
    const [x, y] = question.split(" × ").map(Number);
    if (x === 7 && y === 7) {
      await see(p, "Each row has 7 gems. How many gems are there in all?");
      assert.equal(await p.locator(".array-garden button").count(), 7);
      assert.equal(await p.locator(".array-garden i").count(), 49);
    }
    await p.getByLabel("Answer", { exact: true }).fill(String(x * y));
    await click(p, "Check answer");
    await see(p, "Correct!");
    await click(p, i === 11 ? "Submit" : "Next");
  }
  await see(p, "Table 7");
  await see(p, "12 / 12 correct");
  await click(p, "Try again");
  await see(p, "Question 1 of 12");
  await see(p, /Table 7 .*\d+s/);
  await click(p, "Back to trail");
  await click(p, "🏅 7");
  await see(p, "Question 1 of 12");
  await p.locator("nav").getByRole("button", { name: "Base Camp" }).click();
  await click(p, "Practice");
  await click(p, "Skip 1 week");
  await see(p, "$32.50");
  await click(p, "Parents");
  await click(p, "Family setup");
  await fill(p, "amount", "30");
  await fill(p, "parent", password);
  await click(p, "Create family town");
  await see(p, "$30.00");
  await click(p, "Wallet");
  await click(p, "Deposit to bank");
  await fill(p, "amount", "10");
  await click(p, "Lock $10.00 for 7 days");
  await see(p, "$20.00");
  await p.reload();
  await see(p, "$20.00");
  await click(p, "Parents");
  await fill(p, "pass", "wrong-pass");
  await click(p, "Unlock");
  await see(p, "Check your password.");
  await fill(p, "pass", password);
  await click(p, "Unlock");
  await see(p, "Money stays private.");
  await see(p, "Some progress is visible.");
  const download = p.waitForEvent("download");
  await click(p, "Download backup");
  const file = await (await download).path();
  const text = await readFile(file, "utf8");
  assert.equal(text.includes(password), false);
  assert.equal(JSON.parse(text).town.wallet, 2000);
  const other = await tab();
  await click(other, "Parents");
  await click(other, "Family setup");
  await click(other, "Restore from a backup");
  await other.locator("input[type=file]").setInputFiles(file);
  await fill(other, "parent", password);
  await click(other, "Restore town");
  await see(other, "$20.00");
  await click(other, "Bank");
  await see(other, "$10.00 locked");
  assert.deepEqual(errors, []);
  console.log(
    "Pages verified: Guardian Grove, trail unlocks, restart, practice, setup, deposit, reload, password, export, restore, no API calls or missing assets.",
  );
} finally {
  await browser?.close();
  server.close();
}
