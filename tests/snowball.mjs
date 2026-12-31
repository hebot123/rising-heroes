import { chromium } from "playwright";
import express from "express";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = express()
  .use("/rising-heroes", express.static("pages-dist"))
  .listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 820, height: 1024 },
    hasTouch: true,
  });
  p.setDefaultTimeout(7000);
  p.on("pageerror", console.error);
  await p.goto(
    process.env.PAGES_URL ||
      "http://127.0.0.1:" + server.address().port + "/rising-heroes/",
  );
  const tap = (name) =>
    p
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .tap();
  await tap(/Guardian Grove/);
  await tap("Game room");
  await tap(/Snowball Patrol/);
  await tap("Storm");
  await tap("Multiplication");
  await tap("Division");
  await tap("Start patrol");
  await p.locator(".cp-drop").nth(2).waitFor();
  if (process.env.SHOT) await p.screenshot({ path: "work/patrol.png" });
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.getByText("Resume", { exact: true }).waitFor();
  await tap("Resume");
  await tap("0");
  await tap("Fire");
  await p.getByText("Try again!").waitFor();
  for (let i = 0; i < 15; i++) {
    if (i === 5 || i === 10) await tap("Next wave");
    if (i === 5) {
      await p.setViewportSize({ width: 375, height: 810 });
      await p.locator(".cp-drop").nth(3).waitFor();
      if (process.env.SHOT) await p.screenshot({ path: "work/patrol375.png" });
    }
    const b = p.locator(".cp-drop b").first();
    await b.waitFor();
    const [x, op, y] = (await b.innerText()).split(" ");
    const answer = {
      "+": Number(x) + Number(y),
      "−": x - y,
      "×": x * y,
      "÷": x / y,
    }[op];
    for (const n of String(answer)) await tap(n);
    await tap("Fire");
  }
  await p.getByText("Grove protected!").waitFor();
  await tap("Game room");
  console.log(
    "All 15 questions, touch controls, automatic pause and wave changes passed.",
  );
} finally {
  await browser.close();
  server.close();
}
