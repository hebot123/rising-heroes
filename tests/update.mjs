import { chromium } from "playwright";
import express from "express";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const app = express();
const html = await readFile("pages-dist/index.html", "utf8");
let release = 1;
app.get("/rising-heroes/", (req, res) => {
  if (!release) return res.sendStatus(503);
  res.send(html.replace('.css"', ".css?v=" + release + '"'));
});
app.use("/rising-heroes", express.static("pages-dist"));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/rising-heroes/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 820, height: 1024 },
    hasTouch: true,
  });
  p.setDefaultTimeout(6000);
  await p.goto(url);
  const check = p.getByText("Check for updates", { exact: true });
  await check.tap();
  await p.getByText("App is up to date.").waitFor();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
    localStorage.setItem(
      "rising-heroes.sync.v1",
      JSON.stringify({ familyId: "test-town" }),
    );
  });
  release = 2;
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const update = p.getByText("Update now", { exact: true });
  await update.waitFor();
  release = 0;
  await update.tap();
  await p.getByText(/Couldn’t check/).waitFor();
  release = 2;
  await Promise.all([p.waitForEvent("load"), update.tap()]);
  await p.getByText("Welcome back!").waitFor();
  assert.equal(p.url(), url);
  assert.ok(await p.locator('link[href$="?v=2"]').count());
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("rising-heroes.sync.v1")).familyId,
    ),
    "test-town",
  );
  await check.tap();
  await p.getByText("App is up to date.").waitFor();
  release = 3;
  await check.tap();
  await update.waitFor();
  console.log(
    "Automatic and manual updates, failed check, retry, and saved family link passed.",
  );
} finally {
  await browser.close();
  server.close();
}
