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
  await click(p, /Boss arena/i);
  await p.getByLabel("Show stopwatch").check();
  await click(p, "× 7");
  await p.getByLabel("Answer", { exact: true }).fill("0");
  await click(p, "Next");
  await click(p, "Restart challenge");
  await click(p, "Cancel");
  await see(p, "Question 2 of 12");
  await click(p, "Back to arena");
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
    const question = await p.locator(".battle h3").innerText();
    const [x, y] = question.split(" × ").map(Number);
    await p.getByLabel("Answer", { exact: true }).fill(String(x * y));
    await click(p, "Next");
  }
  await click(p, "Reveal my result");
  await see(p, "Table 7");
  await see(p, "12 / 12 correct");
  await click(p, "Try again");
  await see(p, "Question 1 of 12");
  await see(p, /Table 7 .*\d+s/);
  await click(p, "Back to arena");
  await click(p, "🏅 7");
  await see(p, "Question 1 of 12");
  await click(p, "Back to camp");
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
    "Pages verified: practice, setup, deposit, reload, password, export, restore, no API calls or missing assets.",
  );
} finally {
  await browser?.close();
  server.close();
}
