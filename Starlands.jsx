import { WeeklyChallenge } from "./WeeklyChallenge.jsx";
import { SkillLinks } from "./SkillLinks.jsx";
import { pausedFight, groveBoss, lives } from "./camp.js";
import { RegionCard, EggFind, Lifeline } from "./Camp.jsx";
import { petName } from "./camp.js";
import { MathScene, VisualClue } from "./MathScene";
import React, { useState, useEffect } from "react";
import {
  bosses,
  tiers,
  kit,
  levels,
  badgeName,
  thresholds,
  canFight,
  cleared,
  progress,
  passMark,
} from "./heroes";
import { Wilds, WildReport } from "./Wilds";
import { games } from "./puzzles";
import { Compass } from "lucide-react";
import { stars, dateKey } from "./ledger";
import {
  MathMastery,
  ReportCard,
  masteredCount,
  shortDate,
} from "./ReportCard";
import { gaps, skill, skillsOf, tracked } from "./mastery";
import { trails } from "./grade3";
import {
  RotateCcw,
  Shield,
  Trees,
  Trophy,
  Map as MapIcon,
  ChevronRight,
  Check,
  LockKeyhole,
} from "lucide-react";
const pals = ["🐰", "🦊", "🐼", "🐯", "🦉", "🐉"];
export function Paths({ nav, s }) {
  const level = kit(s, stars(s)).level;
  return (
    <div className="paths">
      <button onClick={() => nav("Hero")}>
        <Shield /> My hero · Lv {level}
      </button>
      <button onClick={() => nav("Arena")}>
        <Trees /> Guardian Grove
      </button>
      <button className="wild-link" onClick={() => nav("Wilds")}>
        <Compass /> Thinking Wilds
      </button>
      <button onClick={() => nav("Guild")}>
        <Trophy /> Weekly Challenge
      </button>
    </div>
  );
}
function Hero(props) {
  const { s, open, send, nav } = props;
  const score = stars(s),
    { level, items, companions } = kit(s, score);
  return (
    <div className="columns">
      <section>
        <div className="story">
          <span>{pals[s.profile?.avatar || 0]}</span>
          <h2>{s.profile?.name || "Young hero"}</h2>
          <p>
            Level {level} · {levels[level - 1]}
          </p>
          {s.gear} {s.pet}
          <div className="track">
            <div
              style={{
                width:
                  level === 10
                    ? "100%"
                    : (100 * (score - thresholds[level - 1])) /
                        (thresholds[level] - thresholds[level - 1]) +
                      "%",
              }}
            />
          </div>
          <p>
            ⭐ {score}{" "}
            {level < 10
              ? " / " + thresholds[level] + " to level " + (level + 1)
              : " · Highest level"}
          </p>
          <button
            onClick={() =>
              open(s.profile ? "Explorer profile" : "Create my explorer")
            }
          >
            {s.profile ? "My story & missions" : "Create my hero"}
          </button>
        </div>
        {s.camp?.pet && (
          <button className="stretch" onClick={() => nav("Mystery egg")}>
            Visit my pet · {petName(s.camp)}
          </button>
        )}
        {props.mastery && <MathMastery {...props} />}
        <SkillLinks {...props} />
      </section>
      <section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.target);
            send(
              {
                type: "equip",
                gear: f.get("gear"),
                pet: f.get("pet"),
                showcase: f.getAll("show"),
              },
              null,
              "Hero updated!",
            );
          }}
        >
          <h2>My equipment</h2>
          <label>
            Adventure companion
            <select name="pet" defaultValue={s.pet}>
              {companions.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Equipment
            <select name="gear" defaultValue={s.gear}>
              {items.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <small>
            {!s.starter ? "Choose a starter companion. " : ""}Level up to unlock
            more. Boss victories give special gear.
          </small>
          <h2>Trophy collection</h2>
          <small>Choose up to five badges for your friends to see.</small>
          {s.badges.map((k) => (
            <label className="pick" key={k}>
              <input
                type="checkbox"
                name="show"
                value={k}
                defaultChecked={s.showcase?.includes(k)}
              />{" "}
              🏅 {badgeName(k)}
            </label>
          ))}
          <button className="primary">Save my gear</button>
        </form>
      </section>
    </div>
  );
}
function Replay({ s, g, send, open, busy, retry = false }) {
  const round = retry ? s.result : s.fight;
  const { kind, table, team, stage } = round;
  if (round.proof) return null;
  if (!table && !team && kind !== 7 && (stage || 5) > progress(s, kind) + 1)
    return null;
  if (!canFight(s, kind, s.tier || 0)) return null;
  if (
    team &&
    !g?.teams.some(
      (t) =>
        t.id === team &&
        t.members.some((m) => m.id === g.id && m.status === "ready"),
    )
  )
    return null;
  const action = {
    type: "startFight",
    kind,
    table,
    team,
    stage,
    timed: retry ? round.seconds != null : round.timed,
  };
  return (
    <button
      disabled={busy}
      onClick={() =>
        s.fight ? open("Start over?", action) : send(action, "Battle")
      }
    >
      <RotateCcw size={19} aria-hidden="true" />
      {retry ? "Try again" : "Restart challenge"}
    </button>
  );
}
function FractionPicture({ question }) {
  const strip = question.match(
    /^A strip has (\d+) equal parts\. You color (\d+)/,
  );
  const line = question.match(
    /^From 0 to 1 there are (\d+) equal jumps\. Where do you land after (\d+)/,
  );
  if (!strip && !line) return null;
  const [, d, n] = (strip || line).map(Number);
  const step = 280 / d;
  return (
    <svg className="fraction-picture" aria-hidden="true" viewBox="0 0 320 72">
      {strip ? (
        Array.from({ length: d }, (_, i) => (
          <rect
            key={i}
            x={20 + step * i}
            y={8}
            width={step}
            height={42}
            fill={i < n ? "#71d7ba" : "#faf9ff"}
            stroke="#353057"
          />
        ))
      ) : (
        <>
          <path d="M20 31H300" stroke="#353057" />
          {Array.from({ length: d + 1 }, (_, i) => (
            <path
              key={i}
              d={"M" + (20 + i * step) + " 23v16"}
              stroke="#353057"
            />
          ))}
          {Array.from({ length: n }, (_, i) => (
            <path
              key={i}
              d={
                "M" +
                (20 + i * step) +
                " 28q" +
                step / 2 +
                " -39 " +
                step +
                " 0"
              }
              stroke="#7950c9"
              fill="none"
            />
          ))}
          <circle cx={20 + step * n} cy="31" r="6" fill="#7950c9" />
          <text x="20" y="61" textAnchor="middle">
            0
          </text>
          <text x="300" y="61" textAnchor="middle">
            1
          </text>
        </>
      )}
    </svg>
  );
}
function explain(card, why) {
  // Use the same grouping as the picture, including in older saved rounds.
  const match = card.q.match(/^(\d+) × (\d+)$/);
  if (!match) return why;
  const [, rows, each] = match;
  return rows + " groups of " + each + " make " + rows * each + ".";
}
function GroveAnswer({ camp, f, index, previous, send, busy, advance }) {
  const card = f.cards[index];
  const feedback = f.feedback?.index === index ? f.feedback : null;
  const solved = feedback?.correct;
  const paused = pausedFight(f);
  const [draft, change] = useState(null);
  const value = solved ? feedback.value : (draft ?? "");
  const last = index === f.cards.length - 1;
  const check = (e) => {
    e.preventDefault();
    if (!value || busy || solved || paused) return;
    send({
      type: "checkFight",
      target: f.id,
      index,
      value: card.options ? value : String(Number(value)),
      previous: f.first ? undefined : previous,
    });
  };
  const number = React.useRef(null);
  useEffect(() => {
    if (!feedback || solved) return;
    change(null);
    number.current?.focus({ preventScroll: true });
  }, [feedback?.tries, solved]);
  return (
    <>
      <form onSubmit={check} className="grove-answer">
        {card.options ? (
          <div className="choices">
            {card.options.map((x) => (
              <button
                type="button"
                key={x}
                disabled={busy || solved}
                aria-pressed={value === x}
                onClick={() => change(x)}
              >
                {x}
              </button>
            ))}
          </div>
        ) : (
          <>
            <input
              ref={number}
              aria-label="Answer"
              placeholder="?"
              value={value}
              inputMode="numeric"
              readOnly={solved || busy}
              onChange={(e) =>
                change(e.target.value.replace(/\D/g, "").slice(0, 5))
              }
            />
            {!solved && (
              <div className="keys">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, "⌫", 0].map((x) => (
                  <button
                    type="button"
                    key={x}
                    disabled={busy}
                    onClick={() =>
                      change(
                        x === "⌫"
                          ? value.slice(0, -1)
                          : (value + x).slice(0, 5),
                      )
                    }
                  >
                    {x}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={!value || busy || paused}
                  onClick={() => change("")}
                >
                  Clear
                </button>
              </div>
            )}
          </>
        )}
        {!!feedback && !solved && (
          <div className="grove-retry" role="status">
            <strong>
              {paused
                ? "Boss paused!"
                : feedback.saved
                  ? "One more try!"
                  : "Try again!"}
            </strong>{" "}
            {feedback.help ? (
              <span>
                {explain(card, feedback.why)} Try <b>{feedback.help}</b>.
              </span>
            ) : (
              "Take another look at the question."
            )}
          </div>
        )}
        {feedback && !solved && groveBoss(f) && (
          <Lifeline
            c={camp}
            {...{ send, busy }}
            region="fight"
            target={f.id}
            step={index}
            saved={feedback.saved}
          />
        )}
        {!solved && (
          <button className="primary" disabled={!value || busy || paused}>
            Check answer
          </button>
        )}
      </form>
      {solved && (
        <div className="wild-correct">
          <div role="status">
            <strong>
              <Check size={21} />
              Correct!
            </strong>
            {explain(card, feedback.why)}
          </div>
          <button
            className="primary"
            autoFocus
            disabled={busy}
            onClick={advance}
          >
            {last ? "Submit" : "Next"} <ChevronRight size={19} />
          </button>
        </div>
      )}
    </>
  );
}
function Fight(props) {
  const { s, send, busy } = props;
  const f = s.fight,
    b = bosses[f.kind],
    store = "rh.round." + f.id;
  const [answers, setAnswers] = useState(() =>
    JSON.parse(sessionStorage.getItem(store) || "[]"),
  );
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (f.timed) {
      const t = setInterval(
        () => setTime(Math.max(0, Math.round((Date.now() - f.started) / 1000))),
        1000,
      );
      return () => clearInterval(t);
    }
  }, []);
  const index = Math.max(answers.length, f.feedback?.index ?? 0);
  const q = f.cards[index];
  const solved = f.feedback?.index === index && f.feedback.correct;
  function advance() {
    if (index >= f.cards.length - 1) {
      send(
        {
          type: "finishFight",
          target: f.id,
          answers: f.first ? undefined : answers,
        },
        "Results",
      );
      return;
    }
    sessionStorage.setItem(store, JSON.stringify(f.first));
    setAnswers(f.first);
    window.scrollTo(0, 0);
  }
  return (
    <section className="battle">
      <div className="beast" key={index}>
        {f.stage ? "🏕️" : b[0]}
      </div>
      <h2>{f.stage ? trails[f.kind][f.stage + 1] : b[1]}</h2>
      <p>
        {f.stage
          ? f.proof
            ? "Prove it · 9 of 10 on the first try"
            : (f.check ? "Mastery check" : "Stop " + f.stage) +
              " · 4 correct to pass"
          : f.team
            ? "Team boss · 10 correct to win"
            : f.table
              ? "Table " + f.table + " · 11 correct to win"
              : "20 correct to win"}{" "}
        {f.timed && " · " + time + "s"}
      </p>
      <div className="track">
        <div
          style={{
            width: (100 * (index + Number(!!solved))) / f.cards.length + "%",
          }}
        />
      </div>
      {q ? (
        <>
          <small>
            Question {index + 1} of {f.cards.length} ·{" "}
            {groveBoss(f)
              ? `Miss? Restart or use a lifeline (${lives(s.camp)} left)`
              : "First tries count"}
          </small>
          {q.q.includes("\n\n") && (
            <p className="passage">{q.q.split("\n\n")[0]}</p>
          )}
          {q.model ? (
            <>
              <h3 data-question={q.q}>{q.q}</h3>
              <VisualClue model={q.model} />
            </>
          ) : (
            <MathScene key={index} question={q.q} />
          )}
          <FractionPicture question={q.q} />
          <GroveAnswer
            camp={s.camp}
            key={"answer-" + index}
            {...{ f, index, send, busy, advance }}
            previous={answers}
          />
        </>
      ) : (
        <button className="primary" disabled={busy} onClick={advance}>
          Submit
        </button>
      )}
      <div className="choices battle-actions">
        <button className="plain" onClick={() => props.goTrail(f.kind)}>
          Back to trail
        </button>
        <Replay {...props} />
      </div>
    </section>
  );
}
const spots = [
  [17, 23],
  [83, 22],
  [83, 53],
  [17, 53],
  [83, 91],
  [17, 91],
  [50, 91],
  [50, 23],
];
function bestRound({ best }) {
  return best
    ? " · Best " +
        best[0] +
        "/5" +
        (best[1] == null ? "" : " in " + best[1] + "s")
    : "";
}
function stopNote(x) {
  if (x.step === 3) return "🏆 Mastered" + bestRound(x);
  if (!x.step)
    return x.canProve
      ? "Already know this one?"
      : "Prove it opens again " + shortDate(x.proofWait);
  const name = x.step === 1 ? "Learned" : "Practiced";
  return (
    name +
    (x.due
      ? " · Ready for a check"
      : x.next
        ? " · Next check from " + shortDate(x.next)
        : "") +
    bestRound(x)
  );
}
function MasteryNews({ r }) {
  const { step, up, best } = r.mastery;
  const passed = up && step > 1;
  return (
    <>
      {passed && (
        <h3>{step === 3 ? "🏆 Skill mastered!" : "🌟 Skill practiced!"}</h3>
      )}
      {up && (
        <p>
          {step === 3
            ? "You never have to do this one again. Play it any time for fun."
            : step === 2
              ? "One more check in about three weeks and it’s mastered."
              : "Learned! A check opens in " + gaps.practice + " days."}
        </p>
      )}
      {!r.won && r.proof && (
        <p>
          Prove it opens again in a week. You can still master this skill step
          by step.
        </p>
      )}
      {!r.won && r.check && (
        <p>You keep everything you earned. This check opens again tomorrow.</p>
      )}
      {best && <p>New personal best!</p>}
    </>
  );
}
function Arena(props) {
  const { s, send, open, nav, trail, goTrail, timed, time, busy, now } = props;
  const tier = s.tier || 0;
  const victories = trails.slice(0, 7).filter((_, i) => cleared(s, i)).length;
  const start = (kind, stage = 0, table = 0) =>
    send({ type: "startFight", kind, stage, table, timed }, "Battle");
  const clock = (
    <label className="pick">
      <input
        type="checkbox"
        checked={timed}
        onChange={(e) => time(e.target.checked)}
      />
      Show stopwatch
    </label>
  );
  const current = s.fight;
  const last = (
    <div className="choices">
      {current && (
        <>
          <button className="primary" onClick={() => nav("Battle")}>
            Resume{" "}
            {current.stage ? trails[current.kind][0] : bosses[current.kind][1]}
          </button>
          <Replay {...props} />
        </>
      )}
      {s.result && <button onClick={() => nav("Results")}>Last result</button>}
    </div>
  );
  if (trail === null)
    return (
      <>
        <Wilds {...props} grove />
        <div className="grove-summary">
          <div>
            <b>Grade 3 · {tiers[tier]}</b>
            <p>
              {cleared(s, 7)
                ? "The grove is safe! Revisit any trail."
                : victories === 7
                  ? "The hidden path is open! Follow it to the Shadow Dragon."
                  : "Choose a trail. Win all seven badges to open the hidden path."}
            </p>
          </div>
          <div className="grove-score">
            <Trophy size={21} /> {victories} / 7
          </div>
        </div>
        <div
          className="grove-map"
          role="group"
          aria-label="Choose a forest trail"
        >
          {victories === 7 && (
            <svg
              aria-hidden="true"
              className="hidden-route"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <path
                d="M50 51 C61 42 42 38 50 23"
                fill="none"
                stroke="#fff19c"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeDasharray="0.1 3.1"
              />
            </svg>
          )}
          {trails.map(([name, skill], i) => {
            const locked = !canFight(s, i, tier),
              n = progress(s, i);
            return (
              <button
                key={name}
                disabled={locked}
                className={
                  "grove-pin " +
                  (n === 5 ? "won " : n ? "started " : "") +
                  (i === 7 ? "secret" : "")
                }
                style={{ left: spots[i][0] + "%", top: spots[i][1] + "%" }}
                onClick={() => goTrail(i)}
              >
                <span className="pin-title">
                  {locked ? <LockKeyhole size={16} /> : n === 5 ? "🏅" : null}
                  {locked ? "Hidden path" : name}
                </span>
                <span className="pin-info">
                  {locked
                    ? 7 -
                      victories +
                      " more badge" +
                      (victories === 6 ? "" : "s")
                    : skill}
                </span>
                {n > 0 && n < 5 && (
                  <span className="pin-steps" aria-label={n + " of 5 complete"}>
                    {[1, 2, 3, 4, 5].map((j) => (
                      <i key={j} className={j <= n ? "filled" : ""} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="grove-tools">
          {last}
          {clock}
        </div>
      </>
    );
  const [name, topic, ...lessons] = trails[trail];
  const [icon, guardian, , badge, points, loot] = bosses[trail];
  const n = progress(s, trail),
    final = trail === 7;
  const day = dateKey(s, now),
    checks = props.mastery && tracked(trail, 1);
  function prove(stage) {
    const action = {
      type: "startFight",
      kind: trail,
      stage,
      proof: true,
      timed,
    };
    if (s.fight) open("Start over?", action);
    else send(action, "Battle");
  }
  return (
    <div className="grove-trail">
      <div className="grove-tools">
        <button onClick={() => goTrail(null)}>
          <MapIcon size={19} />
          Forest map
        </button>
        {clock}
      </div>
      <div
        className="trail-banner"
        style={{
          backgroundPosition: spots[trail][0] + "% " + spots[trail][1] + "%",
        }}
      >
        <div>
          <small>
            Grade 3 · {topic}
            {checks &&
              " · " + masteredCount(skillsOf(s, trail, day)) + " of 4 mastered"}
          </small>
          <h2>{name}</h2>
        </div>
        <span aria-hidden="true">{icon}</span>
      </div>
      <section>
        <p>
          {final
            ? "Your seven badges opened this path. Answer questions from every trail to protect the grove."
            : "Get 4 of 5 right at each stop to earn a star and open the next one."}
        </p>
        {checks && (
          <p>
            Pass a check a few days later, then one a few weeks after that, to
            master a skill. Already know it? Get 9 of 10 right in Prove it and
            master it today.
          </p>
        )}
        <div className="trail-stops">
          {[...lessons, guardian].map((title, i) => {
            const boss = i === lessons.length,
              done = final ? n === 5 : i < n,
              locked = final ? !canFight(s, trail, tier) : i > n;
            const sk = checks && !boss && skill(s, trail, i + 1, day);
            const stop = (
              <button
                key={title}
                disabled={busy || locked}
                className={done ? "done" : locked ? "locked" : "next-stop"}
                onClick={() => start(trail, boss ? 0 : i + 1)}
              >
                <span className="marker">
                  {done ? <Check /> : boss ? icon : i + 1}
                </span>
                <span>
                  <b>{title}</b>
                  <small>
                    {boss
                      ? "Guardian · 20 of 20 correct"
                      : done
                        ? sk?.step === 3
                          ? "Play again any time, just for fun"
                          : sk?.due
                            ? "Check ready · 5 questions"
                            : "Star earned"
                        : "5 questions"}
                  </small>
                </span>
                {locked ? (
                  <LockKeyhole size={20} />
                ) : done ? (
                  <RotateCcw size={20} />
                ) : (
                  <ChevronRight />
                )}
              </button>
            );
            if (!sk || locked) return stop;
            return (
              <div
                key={title}
                className={"stop-row " + (sk.step === 3 ? "mastered" : "")}
              >
                {stop}
                <div className="stop-mastery">
                  <small>{stopNote(sk)}</small>
                  {sk.canProve && (
                    <button disabled={busy} onClick={() => prove(i + 1)}>
                      Prove it
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="trail-prize">
          <span>🏅 {badge}</span>
          <span>⭐ {points}</span>
          <span>{loot}</span>
        </div>
        {last}
      </section>
      {trail === 1 && (
        <section>
          <h2>Extra practice · Times tables</h2>
          <p>
            Get 11 of 12 right to earn 3 stars. These bonus rounds go up to × 12
            and are optional.
          </p>
          <div className="tables" id="xp-tables" tabIndex={-1}>
            {Array.from({ length: 12 }, (_, i) => (
              <button key={i} onClick={() => start(1, 0, i + 1)}>
                {s.badges.includes("Table " + (i + 1)) ? "🏅" : "×"} {i + 1}
              </button>
            ))}
          </div>
          <p>
            Bronze Dragon · 1–5
            <br />
            Silver Dragon · 6–10
            <br />
            Gold Dragon · 11–12
            <br />
            Diamond Dragon · 20/20 against Multiplicus without lifelines
          </p>
        </section>
      )}
    </div>
  );
}
function Results(props) {
  const { s, nav } = props;
  const r = s.result;
  return (
    <section className="battle">
      <div className="beast">{r.won ? "🏆" : bosses[r.kind][0]}</div>
      <h2>
        {r.won
          ? r.team
            ? "You helped the team!"
            : "Victory!"
          : "Keep exploring!"}
      </h2>
      <p>
        {r.score} / {r.count} correct
        {r.saves
          ? " · " + r.saves + " protected"
          : r.firstTry
            ? " on the first try"
            : ""}{" "}
        {r.seconds != null ? " · " + r.seconds + " seconds" : ""}
      </p>
      <small>{r.stage ? "Trail progress" : "Boss health"}</small>
      <div className="track">
        <div
          style={{
            width:
              100 *
                (r.stage
                  ? Math.min(1, r.score / passMark(r))
                  : Math.max(0, 1 - r.score / passMark(r))) +
              "%",
          }}
        />
      </div>
      {r.won && !r.team && (
        <p>
          {r.stage ? "⭐" : "🏅"} {r.key}{" "}
          {r.earned
            ? " · +" + r.earned + (r.earned === 1 ? " star" : " stars")
            : " · Already earned"}
        </p>
      )}
      {props.mastery && r.mastery && <MasteryNews r={r} />}
      {r.pick && (
        <button onClick={() => nav("Card album")}>
          Choose a card you’re missing
        </button>
      )}
      <EggFind {...props} result={r} />
      {r.won && <RegionCard {...props} region={1} />}
      <div className="choices battle-actions">
        <Replay {...props} retry />
        <button
          className="primary"
          onClick={() =>
            r.team
              ? nav("Guild")
              : props.goTrail(r.stage || r.table ? r.kind : null)
          }
        >
          {r.team
            ? "Weekly Challenge"
            : r.stage || r.table
              ? "Back to trail"
              : "Forest map"}
        </button>
      </div>
      {s.review?.length > 0 && (
        <>
          <h3>Try these again</h3>
          {s.review.map((q, i) => (
            <details key={i}>
              <summary>{q.q} · Reveal answer</summary>
              {q.model && <VisualClue model={q.model} />}
              <p>
                {q.a} · {explain(q, q.why)}
              </p>
            </details>
          ))}
        </>
      )}
    </section>
  );
}
export function Starlands(props) {
  const { page, s, nav } = props;
  const [trail, setTrail] = useState(null);
  const [timed, time] = useState(false);
  const goTrail = (i) => {
    setTrail(i);
    nav("Arena");
  };
  props = { ...props, goTrail, trail, timed, time };
  return (
    <>
      <div className="heading">
        <h1>
          {
            {
              Arena: "Guardian Grove",
              GrovePlay: "Guardian Grove",
              GroveGames: "Guardian Grove",
              Wilds: "Thinking Wilds",
              WildPlay: "Thinking Wilds",
              Hero: "My hero",
              Guild: "Weekly Challenge",
              Battle: s.fight?.stage
                ? trails[s.fight.kind][0]
                : "Guardian battle",
              Results: s.result?.stage ? "Trail report" : "Battle report",
            }[page]
          }
        </h1>
        <button onClick={() => nav("Today")}>Back to Base Camp</button>
      </div>
      {page === "GrovePlay" || page === "GroveGames" ? (
        <Wilds {...props} grove />
      ) : page === "Wilds" || page === "WildPlay" ? (
        <Wilds {...props} />
      ) : page === "Hero" ? (
        <Hero {...props} />
      ) : page === "Guild" ? (
        <>
          <WeeklyChallenge key={props.g?.id} connected={!!props.g} />
          <Guild {...props} />
        </>
      ) : page === "Battle" && s.fight ? (
        <Fight key={s.fight.id} {...props} />
      ) : page === "Results" && s.result ? (
        <Results {...props} />
      ) : (
        <Arena {...props} />
      )}
    </>
  );
}
export function FriendPrivacy() {
  return (
    <div className="friend-privacy">
      <h3>What can friends see?</h3>
      <p>
        <strong>Money stays private.</strong> Friends and their parents can't
        see wallet or bank balances, allowance, mission pay, purchases or the
        wish list.
      </p>
      <p>
        <strong>Some progress is visible.</strong> Once both parents agree,
        friends see the hero's level, chosen badges, pet and gear. Teammates see
        who has finished their part. Individual scores, answers, daily chores
        and journal entries stay private.
      </p>
      <p>
        <strong>You choose the profile.</strong> Friends see a generic hero
        until you approve a nickname, avatar and bio. Hiding those details keeps
        progress visible. Remove a friend to stop sharing with them.
      </p>
    </div>
  );
}
export function Guild({ s, g, send, now, mastery, words, manage = false }) {
  const run = (type, data = {}, msg) => send({ type, ...data }, null, msg);
  return (
    <>
      {manage && (
        <section>
          <h2>Adventure settings</h2>
          <label>
            Guardian Grove · Grade 3
            <select
              value={s.tier || 0}
              onChange={(e) =>
                run("difficulty", { tier: Number(e.target.value) })
              }
            >
              {tiers.map((x, i) => (
                <option key={x} value={i}>
                  {x} · Grade 3
                </option>
              ))}
            </select>
          </label>
          <p>
            Each mode saves its own trail progress. All three practice grade 3
            skills, with larger numbers on Wolfwood Trail in the higher modes.
          </p>
          <FriendPrivacy />
          {g && s.profile && (
            <>
              <p>
                <strong>Current friend view</strong>
                <br />
                {s.sharedProfile ? (
                  <>
                    {pals[s.sharedProfile.avatar]} {s.sharedProfile.name} ·{" "}
                    {s.sharedProfile.bio}
                  </>
                ) : (
                  "Generic hero"
                )}
              </p>
              <p>
                <strong>Review before sharing</strong>
                <br />
                {pals[s.profile.avatar]} {s.profile.name} · {s.profile.bio}
              </p>
              <p>
                Use a nickname and leave out school names and contact details.
                Edits need your approval before friends see them.
              </p>
              <button
                onClick={() =>
                  run("publish", { share: true }, "Profile approved")
                }
              >
                Share these details with friends
              </button>{" "}
              {s.sharedProfile && (
                <button onClick={() => run("publish", { share: false })}>
                  Hide nickname, avatar and bio
                </button>
              )}
            </>
          )}
        </section>
      )}
      {manage && mastery && <ReportCard {...{ s, now, words }} />}
      {manage && <WildReport s={s} />}
      {!g ? (
        <section>
          <h2>Gather your team</h2>
          <p>
            Friends need separate synced families. Set up your own town on the
            website, then ask a parent to choose Create sync account in Guild
            Masters. Never share your password.
          </p>
        </section>
      ) : (
        <>
          <section>
            <h2>{manage ? "Family connections" : "Friends & teams"}</h2>
            <small>Family ID · {g.id}</small>
            {manage && (
              <>
                <p>
                  Your family ID identifies your account. To add a friend, send
                  an invitation code. Never share your password.
                </p>
                <ol>
                  <li>
                    Create a single-use code and send it privately to the other
                    parent. It expires in 48 hours.
                  </li>
                  <li>
                    They create their own sync account first. In Guild Masters,
                    they enter the code under Family connections and choose
                    Request friendship.
                  </li>
                  <li>
                    Check the family ID on the request with the other parent,
                    then choose <b>Approve</b>. Progress becomes visible
                    immediately.
                  </li>
                </ol>
                <p>Both families keep separate accounts.</p>
                <button onClick={() => run("invite")}>Create invitation</button>
                {g.code && (
                  <p>
                    Invitation · <b>{g.code}</b>
                  </p>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      "redeem",
                      { code: e.target.elements.code.value },
                      "Request sent!",
                    );
                  }}
                >
                  <label>
                    Received a code? Enter it here
                    <input name="code" required />
                  </label>
                  <button>Request friendship</button>
                </form>
                {g.pending.map((x) => (
                  <div key={x.key} className="row">
                    <div className="grow">
                      {x.other} ·{" "}
                      {x.owner
                        ? "Confirm this family ID before sharing progress"
                        : "Waiting for approval"}
                    </div>
                    {x.owner && (
                      <button
                        onClick={() => run("allowFriend", { target: x.key })}
                      >
                        Approve
                      </button>
                    )}
                    <button onClick={() => run("unfriend", { target: x.key })}>
                      Decline
                    </button>
                  </div>
                ))}
              </>
            )}
            {!g.friends.length && (
              <p>Friends appear here after both parents approve.</p>
            )}
            {g.friends.map((f) => (
              <div className="friend" key={f.id}>
                <h3>
                  {pals[f.avatar]} {f.name}
                </h3>
                <small>
                  {f.level} {f.pet} {f.gear}
                </small>
                <p>{f.bio}</p>
                {f.badges.map((b) => (
                  <small key={b}>🏅 {badgeName(b)}</small>
                ))}
                {manage ? (
                  <button onClick={() => run("unfriend", { friend: f.id })}>
                    Remove friend
                  </button>
                ) : (
                  <div className="choices">
                    {g.presets.map((x, index) => (
                      <button
                        key={x}
                        onClick={() =>
                          run("cheer", { friend: f.id, index }, "Sent!")
                        }
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {!manage &&
              g.mail.map((m, i) => (
                <p key={i}>
                  {m.name} · {m.message}
                </p>
              ))}
          </section>
          {g.friends.length > 0 && (
            <section>
              <h2>
                {manage ? "Post a team mission" : "Gather a battle party"}
              </h2>
              <p>
                Pick up to five friends who all know each other. Everyone must
                contribute to win 5 stars and a shared badge.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.target);
                  run(
                    "formTeam",
                    {
                      friends: f.getAll("friends"),
                      [manage ? "activity" : "boss"]:
                        Number(f.get("choice")) +
                        (!manage && Number(f.get("choice")) >= 7 ? 1 : 0),
                    },
                    "Team invited!",
                  );
                }}
              >
                {g.friends.map((f) => (
                  <label className="pick" key={f.id}>
                    <input type="checkbox" name="friends" value={f.id} />
                    {f.name}
                  </label>
                ))}
                <select name="choice" aria-label="Challenge">
                  {(manage
                    ? g.activities
                    : [
                        ...bosses.slice(0, 7).map((b) => b[1]),
                        ...games.map(([name]) => "Game · " + name),
                      ]
                  ).map((x, i) => (
                    <option value={i} key={i}>
                      {x}
                    </option>
                  ))}
                </select>
                <button className="primary">Invite team</button>
              </form>
            </section>
          )}
          {g.teams.map((t) => {
            const me = t.members.find((m) => m.id === g.id),
              ready = t.members.every((m) => m.status !== "invited"),
              target = t.id;
            return (
              <section
                key={target}
                id={"team-" + target}
                tabIndex={-1}
                className="skill-target"
              >
                <h2>{t.title}</h2>
                {t.members.map((m) => (
                  <p key={m.id}>
                    {m.name} · {m.status}
                  </p>
                ))}
                {manage ? (
                  <>
                    {me.status === "pending" && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          run("verifyTeam", {
                            target,
                            cents: Math.round(
                              100 * Number(e.target.elements.amount.value),
                            ),
                          });
                        }}
                      >
                        <label>
                          Optional reward for your child ($)
                          <input
                            name="amount"
                            type="number"
                            min="0"
                            step=".01"
                            defaultValue="0"
                          />
                        </label>
                        <button>Verify contribution</button>
                      </form>
                    )}
                    {t.owner === g.id && (
                      <button onClick={() => run("closeTeam", { target })}>
                        Close mission
                      </button>
                    )}
                  </>
                ) : (
                  <div className="actions">
                    {me.status === "invited" && (
                      <button onClick={() => run("acceptTeam", { target })}>
                        Accept invitation
                      </button>
                    )}
                    {ready &&
                      me.status === "ready" &&
                      (t.boss >= 8 ? (
                        <button
                          onClick={() => {
                            const action = {
                              type: "wildStart",
                              team: target,
                              game: t.boss - 8,
                            };
                            if (s.wild?.round?.team === target) {
                              send({ type: "state" }, "WildPlay");
                              return;
                            }
                            if (s.wild?.round) {
                              if (
                                window.confirm(
                                  "Replace your unfinished Thinking Wilds round? Completed levels are safe.",
                                )
                              )
                                send(action, "WildPlay");
                            } else send(action, "WildPlay");
                          }}
                        >
                          Play together · 3 rounds
                        </button>
                      ) : t.boss === null ? (
                        <button onClick={() => run("submitTeam", { target })}>
                          I did my part
                        </button>
                      ) : (
                        <button
                          onClick={() =>
                            send(
                              {
                                type: "startFight",
                                team: target,
                                kind: t.boss,
                              },
                              "Battle",
                            )
                          }
                        >
                          Fight · 10 of 10
                        </button>
                      ))}
                    <button onClick={() => run("leaveTeam", { target })}>
                      Leave team
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </>
      )}
    </>
  );
}
