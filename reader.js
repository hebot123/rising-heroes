// Web Speech does not provide a gender field. Prefer recognized English
// voices, but let the listener override the choice on each device.
const familiar =
  /\b(female|woman|samantha|ava|allison|susan|zoe|nicky|noelle|vicki|victoria|serena|karen|moira|tessa|fiona|kate|stephanie|zira|jenny|aria|michelle|sara|sonia|hazel|natasha|libby|emma|salli|joanna|kimberly)\b/i;
export function englishVoices(voices) {
  return voices.filter((v) => /^en(?:[-_]|$)/i.test(v.lang));
}
function rank(v) {
  const us = /^en[-_]US\b/i.test(v.lang);
  const female = familiar.test(v.name) || /^Google US English$/i.test(v.name);
  const quality = /premium|natural|neural/i.test(v.name)
    ? 3
    : /enhanced/i.test(v.name)
      ? 2
      : 0;
  return (
    (female ? 100 : 0) +
    (us ? 20 : 0) +
    quality * 4 +
    (v.localService ? 2 : 0) +
    (v.default ? 1 : 0)
  );
}
export function chooseVoice(voices, preference) {
  const options = englishVoices(voices);
  return (
    options.find((v) => preference && v.voiceURI === preference) ||
    options.sort((a, b) => rank(b) - rank(a))[0]
  );
}
export function readAloud(engine, text, preference, onError) {
  engine.cancel();
  if (engine.paused) engine.resume();
  const speech = new SpeechSynthesisUtterance(text);
  // Some devices populate this list only after the first user interaction.
  const selected = chooseVoice(engine.getVoices(), preference);
  if (selected) speech.voice = selected;
  speech.lang = selected?.lang || "en-US";
  speech.rate = 0.92;
  speech.onerror = (e) => {
    if (!["canceled", "interrupted"].includes(e.error)) onError();
  };
  engine.speak(speech);
}
