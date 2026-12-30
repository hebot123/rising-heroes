import { chromium } from "playwright";
import express from "express";
import { once } from "node:events";
import assert from "node:assert/strict";
const app = express()
  .use("/rising-heroes", express.static("pages-dist"))
  .listen(0, "127.0.0.1");
await once(app, "listening");
const url =
  process.env.PAGES_URL ||
  "http://127.0.0.1:" + app.address().port + "/rising-heroes/";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  viewport: { width: 820, height: 1080 },
  hasTouch: true,
});
p.setDefaultTimeout(6500);
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e.message);
});
const btn = (name) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).first();
const click = (name) => btn(name).tap();
const town = () =>
  p.evaluate(
    () => JSON.parse(sessionStorage.getItem("rising-heroes.practice.v1")).town,
  );
const current = async (i) => {
  await p
    .getByText("Word " + (i + 1) + " of ", { exact: false })
    .first()
    .waitFor();
  const { words, round } = (await town()).school;
  return words[round.cards[round.step].index].word;
};
const fit = async () =>
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "No overflow",
  );
const shot = async (name) => {
  if (process.env.SCHOOL_SHOT)
    await p.screenshot({ path: "work/" + name + ".png" });
};
try {
  await p.goto(url);
  await click("Parents");
  await click("Add school words");
  await p.locator('[name="title"]').fill("Week 1 · A walk in the forest");
  await p.locator('[name="spelling"]').fill("forest, valley, can't");
  await p
    .locator('[name="vocabulary"]')
    .fill("forest = a place full of trees\nvalley = low land between hills");
  await fit();
  await shot("homework");
  await click("Save school words");
  await btn("Edit words").waitFor();
  await click("Exit");
  await click(/Word Quest/);
  await fit();
  await shot("quests");
  const settings = p.locator(".reader-settings summary");
  await settings.tap();
  await p.locator(".reader-settings select").waitFor();
  await click("Preview voice");
  await fit();
  await settings.tap();
  await click(/Rune scramble/);
  await p.locator(".rune-tiles").waitFor();
  await shot("tiles");
  await click("Base Camp");
  await click("Guardian Grove");
  await click("Game room");
  await click(/Word Quest/);
  await p.locator(".rune-tiles").waitFor();
  const wallet = (await town()).wallet;
  for (let i = 0; i < 3; i++) {
    const word = await current(i);
    for (const c of word.replace("'", ""))
      await p
        .locator(".rune-tiles button:enabled")
        .filter({ hasText: c })
        .first()
        .tap();
    await click("Check answer");
    await click(i === 2 ? "Submit" : "Next");
  }
  await btn(/Clue keeper/).waitFor();
  assert.equal((await town()).school.result.earned, 3);
  await p.setViewportSize({ width: 375, height: 812 });
  await click(/Clue keeper/);
  await p.locator(".word-options").waitFor();
  await fit();
  await shot("meaning");
  for (let i = 0; i < 2; i++) {
    const word = await current(i);
    if (!i) {
      await click(word === "valley" ? "forest" : "valley");
      await click("Check answer");
      await p.locator(".grove-retry").waitFor();
    }
    await click(word);
    await click("Check answer");
    await click(i ? "Submit" : "Next");
  }
  await btn(/Practice tricky words/).waitFor();
  await click(/Owl post/);
  for (let i = 0; i < 3; i++) {
    await click("Hide and spell");
    await p.locator(".word-card input").fill(await current(i));
    await click("Check answer");
    await click(i === 2 ? "Submit" : "Next");
  }
  await btn(/Rune scramble/).waitFor();
  assert.equal((await town()).school.result.earned, 0);
  assert.equal((await town()).wallet, wallet);
  await p.evaluate(() => {
    window.testAudio = [];
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (u) => {
      window.testAudio.push(u.text);
      speak(u);
    };
  });
  await click(/Spelling Test/);
  for (let i = 0; i < 3; i++) {
    const word = await current(i);
    assert.ok(!(await p.locator(".word-card").innerText()).includes(word));
    await click("Hear word");
    await click("Hear again");
    assert.deepEqual(await p.evaluate(() => window.testAudio.slice(-2)), [
      word,
      word,
    ]);
    if (!i) {
      await shot("audio-test");
      await p.locator(".word-card input").fill("mistake");
      await click("Check answer");
      await p.locator(".grove-retry").waitFor();
      assert.equal(await p.locator(".word-answer").count(), 0);
    }
    await p.locator(".word-card input").fill(word);
    await click("Check answer");
    await click(i === 2 ? "Submit" : "Next");
  }
  await btn(/Practice tricky words · Spelling Test/).waitFor();
  assert.equal((await town()).school.lastTest.first, 2);
  await p.reload();
  await click("Thinking Wilds");
  await click("Game room");
  await click(/Word Quest/);
  await fit();
  await click("Parents");
  await click("Edit words");
  await fit();
  assert.equal(
    await p.locator('[name="spelling"]').inputValue(),
    "forest\nvalley\ncan't",
  );
  await click("Cancel");
  await click("Remove list");
  await click("Yes, remove list");
  await click("Exit");
  assert.equal(await p.locator(".school-link").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "School words, game rooms, 3 games, audio test, review, save and removal passed",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-750));
  throw e;
} finally {
  await b.close();
  app.close();
}
