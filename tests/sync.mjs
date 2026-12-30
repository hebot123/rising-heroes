// Only the isolated test ledger may receive these temporary accounts.
import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import path from "node:path";
// Run with node --experimental-test-module-mocks and LOCAL_SYNC=1 for in-memory cloud storage.
async function isolatedSync() {
  const { mock } = await import("node:test");
  let saved;
  mock.module("@vercel/blob", {
    namedExports: {
      get: async () =>
        saved ? { stream: saved, blob: { etag: "fixture" } } : null,
      put: async (path, contents) => {
        saved = contents;
      },
    },
  });
  const { default: sync } = await import("../api/sync.js");
  return async (route) => {
    const req = route.request();
    let status = 200;
    const headers = {};
    const res = {
      setHeader(k, v) {
        headers[k] = v;
      },
      status(n) {
        status = n;
        return res;
      },
      json(json) {
        return route.fulfill({ status, headers, json });
      },
      end() {
        return route.fulfill({ status, headers });
      },
    };
    await sync(
      {
        method: req.method(),
        headers: { ...req.headers(), origin: "https://hebot123.github.io" },
        body: req.postDataJSON(),
      },
      res,
    );
  };
}
const local = process.env.LOCAL_SYNC ? await isolatedSync() : null;
const password = randomUUID();
const townName = "Maple Grove " + randomUUID().slice(0, 6);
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
  await p.route(
    "https://sophieville-sync.vercel.app/api/sync",
    local ||
      ((r) =>
        r.continue({ url: "https://sophieville-sync.vercel.app/api/check" })),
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
  await fill(a, "townName", townName);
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
  await fill(b, "familyId", townName.toLowerCase());
  await fill(b, "pass", password);
  await click(b, "Connect this device");
  await see(b, "$30.00");
  await unlock(a);
  await click(a, "Add school words");
  await fill(a, "spelling", "lighthouse");
  await click(a, "Save school words");
  await see(a, "Edit words");
  await b.reload();
  await click(b, /Word Quest/);
  await click(b, /Spelling Test/);
  await click(b, "Hear word");
  await b.locator(".word-card input").fill("lighthouse");
  await click(b, "Check answer");
  await click(b, "Submit");
  await see(b, "1 of 1 right");
  await click(a, "Sync now");
  await see(a, "Last spelling test");
  await click(a, "Change town name");
  const updated = townName + " Oaks";
  await fill(a, "townName", updated);
  await click(a, "Save town name");
  await see(a, updated);
  const c = await tab();
  await click(c, "Parents");
  await click(c, "Join synced town");
  await fill(c, "familyId", id);
  await fill(c, "pass", password);
  await click(c, "Connect this device");
  await see(c, "$30.00");
  await c.close();
  await b.reload();
  await see(b, updated);
  console.log("Synced spelling score, town rename and stable backup ID passed");
  await click(a, "Exit");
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
