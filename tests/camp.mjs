import { chromium } from "playwright";
import express from "express";
import { once } from "node:events";
import assert from "node:assert/strict";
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
  const p = await browser.newPage({
    viewport: { width: 820, height: 1050 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(6000);
  await p.goto(url);
  const button = (name) =>
    p.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name) => button(name).first().tap();
  const see = (text) => p.getByText(text).first().waitFor();
  const home = () => click("Base Camp");
  const earn = async () => {
    await click(/Adventure Coins, earn more/);
    await p.getByRole("dialog", { name: "Earn Adventure Coins" }).waitFor();
  };
  const filter = (selector, pseudo = null) =>
    p
      .locator(selector)
      .first()
      .evaluate((el, pseudo) => getComputedStyle(el, pseudo).filter, pseudo);
  const screen = async (name) => {
    await p.waitForLoadState("networkidle");
    for (const width of [820, 375, 1180]) {
      await p.setViewportSize({ width, height: 1050 });
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        name + " overflow at " + width,
      );
      if (process.env.MAP_SCREEN && width !== 1180)
        await p.screenshot({ path: "work/" + name + width + ".png" });
    }
    await p.setViewportSize({ width: 820, height: 1050 });
  };
  await see("Starlands");
  await screen("village");
  await click(/^Nest/);
  await see("Who will move in?");
  await home();
  assert.equal(await filter(".village", "::before"), "none");
  assert.equal(await filter(".paths button"), "none");
  await earn();
  await screen("earn");
  await click(/^Adventure board/);
  await see("Pick any three");
  for (const [title, id] of [
    ["Quests", "quests"],
    ["Missions", "missions"],
  ]) {
    await p.setViewportSize({ width: 375, height: 740 });
    await earn();
    await p
      .getByRole("dialog")
      .getByRole("button", { name: new RegExp("^" + title) })
      .tap();
    await p.waitForFunction((id) => {
      const el = document.getElementById(id);
      return el && el.getBoundingClientRect().top < innerHeight - 60;
    }, id);
  }
  await earn();
  await click(/^Card album/);
  await click("Open daily card");
  await see("1 of 16");
  await screen("album");
  await earn();
  await click("Close");
  const portraitFilter = await filter(".camp-feature .portrait");
  assert.match(portraitFilter, /brightness\(0\./);
  assert.equal(await filter(".camp-grid .portrait"), portraitFilter);
  await home();
  await click("Find the sparkle");
  await see("20 Adventure Coins");
  await click(/Make my bed/);
  await see("27 Adventure Coins");
  await click(/^Shop/);
  await screen("shop");
  assert.equal(await p.locator(".camp-product").count(), 32);
  await click("Preview Boba drink");
  await p.locator('.try-toy [data-motion="hop"] .sketch-art').waitFor();
  await click("Preview Pizza");
  await see("Sophie’s designs");
  await click("Preview Star rocket");
  await p.locator('.try-toy [data-motion="launch"]').waitFor();
  await see("27 Adventure Coins");
  await earn();
  await see("3 left today");
  await click("Close");
  assert.equal(await filter(".camp-product .prop"), "none");
  assert.ok(await button("Buy Fern sofa for 85 coins").isDisabled());
  await click("Buy Bloom lamp for 25 coins");
  await see("2 Adventure Coins");
  await click("Visit treehouse");
  const rug = await button("Moon rug").boundingBox();
  const room = await p.locator(".room-scene").boundingBox();
  assert.ok(rug.width > 2 * rug.height);
  assert.ok(rug.y >= room.y + room.height * 0.6);
  assert.ok(rug.y + rug.height <= room.y + room.height);
  await click("Place Bloom lamp");
  await see("7 Adventure Coins");
  await click("Bloom lamp");
  await p.locator(".evening").waitFor();
  await click("Day");
  const teddy = button("Teddy");
  const pos = await teddy.boundingBox(),
    x = pos.x + pos.width / 2,
    y = pos.y + pos.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + 95, y - 33, { steps: 8 });
  await p.mouse.up();
  await p.waitForFunction(
    (x) =>
      document.querySelector('[aria-label="Teddy"]').getBoundingClientRect().x >
      x + 60,
    pos.x,
  );
  await screen("treehouse");
  await earn();
  await click("Close");
  assert.equal(await filter(".room-scene", "::before"), "none");
  assert.equal(await filter(".room-object .prop"), "none");
  await home();
  await click(/^Board/);
  await screen("board");
  await click("I did it");
  await see("Bonus ready");
  await click("Card album");
  await click("Open bonus card");
  await see("Both cards opened");
  // Simulate an existing family's ready-to-hatch egg in this isolated practice tab.
  await p.evaluate(() => {
    const key = "rising-heroes.practice.v1";
    const db = JSON.parse(sessionStorage.getItem(key));
    if (db.town.camp.warmth !== 0) throw Error("No warmth without a discovery");
    db.town.camp.warmth = 3;
    sessionStorage.setItem(key, JSON.stringify(db));
  });
  await p.reload();
  await click(/^Egg/);
  await earn();
  await click("Close");
  await click("Hatch my egg");
  await screen("buddy");
  await p.getByLabel("Buddy name").fill("Pebbles");
  await click("Save name");
  await see("Pebbles");
  await p.reload();
  await click(/^Treehouse/);
  await click("Pebbles");
  await see("Put away Pebbles");
  assert.ok((await teddy.boundingBox()).x > pos.x + 60);
  await click("Feed or play");
  for (const [i, stage] of ["Hatchling", "Kid", "Adult"].entries()) {
    if (i) {
      await p.evaluate(() => {
        const key = "rising-heroes.practice.v1";
        const db = JSON.parse(sessionStorage.getItem(key));
        db.shift += 86400000;
        sessionStorage.setItem(key, JSON.stringify(db));
      });
      await p.reload();
      await click(/^Buddy/);
    }
    assert.equal(await button("Release to the wild").count(), 0);
    await click("Feed");
    await click(/Apple/);
    await see("crunches the apple");
    await click("Play hide-and-seek");
    for (const choice of ["Chair", "Plant", "Books"]) {
      if (!(await p.locator(".pet-choices").count())) break;
      await click(choice);
    }
    await see("You found Pebbles");
    await p.locator('.pet-art[data-stage="' + stage + '"]').waitFor();
    assert.equal(
      await p.locator('.growth [aria-current="step"]').innerText(),
      stage,
    );
    await screen(stage);
  }
  await click("Release to the wild");
  await click("Keep my buddy");
  await see("Pebbles");
  await click("Release to the wild");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Release to the wild" })
    .tap();
  await see("Pets I’ve met");
  await see("Who will move in?");
  await screen("journal");
  await home();
  await click(/Guardian Grove/);
  await screen("grove");
  assert.equal(await filter(".grove-map"), "none");
  await home();
  await click(/Thinking Wilds/);
  await screen("wild");
  assert.equal(await filter(".wild-map"), "none");
  await p.evaluate(() => {
    const key = "rising-heroes.practice.v1";
    const db = JSON.parse(sessionStorage.getItem(key));
    db.town.camp.coins = 210;
    sessionStorage.setItem(key, JSON.stringify(db));
  });
  await p.reload();
  await click(/^Treehouse/);
  await click(/Build upstairs/);
  await click("Cancel");
  await see("210 Adventure Coins");
  await click(/Build upstairs/);
  await click("Spend 200 coins");
  await see("10 Adventure Coins");
  await click("Move here Teddy");
  await button("Teddy").waitFor();
  await screen("loft");
  await click("Downstairs");
  assert.equal(await button("Teddy").count(), 0);
  await p.reload();
  await click(/^Treehouse/);
  await click("Upstairs");
  await button("Teddy").waitFor();
  await home();
  await p.evaluate(() => {
    const key = "rising-heroes.practice.v1";
    const db = JSON.parse(sessionStorage.getItem(key));
    Object.assign(db.town.camp, {
      coins: 100,
      pet: 16,
      name: "Pine",
      layout: { 16: [24, 65] },
      owned: [2, 3, 9, 16],
    });
    sessionStorage.setItem(key, JSON.stringify(db));
  });
  await p.reload();
  await click(/^Shop/);
  await click("Buy Trail radio for 25 coins");
  await click("Visit treehouse");
  await click("Place Trail radio");
  await click("Trail radio");
  await p.locator('.room-object [data-motion="dance"] .pet-art').waitFor();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await click("Pine");
  assert.equal(
    await p
      .locator(".room-scene .pet-art")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await p.reload();
  await click(/^Treehouse/);
  await button("Trail radio").waitFor();
  await click("Camp shop");
  await click("Refund Trail radio for 25 coins");
  await click("Keep it");
  await click("Refund Trail radio for 25 coins");
  await click("Return for 25 coins");
  await see("90% back until Monday");
  await click("Buy Trail radio for 25 coins");
  await p.reload();
  await click(/^Shop/);
  await click("Refund Trail radio for 23 coins");
  await click("Return for 23 coins");
  await button("Buy Trail radio for 25 coins").waitFor();
  await click("Visit treehouse");
  await button("Pine").waitFor();
  assert.equal(await button("Trail radio").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Camp cards, shop, tap, drag, daily bonus, hatch, persistence and responsive layouts passed.",
  );
} finally {
  await browser?.close();
  server.close();
}
