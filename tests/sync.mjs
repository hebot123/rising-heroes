// Only the isolated test ledger may receive these temporary accounts.
import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import path from "node:path";
const password = randomUUID();
const browser = await chromium.launch({ channel: "chrome" });
const root = "https://hebot123.github.io/rising-heroes/";
const tab = async () => {
  const p = await browser.newPage({
    viewport: { width: 820, height: 1024 },
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => console.error(e.message));
  if (!process.env.TEST_PUBLISHED)
    await p.route(root + "**", (r) => {
      const f = r.request().url().slice(root.length) || "index.html";
      return r.fulfill({ path: path.join("pages-dist", f) });
    });
  await p.route("https://sophieville-sync.vercel.app/api/sync", (r) =>
    r.continue({ url: "https://sophieville-sync.vercel.app/api/check" }),
  );
  await p.goto(root);
  return p;
};
const click = (p, name) =>
  p
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .click();
const fill = (p, name, value) => p.locator('[name="' + name + '"]').fill(value);
const see = (p, text) => p.getByText(text, { exact: false }).first().waitFor();
let a, b;
try {
  a = await tab();
  b = await tab();
  await click(a, "Parents");
  await click(a, "Family setup");
  await fill(a, "amount", "30");
  await fill(a, "parent", password);
  await click(a, "Create family town");
  await see(a, "$30.00");
  const unlock = async (p) => {
    await click(p, "Parents");
    await fill(p, "pass", password);
    await click(p, "Unlock");
    await see(p, "Guild Masters");
  };
  await unlock(a);
  await click(a, "Create sync account");
  assert.equal(await a.locator('[name="code"]').count(), 0);
  await fill(a, "pass", password);
  await click(a, "Start syncing");
  await see(a, "Save your Family ID");
  const id = await a.locator("dialog strong").innerText();
  assert.match(id, /^[a-f0-9]{18}$/);
  await click(a, "Done");
  await see(a, "Sync now");
  await click(b, "Parents");
  await click(b, "Join synced town");
  await fill(b, "familyId", id);
  await fill(b, "pass", password);
  await click(b, "Connect this device");
  await see(b, "$30.00");
  console.log("Independent registration and second-device sign-in passed");
  if (process.env.REGISTRATION_ONLY) process.exitCode = 0;
  else {
    await unlock(a);
    await click(a, "Post");
    await fill(a, "name", "Test job");
    await fill(a, "details", "Testing automatic updates");
    await fill(a, "amount", "2");
    await click(a, "Post mission");
    await see(a, "Test job");
    console.log("Linked two browser contexts and posted a mission");
    await b.getByText("Test job", { exact: true }).waitFor({ timeout: 135000 });
    console.log("Automatic download passed");
    await click(b, "I did it!");
    await click(b, "Send for a parent check");
    await see(b, "Waiting for a parent");
    await click(a, "Sync now");
    await click(a, "Verify & pay");
    await see(a, "Reward paid!");
    await b.reload();
    await see(b, "$32.00");
    await click(b, "Sync now");
    await see(b, "Synced!");
    console.log("Mission approval, reload, and manual sync passed");
  }
} catch (e) {
  for (const p of [a, b])
    if (p) console.log((await p.locator("body").innerText()).slice(-490));
  throw e;
} finally {
  await browser.close();
}
