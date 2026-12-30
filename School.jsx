import React, { useState, useEffect } from "react";
import {
  BookOpen,
  ChevronRight,
  Volume2,
  ArrowLeft,
  Undo2,
  Star,
  Check,
} from "lucide-react";
import {
  parseSchool,
  nextPool,
  modes,
  normalizeWord,
  wordPool,
} from "./school.js";
import {
  comebackWords,
  neededWords,
  skillOf,
  stillLearning,
  wordSkill,
} from "./words.js";
import { steps } from "./mastery.js";
import { shortDate } from "./ReportCard.jsx";
import { dateKey } from "./ledger.js";
import { EggFind, RegionCard } from "./Camp.jsx";
import "./school.css";
import { chooseVoice, englishVoices, readAloud } from "./reader.js";

const games = {
  test: ["🎧", "Spelling Test", "Listen to each word and type what you hear."],
  tiles: [
    "🔮",
    "Rune scramble",
    "Tap the scattered letters to rebuild each word.",
  ],
  spell: [
    "🦉",
    "Owl post",
    "Remember the word and spell it to deliver a letter.",
  ],
  meaning: ["🗝️", "Clue keeper", "Use each meaning to unlock the right word."],
};

const daysTo = (list, day) =>
  list.testDay >= day
    ? Math.round((Date.parse(list.testDay) - Date.parse(day)) / 86400000)
    : null;
const countdown = (n) =>
  n === 0 ? "Test today" : n === 1 ? "Test tomorrow" : "Test in " + n + " days";
