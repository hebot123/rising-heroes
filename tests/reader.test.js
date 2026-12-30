import test from "node:test";
import assert from "node:assert/strict";
import { chooseVoice, readAloud } from "../reader.js";
const voice = (name, lang = "en-US") => ({
  name,
  voiceURI: name,
  lang,
  localService: true,
});
const voices = [
  voice("Daniel"),
  voice("Samantha"),
  voice("Ava (Premium)"),
  voice("Karen", "en-AU"),
  voice("Zoe", "fr-FR"),
];
test("English reader prioritizes high-quality female voices and honors saved choices", () => {
  assert.equal(chooseVoice(voices).name, "Ava (Premium)");
  assert.equal(chooseVoice(voices, "Karen").lang, "en-AU");
  assert.equal(chooseVoice(voices, "Missing").name, "Ava (Premium)");
  assert.equal(chooseVoice([voices[0], voices[3]]).name, "Karen");
  assert.equal(chooseVoice([voices[4]]), undefined);
});
test("Speech rechecks late-loading voices on every tap and reads only the supplied text", (t) => {
  const played = [];
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  t.after(() => delete globalThis.SpeechSynthesisUtterance);
  const engine = {
    cancel() {},
    getVoices: () => (played.length ? voices : []),
    speak: (u) => played.push(u),
  };
  for (let i = 0; i < 2; i++) readAloud(engine, "valley", "", () => {});
  assert.equal(played[0].lang, "en-US");
  assert.equal(played[1].voice, voices[2]);
  assert.equal(played[1].text, "valley");
});
