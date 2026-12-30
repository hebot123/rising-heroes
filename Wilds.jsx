import React, { useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  LockKeyhole,
  RotateCcw,
  Lightbulb,
  Undo2,
  Trophy,
  Gamepad2,
  Compass,
} from "lucide-react";
import { puzzle, lands, levelNames, games, walk, solves } from "./puzzles";
import { unlocked, dailyKind } from "./wild";
import { dateKey } from "./ledger";
import "./wild.css";

const pins = [
  [16, 24],
  [84, 24],
  [16, 54],
  [84, 54],
  [16, 86],
  [84, 86],
  [50, 86],
  [50, 24],
];
const titleOf = (r) => (r.game != null ? games[r.game][0] : lands[r.land][0]);
const stageOf = (r) =>
  r.team
    ? "Team expedition"
    : r.daily
      ? "Daily puzzle"
      : r.game != null
        ? "Game room"
        : levelNames[r.level - 1];
const strip = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export function WildReport({ s }) {
  const stats = s.wild?.stats || {};
  return (
    <section className="wild-report">
      <h2>
        <Compass /> Thinking Wilds · Skills
      </h2>
      <p>
        Only your family sees this report. A first try means the puzzle was
        solved before an incorrect submission. Hints are welcome.
      </p>
      {!Object.keys(stats).length ? (
        <small>Finish a puzzle to see progress here.</small>
      ) : (
        lands.slice(0, 7).map((l, i) => {
          const st = stats[i];
          if (!st) return null;
          const recent = st.recent.slice(-5),
            wins = recent.filter(Boolean).length;
          const previous = st.recent.slice(-10, -5);
          const delta = wins - previous.filter(Boolean).length;
          return (
            <div className="wild-stat" key={l[1]}>
              <b>
                {l[2]} {l[1]}
              </b>
              <span>
                {st.solved} solved · {st.first} on first try
              </span>
              <div>
                {recent.map((v, j) => (
                  <i
                    key={j}
                    className={v ? "first" : ""}
                    title={v ? "First try" : "After practice"}
                  />
                ))}
              </div>
              <small>
                {wins} of last {recent.length} on first try
                {previous.length === 5
                  ? " · " +
                    (delta > 0
                      ? "Up " + delta
                      : delta < 0
                        ? "Down " + -delta
                        : "Steady") +
                    " vs previous 5"
                  : ""}
              </small>
              <small>
                {wins === recent.length
                  ? "Going strong"
                  : "Practice next · " + l[0]}
              </small>
            </div>
          );
        })
      )}
    </section>
  );
}
function restartData(r) {
  return {
    land: r.land,
    level: r.level,
    game: r.game,
    daily: r.daily,
    team: r.team,
  };
}
export function Wilds({ s, nav, send, open, busy, now, page, g }) {
  const [view, set] = useState("map");
  const w = s.wild || {},
    r = w.round,
    result = w.result,
    levels = w.levels || {};
  const day = dateKey(s, now),
    wins = lands.slice(0, 7).filter((_, i) => levels[i] === 5).length;
  const show = (v) => {
    set(v);
    nav("Wilds");
  };
  const start = (data) => {
    const action = { type: "wildStart", ...data };
    if (r) open("Start a new expedition?", action);
    else send(action, "WildPlay");
  };
  const back = (
    <button onClick={() => show("map")}>
      <ArrowLeft size={18} />
      Wilds map
    </button>
  );
  const teamActive =
    !r?.team ||
    g?.teams?.some(
      (t) =>
        t.id === r.team &&
        t.members.some((m) => m.id === g.id && m.status === "ready"),
    );
  if (page === "WildPlay" && r && teamActive)
    return (
      <>
        <div className="grove-tools">
          {back}
          <button onClick={() => start(restartData(r))}>
            <RotateCcw size={17} />
            Restart
          </button>
        </div>
        <PuzzleBoard key={r.id + "-" + r.step} {...{ r, busy, send }} />
      </>
    );
  if (page === "WildPlay" && result && !r) {
    const next = result.game == null && !result.daily && result.level < 5;
    return (
      <section className="wild-finish">
        <div className="beast">
          {result.team ? "🤝" : result.badge ? "🏆" : "🌟"}
        </div>
        <h2>
          {result.team
            ? "Your part is complete!"
            : result.land === 7
              ? "The Oracle welcomes you!"
              : "You did it!"}
        </h2>
        <p>
          {titleOf(result)} · {result.count} solved · {result.clean} on the
          first try
        </p>
        {result.badge && <h3>🏅 {result.badge}</h3>}
        {result.badge === "Memory Keeper" && (
          <p>New companion · Marsh otter 🦦</p>
        )}
        {result.badge === "Wilds Champion" && <p>New gear · Oracle crown 🔱</p>}
        <p>
          {result.earned
            ? "+" + result.earned + " stars"
            : result.team
              ? "Everyone earns a badge and 5 stars when the last hero finishes."
              : "Great practice! You already earned this reward."}
        </p>
        <div className="choices">
          {back}
          {result.team ? (
            <button className="primary" onClick={() => nav("Guild")}>
              Guild hall
            </button>
          ) : (
            <>
              <button onClick={() => start(restartData(result))}>
                Play again
              </button>
              {next && (
                <button
                  className="primary"
                  onClick={() =>
                    start({ land: result.land, level: result.level + 1 })
                  }
                >
                  Next level <ChevronRight />
                </button>
              )}
              {result.game != null && (
                <button className="primary" onClick={() => show("games")}>
                  More games
                </button>
              )}
            </>
          )}
        </div>
      </section>
    );
  }
  const resume = r && teamActive && (
    <button className="primary" onClick={() => nav("WildPlay")}>
      Resume {titleOf(r)} · {r.step + 1}/{r.count}
    </button>
  );
  if (view === "games")
    return (
      <>
        <div className="grove-tools">
          {back}
          {resume}
        </div>
        <div className="wild-games">
          {games.map(([name, icon, desc], i) => (
            <button key={name} onClick={() => start({ game: i })}>
              <span>{icon}</span>
              <b>{name}</b>
              <small>{desc}</small>
              <strong>
                {w.wins?.includes(i)
                  ? "🏅 Ace · Play again"
                  : "Play · 3 rounds"}
              </strong>
            </button>
          ))}
        </div>
        <p>
          Play with friends from Guild hall. Market coins and supplies are
          pretend.
        </p>
      </>
    );
  if (Number.isInteger(view)) {
    const [name, skill, icon, boss, badge] = lands[view];
    const final = view === 7;
    return (
      <div className="grove-trail">
        <div className="grove-tools">
          {back}
          {resume}
        </div>
        <div
          className="trail-banner wild-banner"
          style={{
            backgroundPosition: pins[view][0] + "% " + pins[view][1] + "%",
          }}
        >
          <div>
            <small>{skill}</small>
            <h2>{name}</h2>
          </div>
          <span>{icon}</span>
        </div>
        <section>
          <p>
            {final
              ? "Use all seven skills to win the Oracle crown."
              : "Solve each puzzle to advance. Hints and retries are free."}
          </p>
          <div className="trail-stops">
            {(final ? [5] : [1, 2, 3, 4, 5]).map((n) => {
              const done = levels[view] >= n,
                locked = !unlocked(w, view, n);
              return (
                <button
                  key={n}
                  className={done ? "done" : locked ? "locked" : "next-stop"}
                  disabled={busy || locked}
                  onClick={() => start({ land: view, level: n })}
                >
                  <span className="marker">
                    {done ? <Check /> : n === 5 ? icon : n}
                  </span>
                  <span>
                    <b>{n === 5 ? boss : levelNames[n - 1]}</b>
                    <small>
                      {done
                        ? "Cleared"
                        : n === 5
                          ? (final ? "7" : "5") + " guardian puzzles"
                          : n === 1
                            ? "Guided · 3 puzzles"
                            : "3 puzzles"}
                    </small>
                  </span>
                  {locked ? <LockKeyhole size={19} /> : <ChevronRight />}
                </button>
              );
            })}
          </div>
          <div className="trail-prize">
            🏅 {badge} · ⭐ {final ? 25 : 10}
            {view === 4
              ? " · 🦦 Marsh otter"
              : final
                ? " · 🔱 Oracle crown"
                : ""}
          </div>
        </section>
      </div>
    );
  }
  return (
    <>
      <div className="wild-tabs">
        <button onClick={() => start({ daily: true })}>
          ☀️ Daily puzzle ·{" "}
          {w.lastDaily === day ? "Solved" : lands[dailyKind(day)][1]}
        </button>
        <button onClick={() => show("games")}>
          <Gamepad2 /> Game room
        </button>
      </div>
      <div className="grove-summary">
        <div>
          <b>Choose your expedition</b>
          <p>
            {levels[7]
              ? "You earned the Oracle crown!"
              : wins === 7
                ? "The Oracle is waiting for you."
                : "Collect seven guardian badges to open the temple."}
          </p>
        </div>
        <div className="grove-score">
          <Trophy size={20} />
          {wins} / 7
        </div>
      </div>
      <div
        className="grove-map wild-map"
        role="group"
        aria-label="Thinking Wilds islands"
      >
        {lands.map(([name, skill], i) => {
          const done = levels[i] === 5,
            locked = i === 7 && wins < 7;
          return (
            <button
              key={name}
              className={
                "grove-pin " + (done ? "won " : "") + (i === 7 ? "secret" : "")
              }
              style={{ left: pins[i][0] + "%", top: pins[i][1] + "%" }}
              disabled={locked}
              onClick={() => show(i)}
            >
              <span className="pin-title">
                {done ? "🏅 " : null}
                {name}
              </span>
              <span className="pin-info">
                {locked ? "🔒 " + (7 - wins) + " to go" : skill}
              </span>
              {!!levels[i] && !done && (
                <span className="pin-steps">
                  {strip(5, (j) => (
                    <i key={j} className={j < levels[i] ? "filled" : ""} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="grove-tools">
        {resume}
        <button onClick={() => nav("Arena")}>Guardian Grove</button>
      </div>
    </>
  );
}

function PictureClue({ p }) {
  if (p.garden)
    return (
      <div className="gardens">
        {[...p.garden, null].map((n, i) => (
          <div key={i}>
            <div>{n ? strip(n, (k) => <span key={k}>🌼</span>) : "?"}</div>
            <small>Plot {i + 1}</small>
          </div>
        ))}
      </div>
    );
  if (p.venn)
    return (
      <svg
        className="wild-diagram"
        viewBox="0 0 370 208"
        role="img"
        aria-label={
          p.venn[0] +
          " only music, " +
          p.venn[1] +
          " in both clubs, " +
          p.venn[2] +
          " only art"
        }
      >
        <circle
          cx="132"
          cy="108"
          r="90"
          fill="#97d8ff"
          fillOpacity=".65"
          stroke="#4079ba"
        />
        <circle
          cx="238"
          cy="108"
          r="90"
          fill="#f2b6eb"
          fillOpacity=".6"
          stroke="#b861ad"
        />
        {["Music", "Both", "Art"].map((label, i) => (
          <g key={label} transform={"translate(" + (90 + i * 95) + " 0)"}>
            <text
              x="0"
              y={i === 1 ? 65 : 54}
              textAnchor="middle"
              fontSize="14"
              fill="#282252"
            >
              {label}
            </text>
            {strip(p.venn[i], (k) => (
              <circle
                key={k}
                cx={k % 2 ? 12 : -12}
                cy={87 + 24 * Math.floor(k / 2)}
                r="9"
                fill={["#235197", "#563a91", "#92327d"][i]}
              />
            ))}
          </g>
        ))}
      </svg>
    );
  if (p.balance) {
    const [a, m, b] = p.balance;
    return (
      <div className="wild-scales">
        {[
          ["⭐ ⭐", 2 * a],
          ["⭐ " + "🌙".repeat(m), a + m * b],
        ].map(([left, right]) => (
          <div key={left}>
            <span>{left}</span>
            <strong>⚖️</strong>
            <span>{right} g</span>
          </div>
        ))}
      </div>
    );
  }
  return <div className="wild-art">{p.art}</div>;
}
function PuzzleBoard({ r, send, busy }) {
  const p = puzzle(r),
    [correct, setCorrect] = useState(false),
    [values, set] = useState([]),
    [hints, hint] = useState(r.game == null && r.level === 1 ? 1 : 0),
    [hidden, hide] = useState(false),
    [slot, select] = useState(0);
  const { type, choices, answer } = p;
  const total = values.reduce((n, x) => n + Number(x), 0);
  const memory = type === "memory",
    logic = type === "logic",
    route = type === "route";
  const path = route ? walk(p, values) : null;
  const max = route
    ? p.limit
    : type === "market"
      ? 60
      : type === "island"
        ? 2 * p.days + 1
        : answer.length;
  function assign(value, at) {
    if (correct || busy) return;
    const v = Array.from({ length: answer.length }, (_, i) =>
      values[i] === value ? null : values[i] || null,
    );
    v[at] = value;
    set(v);
    select(Math.max(0, v.indexOf(null)));
  }
  function pick(v) {
    if (logic) return assign(v, slot);
    if (type === "pick") set([v]);
    else if (values.length < max) set([...values, v]);
  }
  const coins =
    type === "island"
      ? values.reduce((n, v) => n + p.prices[choices.indexOf(v)], 0)
      : 0;
  const ready = logic
    ? values.length === max && values.every(Boolean)
    : type === "market" || route || type === "island"
      ? values.length > 0
      : values.length === max;
  const submit = () =>
    send(
      { type: "wildAnswer", target: r.id, step: r.step, values },
      "WildPlay",
    );
  function checkAnswer() {
    // Leave the solved board in place until the player commits the answer.
    if (solves(p, values)) setCorrect(true);
    else submit();
  }
  return (
    <section className="wild-puzzle">
      <div className="wild-meta">
        <span>{stageOf(r)}</span>
        <span>
          {r.step + 1} of {r.count}
        </span>
      </div>
      <div className="track">
        <div
          style={{ width: (100 * (r.step + Number(correct))) / r.count + "%" }}
        />
      </div>
      <h2>{p.title}</h2>
      <p className="wild-question">{p.q}</p>
      {type === "pick" &&
        (p.x ? (
          <div className="wild-shields">
            <div>🐉　⚡　🏰</div>
            <div
              className="wild-crystals"
              style={{ gridTemplateColumns: "repeat(" + p.y + ",1fr)" }}
            >
              {strip(p.x * p.y, (i) => (
                <i key={i} className={i < p.z ? "spent" : ""} />
              ))}
            </div>
            <small>
              {p.x} rows of {p.y}
            </small>
          </div>
        ) : (
          <PictureClue p={p} />
        ))}
      {type === "bridge" && (
        <div className="wild-river">
          <span>🏕️</span>
          <div className="bridge-span" style={{ "--cells": p.target }}>
            {values.map((n, i) => (
              <div key={i} style={{ width: (100 * n) / p.target + "%" }}>
                {n}
              </div>
            ))}
          </div>
          <span>🏰</span>
        </div>
      )}
      {type === "bridge" && (
        <p>
          {total} / {p.target} blocks · {values.length} / {max} planks
        </p>
      )}
      {type === "market" && (
        <div className="wild-art">
          {"🧺".repeat(p.stock)}
          <small>
            {p.price} coins each · Tray 🪙 {total}
          </small>
        </div>
      )}
      {type === "island" && (
        <div className="wild-art">
          🌴 ⛺ 🛶
          <small>
            {choices
              .map(
                (v) => v.split(" ")[0] + values.filter((x) => v === x).length,
              )
              .join("　")}
            　🪙 {p.budget - coins} left
          </small>
        </div>
      )}
      {(type === "gems" || memory) && (
        <div className="wild-seq">
          {(!memory || !hidden) &&
            p.sequence.map((v, i) => <span key={i}>{v}</span>)}
          {(!memory || hidden) &&
            strip(max, (i) => (
              <span className="wild-hole" key={"a" + i}>
                {values[i] || "?"}
              </span>
            ))}
        </div>
      )}
      {logic && (
        <>
          <ul className="wild-clues">
            {p.clues.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <small>
            Tap an animal, then a treasure. You can also drag a treasure.
          </small>
          <div className="wild-animals">
            {p.animals.map((name, j) => (
              <button
                key={name}
                disabled={correct || busy}
                aria-pressed={j === slot}
                onClick={() => select(j)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const v = e.dataTransfer.getData("text/plain");
                  if (choices.includes(v)) assign(v, j);
                }}
              >
                <span>{name.split(" ")[0]}</span>
                {name.split(" ")[1]}
                <small>{values[j] || "?"}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {route && (
        <>
          <div
            className="wild-grid"
            style={{ gridTemplateColumns: "repeat(" + p.size + ",1fr)" }}
          >
            {strip(p.size * p.size, (i) => (
              <div key={i} className={path.includes(i) ? "passed" : ""}>
                {path.at(-1) === i
                  ? p.robot
                    ? "🤖"
                    : "🚂"
                  : i === p.stop
                    ? p.robot
                      ? "🔋"
                      : "🚉"
                    : i === p.goal
                      ? p.robot
                        ? "🦊"
                        : "🏰"
                      : p.rocks.includes(i)
                        ? "🪨"
                        : path.includes(i)
                          ? "•"
                          : ""}
              </div>
            ))}
          </div>
          <p>
            {values.join("　") || "Choose a direction"} · {values.length}/{max}
          </p>
        </>
      )}
      {memory && !hidden ? (
        <button className="primary" onClick={() => hide(true)}>
          Hide and play
        </button>
      ) : (
        <div className="choices wild-options">
          {choices.map((v) => (
            <button
              key={v}
              draggable={logic && !correct && !busy}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", v)}
              disabled={
                correct ||
                busy ||
                (type === "bridge" && values.includes(v)) ||
                (route && !walk(p, [...values, v])) ||
                (!logic && type !== "pick" && values.length >= max)
              }
              aria-pressed={type === "pick" && values[0] === v}
              onClick={() => pick(v)}
            >
              {type === "market" ? "🪙 " : null}
              {route ? v.replace("2", " ×2") : v}
              {type === "island" ? " · " + p.prices[choices.indexOf(v)] : null}
            </button>
          ))}
        </div>
      )}
      {correct ? (
        <div className="wild-correct">
          <div role="status">
            <strong>
              <Check size={21} /> Correct!
            </strong>
            {p.why}
          </div>
          <button
            className="primary"
            autoFocus
            disabled={busy}
            onClick={submit}
          >
            {r.step + 1 === r.count ? "Submit" : "Next"}{" "}
            <ChevronRight size={19} />
          </button>
        </div>
      ) : (
        <>
          {r.misses > 0 && (
            <p className="wild-feedback" role="status">
              Try another way. {p.hint}
            </p>
          )}
          {(hints > 0 || r.misses > 1) && (
            <p className="wild-hint">
              {hints > 1 || r.misses > 1 ? p.why : p.hint}
            </p>
          )}
          <div className="choices battle-actions">
            <button
              aria-label="Undo"
              disabled={!values.length || busy}
              onClick={() => {
                set(logic ? [] : values.slice(0, -1));
                if (logic) select(0);
              }}
            >
              <Undo2 />
            </button>
            <button
              onClick={() => {
                set([]);
                hide(false);
                select(0);
              }}
              disabled={busy}
            >
              <RotateCcw size={17} />
              Reset
            </button>
            <button onClick={() => hint(hints + 1)} disabled={hints >= 2}>
              <Lightbulb size={17} />
              {hints ? "More help" : "Hint"}
            </button>
            <button
              className="primary"
              disabled={!ready || busy}
              onClick={checkAnswer}
            >
              {p.x
                ? "Cast spell"
                : type === "bridge"
                  ? "Cross bridge"
                  : route
                    ? "Finish route"
                    : "Check answer"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