export function Homework({ s, send, busy, words: tracking }) {
  const list = s.school;
  const [draft, edit] = useState(null);
  const [remove, confirm] = useState(false);
  const words = list?.words || [];
  const review =
    list?.review.map(
      ({ index, mode }) => words[index].word + " (" + games[mode][1] + ")",
    ) || [];
  function start(fresh) {
    const entries = fresh ? [] : words;
    edit({
      editing: !!list && !fresh,
      previous: list?.id ?? null,
      title: fresh ? "" : list?.title || "",
      testDay: fresh ? "" : list?.testDay || "",
      spelling: entries
        .filter((x) => x.spelling)
        .map((x) => x.word)
        .join("\n"),
      vocabulary: entries
        .filter((x) => x.vocab)
        .map((x) => x.word + (x.meaning ? " = " + x.meaning : ""))
        .join("\n"),
    });
    confirm(false);
  }
  function update(e) {
    edit({ ...draft, [e.target.name]: e.target.value });
  }
  let parsed, problem;
  if (draft)
    try {
      parsed = parseSchool(draft);
    } catch (e) {
      problem = e.message;
    }
  return (
    <section className="school-admin">
      <h2>
        <BookOpen /> Homework
      </h2>
      <p>
        Turn school words into Word Quest games in Base Camp. Only your family
        can see the list and practice details.
      </p>
      {list && (
        <div className="school-info">
          <b>{list.title}</b> · {words.length} words
          <p>
            {modes
              .map((m) => {
                const pool = wordPool(list, m);
                return pool.length
                  ? games[m][1] +
                      " " +
                      pool.filter((i) => list.played[m]?.[i]).length +
                      "/" +
                      pool.length
                  : null;
              })
              .filter(Boolean)
              .join(" · ")}{" "}
            practiced
          </p>
          {list.lastTest && (
            <p>
              <b>Last spelling test · {list.lastTest.day}</b>
              <br />
              {list.lastTest.first} of {list.lastTest.count} right on the first
              try
              {list.lastTest.missed.length
                ? " · Missed " + list.lastTest.missed.join(", ")
                : " · Perfect!"}
            </p>
          )}
          <details>
            <summary>Practice by word</summary>
            {words.map(({ word }, i) => (
              <p key={i}>
                <b>{word}</b> ·{" "}
                {modes
                  .filter((m) => list.played[m]?.[i])
                  .map((m) => games[m][1] + " × " + list.played[m][i])
                  .join(", ") || "Not practiced yet"}
              </p>
            ))}
          </details>
          {review.length > 0 && <p>Practice again · {review.join(", ")}</p>}
        </div>
      )}
      {!draft && !remove && (
        <div className="school-buttons">
          <button className="primary" onClick={() => start(false)}>
            {list ? "Edit words" : "Add school words"}
          </button>
          {list && (
            <>
              <button onClick={() => start(true)}>New list</button>
              <button onClick={() => confirm(true)}>Remove list</button>
            </>
          )}
        </div>
      )}
      {remove && (
        <>
          <p>
            Remove this list and its practice progress? Earned rewards
            {tracking ? " and mastered words" : ""} stay.
          </p>
          <div className="school-buttons">
            <button
              disabled={busy}
              onClick={() =>
                send(
                  { type: "setSchool", clear: true, previous: list.id },
                  null,
                  "School words removed.",
                )
              }
            >
              Yes, remove list
            </button>
            <button onClick={() => confirm(false)}>Cancel</button>
          </div>
        </>
      )}
      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (parsed && !busy)
              send(
                { type: "setSchool", ...draft },
                null,
                "Word Quest is ready in Base Camp!",
              );
          }}
        >
          <label>
            List name (optional)
            <input
              name="title"
              value={draft.title}
              onChange={update}
              placeholder="Week 1 · Forest explorers"
              maxLength={50}
            />
          </label>
          {tracking && (
            <label>
              School test day (optional)
              <input
                type="date"
                name="testDay"
                value={draft.testDay}
                onChange={update}
              />
            </label>
          )}
          <div className="school-fields">
            <label>
              Spelling words<small>One per line or separated by commas.</small>
              <textarea
                rows={6}
                name="spelling"
                placeholder={"forest\nbranch\njourney"}
                value={draft.spelling}
                onChange={update}
              />
            </label>
            <label>
              Vocabulary words<small>One per line. Use word = meaning.</small>
              <textarea
                rows={6}
                name="vocabulary"
                placeholder={
                  "habitat = the place where a plant or animal lives\nexplore = to travel to learn about a place"
                }
                value={draft.vocabulary}
                onChange={update}
              />
            </label>
          </div>
          <small>
            Use either box or both. All words go into spelling games. Add
            meanings for Clue keeper. The audio test uses the spelling box, or
            all words if that box is empty. Up to 60 different words.
          </small>
          {parsed ? (
            <strong role="status">
              {parsed.words.length} words ·{" "}
              {parsed.words.filter((x) => x.meaning).length} meanings
            </strong>
          ) : (
            <span role="status">{problem}</span>
          )}
          {list && (
            <small>
              {draft.editing
                ? "Saving ends the current round. Practice counts stay for unchanged words."
                : tracking
                  ? "Saving replaces this list. Word mastery is kept, and unfinished words can come back for a check."
                  : "Saving replaces this list and starts practice progress over."}{" "}
              Earned rewards stay.
            </small>
          )}
          <div className="school-buttons">
            <button className="primary" disabled={busy || !parsed}>
              Save school words
            </button>
            <button type="button" onClick={() => edit(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
export function SchoolLink({ s, nav }) {
  const list = s.school;
  if (!list) return null;
  return (
    <button className="school-link" onClick={() => nav("Word Quest")}>
      <BookOpen />
      <span>
        <b>Word Quest</b>
        <small>
          {list.title} ·{" "}
          {list.round
            ? "Resume " + games[list.round.mode][1]
            : list.words.length + " words"}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
}

const readerKey = "rising-heroes.reader.v1";
const voice = window.SpeechSynthesisUtterance && window.speechSynthesis;
function ReaderSettings({ preference, select }) {
  const [voices, setVoices] = useState([]);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const refresh = () => setVoices(englishVoices(voice.getVoices()));
    refresh();
    voice.addEventListener("voiceschanged", refresh);
    return () => {
      voice.removeEventListener("voiceschanged", refresh);
      voice.cancel();
    };
  }, []);
  const auto = chooseVoice(voices);
  const selected = chooseVoice(voices, preference);
  return (
    <details className="reader-settings">
      <summary>
        <Volume2 size={18} /> Reading voice
      </summary>
      <label>
        English voice on this device
        <select
          value={selected?.voiceURI === preference ? preference : ""}
          onChange={(e) => {
            const name = e.target.value;
            voice.cancel();
            select(name);
            fail(false);
            try {
              localStorage.setItem(readerKey, name);
            } catch {}
          }}
        >
          <option value="">Automatic · {auto?.name || "Device default"}</option>
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} · {v.lang}
              {v.localService ? "" : " · Online"}
            </option>
          ))}
        </select>
      </label>
      <small>
        Automatic prefers a female English voice when available.{" "}
        {selected && !selected.localService
          ? "This voice may send words to your device’s speech provider."
          : ""}
      </small>
      <button
        type="button"
        onClick={() => {
          fail(false);
          readAloud(
            voice,
            "Welcome to Word Quest. Your practice word is adventure.",
            preference,
            () => fail(true),
          );
        }}
      >
        <Volume2 size={17} /> Preview voice
      </button>
      {failed && <p role="alert">Try a different English voice.</p>}
    </details>
  );
}

