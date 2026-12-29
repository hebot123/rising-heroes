import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:4197";
const env = {
  ...process.env,
  PORT: "4197",
  HOST: "127.0.0.1",
  DATA_DIR: "work/test-" + randomUUID(),
  PUSH_CONTACT: "",
};
let server, b, p;
async function start() {
  server = spawn(process.execPath, ["server.js"], { env, windowsHide: true });
  server.stderr.pipe(process.stderr);
  await once(server.stdout, "data");
}
try {
  await start();
  b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
  p = await b.newPage({
    viewport: { width: 820, height: 1100 },
    hasTouch: true,
  });
  p.setDefaultTimeout(3500);
  p.on("pageerror", (e) => console.error(e.message));
  const click = (name) =>
    p
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .click();
  const fill = (name, val) => p.locator('[name="' + name + '"]').fill(val);
  const see = (text) => p.getByText(text, { exact: false }).first().waitFor();
  await p.goto(url);
  await see("Hi, Sophie");
  for (const width of [375, 768, 820, 1024, 1180, 1280]) {
    await p.setViewportSize({ width, height: 1024 });
    assert.ok(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      "overflow at " + width,
    );
  }
  await click("Wish list");
  await click("Add a wish");
  await fill("name", "Scooter");
  await fill("amount", "30");
  await click("Save wish");
  await see("$5.50 to go");
  await click("See missions");
  await see("Mission board");
  for (let i = 0; i < 2; i++) {
    await click("Practice");
    await click("Skip 1 day");
    await p.locator("dialog").waitFor({ state: "detached" });
  }
  await click(/Still want what/);
  await click("Still want it");
  await see("Still wanted on");
  await click("Practice");
  await click("Skip 1 week");
  await click("Wish list");
  await see("$0.50 to go");
  await click("Practice");
  await click("Skip 1 week");
  await click("Wish list");
  await see("Goal reached!");
  await click("Remove Scooter");
  await click("Let it go");
  await see("Make my first wish");
  await click("Practice");
  await click("Reset practice");
  await click(/Make my bed/);
  await see("1 of 2 done");
  await click("Wallet");
  await click("Buy something");
  await fill("name", "NeeDoh");
  await fill("amount", "10");
  await see("$16.50");
  assert.ok(await p.getByText("Buy it!").isDisabled());
  await p.locator("dialog select").selectOption("7");
  await click("Buy it!");
  await see("NeeDoh");
  await click("Practice");
  await click("Skip 1 week");
  await click(/Still enjoying NeeDoh/);
  await see("$12.10");
  await click("Love it");
  await see("Love it");
  await click("Bank");
  await click("Move to wallet");
  await see("$32.50");
  await click("Save again for a week");
  await click(/Lock .* for 7 days/);
  await see("locked");
  await click("Today");
  assert.equal(await p.locator(".balance.gold").count(), 0);
  await click("Wallet");
  assert.equal(await p.locator(".balance.gold").count(), 0);
  for (const width of [375, 876]) {
    await p.setViewportSize({ width, height: 889 });
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await click("Deposit to bank");
  await fill("amount", "5");
  await click("Lock $5.00 for 7 days");
  await see("Bank of Sophie");
  await see("$5.00 locked");
  assert.equal(await p.locator(".balance.gold").count(), 1);
  assert.match(await p.locator(".balance.wallet").innerText(), /\$27\.50/);
  await click("Parents");
  await click("Family setup");
  await fill("amount", "11");
  assert.equal(await p.locator("dialog input[type=password]").count(), 1);
  await fill("parent", "test-parent");
  await click("Create family town");
  await see("$11.00");
  await click("Parents");
  await fill("pass", "wrong-password");
  await click("Unlock");
  await see("Check your password.");
  await fill("pass", "test-parent");
  await click("Unlock");
  await see("Parent HQ");
  await click("Post");
  await fill("name", "Treasure hunt");
  await fill("details", "Find the missing socks");
  await p.locator("[name=rank]").selectOption("Gold");
  await fill("amount", "3");
  await click("Post mission");
  await see("Gold · 8 stars");
  await click("Add");
  await fill("name", "Reading");
  await click("Save");
  await see("Reading");
  await click("Exit");
  await see("Hi, Sophie");
  await click(/Create my explorer/);
  await click("Fox");
  await fill("name", "Scout");
  await fill("bio", "I love trails");
  await click("Save my profile");
  await see("Scout");
  await p.reload();
  await click(/Scout/);
  await see("I love trails");
  await click("Close");
  await see("Gold · 8 stars");
  const headers = { "X-Sophie": "1" };
  async function api(data) {
    const r = await p.request.post(url + "/api", {
      headers,
      data: { id: randomUUID(), ...data },
    });
    return await r.json();
  }
  const state = await api({ type: "state" });
  assert.ok(!state.parent);
  assert.ok(
    (
      await api({
        type: "adjust",
        rev: state.s.rev,
        cents: 100,
        sign: 1,
        name: "bad",
      })
    ).error,
  );
  const buy = {
    type: "buy",
    rev: state.s.rev,
    cents: 1000,
    days: 7,
    name: "NeeDoh",
  };
  const results = await Promise.all([api(buy), api(buy)]);
  assert.equal(results.filter((x) => x.error).length, 1);
  assert.equal((await api({ type: "state" })).s.wallet, 0);
  server.kill();
  await once(server, "exit");
  await start();
  await p.reload();
  await see("$0.00");
  assert.equal((await api({ type: "state" })).s.buys.length, 1);
  const other = await b.newPage();
  await other.goto(url);
  await other.getByText("Parent password").waitFor({ timeout: 3500 });
  await other.locator("input").fill("test-parent");
  await other.getByText("Open town").click();
  await other.getByText("Reading").waitFor({ timeout: 3500 });
  console.log(
    "Browser, ledger concurrency, persistence and two-device checks passed.",
  );
} catch (e) {
  if (p) console.log((await p.locator("body").innerText()).slice(-700));
  throw e;
} finally {
  server?.kill();
  await b?.close();
}
