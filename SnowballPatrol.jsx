import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Pause, Delete, X, Star, Heart, Play } from "lucide-react";
import { begin, fire, tick, wave, settings, signs, modes } from "./snowball";
import "./snowball.css";

function Landscape() {
  return (
    <svg
      className="cp-hills"
      viewBox="0 0 800 190"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="#80cfc7"
        d="M0 28Q105 0 240 106T515 98Q698 -8 800 50V190H0Z"
      />
      <path fill="#48acaa" d="M0 88Q130 35 340 127T800 73V190H0Z" />
      {Array.from({ length: 32 }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" +
            i * 26 +
            " 192) scale(" +
            (0.55 + ((i * 7) % 9) / 15) +
            ")"
          }
        >
          <path
            fill={i % 2 ? "#247887" : "#288f8b"}
            d="M0 -110L-19 -63H-12L-30 -27H-20L-36 0H36L20 -27H30L12 -63H19Z"
          />
          <path fill="#ecfcff" d="M0 -110L-18 -65L-3 -74L5 -67L18 -65Z" />
          <path
            fill="#155775"
            opacity=".45"
            d="M0 -110V0H36L20 -27H30L12 -63H19Z"
          />
        </g>
      ))}
      <path fill="#164764" d="M0 156Q210 135 400 173Q610 128 800 158V190H0Z" />
    </svg>
  );
}
function Ball({ text, urgent = false, turn = 0 }) {
  return (
    <div className={"cp-ball" + (urgent ? " urgent" : "")}>
      <svg
        viewBox="0 0 100 100"
        style={{ transform: "rotate(" + turn + "deg)" }}
        aria-hidden="true"
      >
        <path fill="#fff" d="M12 35Q22 5 57 9Q29 13 12 35" />
        <path
          fill="#c1e2ff"
          d="M9 57Q26 93 65 84Q85 78 93 54Q88 85 61 92Q20 99 9 57"
        />
        {[
          [22, 30, 4],
          [29, 23, 2],
          [75, 28, 3],
          [65, 20, 2],
          [81, 65, 4],
          [41, 79, 3],
          [21, 67, 2],
        ].map(([cx, cy, r]) => (
          <circle key={cx} cx={cx} cy={cy} r={r} fill="#a0d0ef" />
        ))}
      </svg>
      <b>{text}</b>
    </div>
  );
}
function best(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}
export default function SnowballPatrol({ exit }) {
  const ref = useRef();
  const [level, choose] = useState(0),
    [ops, select] = useState([0, 1]);
  const [s, set] = useState({ phase: "menu" });
  const key = "rh.snowball.best." + level + "." + ops.join("");
  const playing = s.phase === "play",
    stage = playing || s.phase === "pause";
  const start = () => set(begin(level, ops));
  const pause = () =>
    set((v) => (v.phase === "play" ? { ...v, phase: "pause" } : v));
  const input = (k) =>
    set((v) => {
      if (v.phase !== "play") return v;
      if (k === "Enter") return fire(v);
      if (k === "Backspace") return { ...v, value: v.value.slice(0, -1) };
      if (!/^\d$/.test(k) || v.value.length >= 3) return v;
      return { ...v, value: v.value === "0" ? k : v.value + k };
    });
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const hide = () => {
      if (document.hidden) pause();
    };
    const keys = (e) => {
      if (
        !/^(\d|Enter|Backspace)$/.test(e.key) ||
        el.dataset.state !== "play" ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      e.preventDefault();
      if (!e.repeat) input(e.key);
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", pause);
    el.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", pause);
      el.removeEventListener("keydown", keys);
      el.close();
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(),
        dt = (now - last) / 1000;
      last = now;
      if (dt > 1) pause();
      else set((v) => tick(v, dt));
    }, 40);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (s.phase === "done" && s.score > best(key))
      try {
        localStorage.setItem(key, String(s.score));
      } catch {}
  }, [s.phase, key, s.score]);
  const hit = s.flash?.hit;
  const progress = hit ? (s.flash.time - hit.start) / s.seconds : 0;
  const target =
    "calc(" + 88 * progress + "% + var(--ball) * " + (0.5 - progress) + ")";
  const preview = settings(level, 0);
  const menu = () => set({ phase: "menu" });
  return createPortal(
    <dialog
      className="cp"
      ref={ref}
      aria-label="Snowball Patrol"
      data-state={s.phase}
      onCancel={(e) => {
        e.preventDefault();
        if (playing) pause();
        else if (stage) menu();
        else exit();
      }}
    >
      <div className="cp-top">
        <strong>Snowball Patrol</strong>
        {s.phase !== "menu" && (
          <>
            <span>Wave {s.wave + 1}/3</span>
            <span>★ {s.score}</span>
            <span aria-label={s.lives + " lives"}>
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  size={18}
                  fill={i < s.lives ? "#ff8199" : "transparent"}
                />
              ))}
            </span>
          </>
        )}
        {playing ? (
          <button aria-label="Pause" onClick={pause}>
            <Pause />
          </button>
        ) : (
          <button aria-label="Exit Snowball Patrol" onClick={exit}>
            <X />
          </button>
        )}
      </div>
      {stage ? (
        <div className="cp-game">
          <div className="cp-sky" style={{ "--lanes": s.lanes }}>
            <div className="cp-slope" />
            <Landscape />
            <div className="cp-limit" />
            {s.balls.map((c) => {
              const t = (s.elapsed - c.start) / s.seconds;
              return (
                <div
                  className="cp-drop"
                  key={c.id}
                  style={{
                    left: (100 * (c.lane + 0.5)) / s.lanes + "%",
                    top: t * 88 + "%",
                    transform: "translate(-50%," + -100 * t + "%)",
                  }}
                >
                  <Ball text={c.q} turn={t * 720} urgent={t > 0.72} />
                </div>
              );
            })}
            {hit && (
              <svg
                key={hit.id}
                className="cp-shot"
                style={{ top: target, height: "calc(100% - " + target + ")" }}
                aria-hidden="true"
              >
                <line
                  x1="50%"
                  y1="100%"
                  x2={((hit.lane + 0.5) * 100) / s.lanes + "%"}
                  y2="0%"
                  stroke="#fff4a0"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </svg>
            )}
            {hit && (
              <div
                className="cp-burst"
                key={hit.id}
                style={{
                  left: ((hit.lane + 0.5) * 100) / s.lanes + "%",
                  top: target,
                }}
              >
                {[0, 60, 120, 180, 240, 300].map((a) => (
                  <i key={a} style={{ "--angle": a + "deg" }}>
                    ❄
                  </i>
                ))}
                <Star fill="#ffc63c" size={38} />
              </div>
            )}
            {s.flash && (
              <div className="cp-flash" key={s.flash.time}>
                {s.flash.text}
              </div>
            )}
            <div className="cp-cannon">
              <Star size={23} fill="#ffdf54" />
            </div>
          </div>
          <div className="cp-controls">
            <div className="cp-pad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
                <button key={n} onClick={() => input(String(n))}>
                  {n}
                </button>
              ))}
            </div>
            <div className="cp-trigger">
              <output aria-label="Answer">{s.value || "?"}</output>
              <button
                onClick={() => input("Backspace")}
                aria-label="Erase digit"
              >
                <Delete />
              </button>
              <button
                className="cp-fire"
                disabled={!s.value || !s.balls.length}
                onClick={() => input("Enter")}
              >
                <Star fill="currentColor" size={20} />
                Fire
              </button>
            </div>
          </div>
          {s.phase === "pause" && (
            <div className="cp-cover">
              <div className="cp-panel">
                <h2>Paused</h2>
                <button
                  className="primary"
                  onClick={() => set({ ...s, phase: "play" })}
                >
                  Resume
                </button>
                <button onClick={start}>Restart</button>
                <button onClick={menu}>Change settings</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="cp-scroll">
          <Landscape />
          {s.phase === "menu" ? (
            <div className="cp-panel">
              <Ball text="6 × 4" />
              <h2>Protect the grove!</h2>
              <p>
                Snowballs are rolling downhill! Enter any answer and tap Fire
                before it crosses the line. Lose a heart if one rolls past.
              </p>
              <div className="cp-options">
                {modes.map(([name], i) => (
                  <button
                    key={name}
                    aria-pressed={level === i}
                    onClick={() => choose(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <small>
                {preview.seconds} seconds per snowball · {preview.lanes} at a
                time to start
                <br />
                Each wave gets faster.
              </small>
              <div className="cp-options">
                {signs.map((symbol, i) => (
                  <button
                    key={i}
                    aria-label={
                      ["Addition", "Subtraction", "Multiplication", "Division"][
                        i
                      ]
                    }
                    aria-pressed={ops.includes(i)}
                    onClick={() =>
                      select(
                        ops.includes(i)
                          ? ops.filter((o) => o !== i)
                          : [...ops, i].sort(),
                      )
                    }
                  >
                    {symbol}
                  </button>
                ))}
              </div>
              <small>
                {ops.length
                  ? "Pick one or more math signs."
                  : "Choose a math sign to play."}
              </small>
              <button
                className="primary"
                disabled={!ops.length}
                onClick={start}
              >
                <Play size={18} fill="currentColor" />
                Start patrol
              </button>
              <small>Best on this device · {best(key)}</small>
            </div>
          ) : (
            <div className="cp-panel">
              <h2>
                {s.phase === "clear"
                  ? "Wave cleared!"
                  : s.lives
                    ? "Grove protected!"
                    : "Nice try!"}
              </h2>
              <p>
                {s.hits} {s.hits === 1 ? "snowball" : "snowballs"} cleared ·{" "}
                {s.score} points
              </p>
              {s.phase === "clear" ? (
                <>
                  <p>Next wave · {s.seconds - 2} seconds per snowball</p>
                  <button className="primary" onClick={() => set(wave(s))}>
                    Next wave
                  </button>
                </>
              ) : (
                <>
                  <small>
                    Best on this device · {Math.max(best(key), s.score)}
                  </small>
                  {!!s.missed.length && (
                    <div>
                      Practice these
                      <br />
                      {s.missed.map((c, i) => (
                        <div key={i}>
                          {c.q} = {c.answer}
                        </div>
                      ))}
                    </div>
                  )}
                  <button className="primary" onClick={start}>
                    Play again
                  </button>
                </>
              )}
              <button onClick={menu}>Change settings</button>
              <button onClick={exit}>Game room</button>
            </div>
          )}
        </div>
      )}
    </dialog>,
    document.body,
  );
}