// Counts only. Listing the words here would give away the test.
function WordProgress({ s, list, day, busy, start }) {
  const pool = wordPool(list, "test");
  const skills = pool.map((i) => wordSkill(s, list.words[i], "spell", day));
  const at = (n) => skills.filter((x) => x.step === n).length;
  const need = neededWords(s, list, pool, "test", day).length;
  const fresh = skills.every((x) => !x.step && !x.missed);
  const next = skills
    .map((x) => x.next)
    .filter(Boolean)
    .sort()[0];
  return (
    <section className="word-progress">
      <h2>
        {skills.filter((x) => x.ready).length} of {pool.length} words ready
      </h2>
      <p>
        {steps
          .map(
            (name, n) =>
              at(n) && at(n) + " " + (n ? name.toLowerCase() : "to learn"),
          )
          .filter(Boolean)
          .join(" · ")}
      </p>
      {fresh ? (
        <p>
          Start with the Spelling Test. Words you already know are mastered
          right away, so you can skip practicing them.
        </p>
      ) : need > 0 ? (
        <p>Practice the tricky ones, then check them.</p>
      ) : next ? (
        <p>You’re ready! The next check opens {shortDate(next)}.</p>
      ) : (
        <p>🏅 You mastered every word! Play any game just for fun.</p>
      )}
      <div className="school-buttons">
        {need > 0 && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => start("test", { focus: true })}
          >
            {fresh ? "Take the Spelling Test" : "Check my words"} · {need}
          </button>
        )}
        {["test", "meaning"].map((mode) => {
          const n = comebackWords(s, skillOf(mode), day).length;
          return n ? (
            <button
              key={mode}
              disabled={busy}
              onClick={() => start(mode, { comeback: true })}
            >
              Comeback words · {mode === "test" ? "Spelling" : "Meanings"} · {n}
            </button>
          ) : null;
        })}
      </div>
    </section>
  );
}
function WordNews({ result }) {
  return (
    <>
      {[3, 2, 1].map((step) => {
        const words = result.moved.filter((x) => x.step === step);
        return words.length ? (
          <p key={step}>
            <b>
              {step === 3 ? "🏅 " : ""}
              {steps[step]}:
            </b>{" "}
            {words.map((x) => x.word).join(", ")}
          </p>
        ) : null;
      })}
    </>
  );
}
export function WordQuest({ s, now, send, busy, nav, words: tracking }) {
  const [preference, select] = useState(() => {
    try {
      return localStorage.getItem(readerKey) || "";
    } catch {
      return "";
    }
  });
  const list = s.school;
  const back = (
    <button onClick={() => nav("Today")}>
      <ArrowLeft size={18} /> Base Camp
    </button>
  );
  if (!list)
    return (
      <>
        {back}
        <p>Ask a parent to add school words in Homework.</p>
      </>
    );
  const { round: r, result } = list;
  const day = dateKey(s, now),
    left = daysTo(list, day);
  const start = (mode, options) =>
    send({ type: "wordStart", list: list.id, mode, ...options }, "Word Quest");
  return (
    <div className="word-quest">
      <div className="word-tools">
        {back}
        {voice && <ReaderSettings {...{ preference, select }} />}
      </div>
      <div className="word-banner">
        <small>
          {list.title}
          {left !== null && " · " + countdown(left)}
        </small>
        <h1>Word Quest</h1>
        {r ? (
          <div
            className="word-path"
            aria-label={"Word " + (r.step + 1) + " of " + r.cards.length}
          >
            {r.cards.length > 5 ? (
              <progress
                aria-label="Test progress"
                value={r.step + Number(!!r.cards[r.step].solved)}
                max={r.cards.length}
              />
            ) : (
              r.cards.map((c, i) => (
                <span
                  key={i}
                  className={c.solved ? "won" : i === r.step ? "here" : ""}
                >
                  {c.solved ? <Star fill="currentColor" size={21} /> : i + 1}
                </span>
              ))
            )}
          </div>
        ) : (
          <p>
            {s.wordRewardDay === dateKey(s, now)
              ? "Today’s 3 stars earned! Play again for practice."
              : "Finish a round for 3 stars and credit for today’s puzzle."}
          </p>
        )}
      </div>
      {r ? (
        <Question
          preference={preference}
          key={r.id + "-" + r.step}
          {...{ list, r, send, busy }}
        />
      ) : (
        <>
          {result && (
            <section className="school-result">
              <h2>🏆 {games[result.mode][1]} complete!</h2>
              <p>
                {result.first} of {result.count} right on the first try
                {result.earned ? " · +" + result.earned + " stars" : ""}
              </p>
              {result.moved && <WordNews result={result} />}
              <EggFind {...{ s, result, nav }} />
              <RegionCard {...{ s, now, send, busy }} region={1} />
            </section>
          )}
          {tracking && <WordProgress {...{ s, list, day, busy, start }} />}
          {list.review.length > 0 && (
            <div className="school-buttons word-tricky">
              {modes.map((mode) => {
                // "Check my words" already covers missed test words.
                if (tracking && mode === "test") return null;
                const n = list.review.filter(
                  (miss) => miss.mode === mode,
                ).length;
                return n ? (
                  <button
                    key={mode}
                    className="primary"
                    disabled={busy}
                    onClick={() => start(mode, { review: true })}
                  >
                    Practice tricky words · {games[mode][1]} · {n}
                  </button>
                ) : null;
              })}
            </div>
          )}
          <div className="wild-games">
            {modes.map((mode) => {
              const pool = wordPool(list, mode);
              if (!pool.length) return null;
              const [icon, name, desc] = games[mode];
              return (
                <button key={mode} disabled={busy} onClick={() => start(mode)}>
                  <span>{icon}</span>
                  <b>{name}</b>
                  <small>{desc}</small>
                  <strong>
                    {mode === "test" ? (
                      "Full test · " +
                      pool.length +
                      (pool.length === 1 ? " word" : " words")
                    ) : (
                      <>
                        {pool.filter((i) => list.played[mode]?.[i]).length}/
                        {pool.length} practiced · Play{" "}
                        {Math.min(
                          5,
                          nextPool(
                            list,
                            mode,
                            tracking
                              ? stillLearning(s, list, pool, mode, day)
                              : pool,
                          ).length,
                        )}
                      </>
                    )}
                  </strong>
                </button>
              );
            })}
          </div>
          <p>
            Practice up to five words at a time. The test uses your whole
            spelling list.
            {tracking &&
              " A word moves up when you get it right first time in the Spelling Test or Clue keeper. Each newly mastered word earns 1 star, up to 5 a round. Practice shows you the word, so check it again on another day."}
          </p>
        </>
      )}
    </div>
  );
}
function Question({ list, r, send, busy, preference }) {
  const { step, mode } = r;
  const card = r.cards[step],
    { tiles, choices, solved, misses } = card;
  const words = r.words || list.words;
  const { word, meaning } = words[card.index];
  const [draft, type] = useState(""),
    [picked, pick] = useState([]),
    [peek, show] = useState(false),
    [silent, mute] = useState(false);
  const [leaving, leave] = useState(false);
  const [studying, study] = useState(mode === "spell" && !solved && !misses);
  const test = mode === "test";
  const [heard, hear] = useState(false);
  const input = React.useRef(null);
  useEffect(() => () => voice?.cancel(), [voice]);
  function speak() {
    mute(false);
    readAloud(voice, word, preference, () => mute(true));
    hear(true);
    if (test) input.current?.focus();
  }
  const action = { target: r.id, step, list: list.id };
  let n = 0;
  const built = tiles
    ? Array.from(normalizeWord(word))
        .map((c) => (/[' -]/.test(c) ? c : (tiles[picked[n++]] ?? "_")))
        .join("")
    : "";
  const value = tiles ? built : draft;
  const multiple = choices?.length > 1;
  const ready = tiles
    ? picked.length === tiles.length
    : value.trim() && (!test || heard);
  function check(e) {
    e.preventDefault();
    if (!ready || busy || solved) return;
    show(false);
    send({ ...action, type: "wordCheck", value });
  }
  const [icon, name] = games[mode];
  return (
    <section className="word-card">
      <h2>
        {icon} {name}
      </h2>
      <small>
        Word {step + 1} of {r.cards.length}
      </small>
      {solved ? (
        <>
          <div className="word-answer">{word}</div>
          {meaning && <p>{meaning}</p>}
          <div className="wild-correct">
            <strong>
              <Check /> {card.step ? steps[card.step] + "!" : "Correct!"}
            </strong>
            <button
              disabled={busy}
              className="primary"
              onClick={() =>
                send({ ...action, type: "wordNext" }, "Word Quest")
              }
            >
              {step + 1 === r.cards.length ? "Submit" : "Next"} <ChevronRight />
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={check}>
          <p>
            {test
              ? "Tap the speaker, then type the word."
              : mode === "meaning"
                ? meaning
                : studying
                  ? "Study the word before the owl flies away."
                  : tiles
                    ? "Put the letters in order."
                    : "Spell the word from memory."}
          </p>
          {!test && mode !== "meaning" && meaning && (
            <small>Clue · {meaning}</small>
          )}
          {(studying || peek) && <div className="word-answer">{word}</div>}
          {mode !== "meaning" && (
            <div className="school-buttons">
              {voice && (
                <button
                  className={test ? "word-speaker" : ""}
                  type="button"
                  onClick={speak}
                >
                  <Volume2 size={test ? 34 : 18} />{" "}
                  {test && heard ? "Hear again" : "Hear word"}
                </button>
              )}
              {(!voice || silent) && (
                <p role="alert">
                  Audio is unavailable. Check your device’s English voice
                  settings or try Owl post.
                </p>
              )}
              {!studying && !test && (
                <button type="button" onClick={() => show(!peek)}>
                  {peek ? "Hide word" : "Peek"}
                </button>
              )}
            </div>
          )}
          {studying ? (
            <button
              type="button"
              className="primary"
              onClick={() => study(false)}
            >
              Hide and spell
            </button>
          ) : (
            <>
              {tiles ? (
                <>
                  <div className="word-built" aria-live="polite">
                    {built}
                  </div>
                  <div className="rune-tiles">
                    {tiles.map((letter, i) => (
                      <button
                        key={i}
                        type="button"
                        disabled={busy || picked.includes(i)}
                        onClick={() => pick([...picked, i])}
                      >
                        {letter}
                      </button>
                    ))}
                  </div>
                  <div className="school-buttons">
                    <button
                      type="button"
                      disabled={!picked.length || busy}
                      onClick={() => pick(picked.slice(0, -1))}
                    >
                      <Undo2 size={17} />
                      Undo
                    </button>
                    <button
                      type="button"
                      disabled={!picked.length || busy}
                      onClick={() => pick([])}
                    >
                      Clear
                    </button>
                  </div>
                </>
              ) : multiple ? (
                <div className="word-options">
                  {choices.map((i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={busy}
                      aria-pressed={draft === words[i].word}
                      onClick={() => type(words[i].word)}
                    >
                      {words[i].word}
                    </button>
                  ))}
                </div>
              ) : (
                <label>
                  {mode === "meaning"
                    ? "Which word fits this clue?"
                    : "Your spelling"}
                  <input
                    ref={input}
                    value={draft}
                    maxLength={64}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={busy}
                    onChange={(e) => type(e.target.value)}
                  />
                </label>
              )}
              {!!misses && (
                <p key={misses} className="grove-retry" role="status">
                  Try again!{" "}
                  {test
                    ? "Tap Hear again for another listen."
                    : misses > 1
                      ? "Look for “" + word + "”."
                      : "It starts with " + word[0] + "."}
                </p>
              )}
              {test && misses >= 2 && (
                <button type="button" onClick={() => show(!peek)}>
                  {peek ? "Hide spelling" : "Show spelling for practice"}
                </button>
              )}
              <button className="primary" disabled={!ready || busy}>
                Check answer
              </button>
            </>
          )}
        </form>
      )}
      <div className="school-buttons">
        {leaving ? (
          <>
            <p>End this round? Finished words still count.</p>
            <button
              disabled={busy}
              onClick={() =>
                send({ ...action, type: "wordStop" }, "Word Quest")
              }
            >
              End round
            </button>
            <button onClick={() => leave(false)}>Keep playing</button>
          </>
        ) : (
          <button className="plain" disabled={busy} onClick={() => leave(true)}>
            Change game
          </button>
        )}
      </div>
    </section>
  );
}
