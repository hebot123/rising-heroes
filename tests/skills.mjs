import { chromium } from "playwright";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import express from "express";
import { traits } from "../heroes.js";
const app = express()
  .use("/rising-heroes", express.static("pages-dist"))
  .listen(0, "127.0.0.1");
await once(app, "listening");
const url =
  process.env.PAGES_URL ||
  "http://127.0.0.1:" + app.address().port + "/rising-heroes/";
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
const skill = (name) =>
  p.locator(".skill-toggle").filter({ hasText: name }).tap();
const hero = () => click(/My hero/);
const fill = (name, text) => p.locator('[name="' + name + '"]').fill(text);
const home = () => click("Base Camp");
const focus = async (id) =>
  p.waitForFunction((id) => document.activeElement.id === id, id);
try {
  await p.goto(url);
  await hero();
  for (const t of traits) {
    await skill(t);
    await p.locator(".skill-options").waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      t,
    );
  }
  await click(/Golden Valley/);
  await p.getByRole("heading", { name: "Golden Valley" }).waitFor();
  await home();
  await hero();
  await skill("Responsibility");
  if (process.env.SKILL_SHOT)
    await p.locator(".skill-list").screenshot({ path: "work/xp.png" });
  await click(/Make my bed.*1 XP/);
  await focus("quest-starter0");
  assert.ok(await p.locator("#quest-starter0").isEnabled());
  await p.locator("#quest-starter0").tap();
  await p.locator("#quest-starter0:disabled").waitFor();
  await hero();
  await skill("Responsibility");
  assert.equal(
    await p.locator(".skill-link").filter({ hasText: "Make my bed" }).count(),
    0,
  );
  await click(/Water the plants.*3 XP/);
  await focus("mission-plants");
  await hero();
  await skill("Knowledge");
  await p.locator(".skill-options summary").tap();
  await click(/Mystic Caverns/);
  await p.locator(".wild-puzzle").waitFor();
  await home();
  await p.setViewportSize({ width: 820, height: 1060 });
  await click("Parents");
  await click("Family setup");
  const pass = randomUUID();
  await fill("parent", pass);
  await click("Create family town");
  await hero();
  await skill("Creativity");
  await click(/Add Creativity mission/);
  await fill("pass", pass);
  await click("Unlock");
  await p.locator('select[name="attr"]').waitFor();
  assert.equal(
    await p.locator('select[name="attr"]').inputValue(),
    "Creativity",
  );
  assert.equal(await p.locator("dialog").getByText("Remove task").count(), 0);
  await fill("name", "Draw an owl");
  await fill("details", "Use your sketchbook");
  await fill("amount", "1");
  await click("Post mission");
  await p.getByText("Draw an owl").waitFor();
  await click("Exit");
  await hero();
  await skill("Courage");
  assert.equal(
    await p.locator(".skill-link").filter({ hasText: "Draw an owl" }).count(),
    0,
  );
  await skill("Creativity");
  await click(/Draw an owl/);
  await p.locator(".job:focus").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "All six XP categories, quest completion, mission filtering, parent unlock, trail and puzzle navigation passed.",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-900), errors);
  throw e;
} finally {
  await browser.close();
  app.close();
}
