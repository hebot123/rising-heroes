import React, { useState } from "react";
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
function Clock({ value }) {
  const [hour, minute] = value.split(":").map(Number);
  return (
    <svg viewBox="0 0 110 110" width="110" role="img" aria-label={value}>
      <circle
        cx="55"
        cy="55"
        r="51"
        fill="white"
        stroke="#354468"
        strokeWidth="4"
      />
      {times(12, (i) => (
        <text
          key={i}
          x={55 + 39 * Math.sin((i * Math.PI) / 6)}
          y={59 - 39 * Math.cos((i * Math.PI) / 6)}
          fontSize="11"
          textAnchor="middle"
          fill="#283759"
        >
          {i || 12}
        </text>
      ))}
      <path
        d="M55 55 V32"
        transform={"rotate(" + (hour * 30 + minute / 2) + " 55 55)"}
        stroke="#372852"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M55 55 V21"
        transform={"rotate(" + minute * 6 + " 55 55)"}
        stroke="#00796c"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="55" cy="55" r="4" fill="#f69139" />
    </svg>
  );
}
function ArrayGarden({ rows, cols }) {
  const [highlight, set] = useState(-1);
  const size = Math.min(28, 210 / rows, 305 / Math.max(1, cols));
  return (
    <div className="array-garden" style={{ "--unit": size + "px" }}>
      {times(rows, (i) => (
        <button
          aria-label={"Highlight row " + (i + 1)}
          aria-pressed={highlight === i}
          key={i}
          onClick={() => set(highlight === i ? -1 : i)}
        >
          {cols ? times(cols, (j) => <i key={j} />) : <small>empty</small>}
        </button>
      ))}
    </div>
  );
}
export function GardenPlot({ rows, cols }) {
  const [marked, mark] = useState([]);
  return (
    <div className="orchard">
      {times(rows, (i) => (
        <button
          key={i}
          aria-pressed={marked.includes(i)}
          aria-label={"Count tree " + (i + 1)}
          onClick={() =>
            mark(
              marked.includes(i)
                ? marked.filter((x) => x !== i)
                : [...marked, i],
            )
          }
        >
          <svg viewBox="0 0 92 98" width="72" aria-hidden="true">
            <ellipse cx="46" cy="90" rx="28" ry="6" fill="#b5d9ab" />
            <path d="M41 90L43 45H49L52 90Z" fill="#8a542a" />
            <path
              d="M12 35Q4 14 29 15Q47 -9 62 15Q91 12 80 39Q100 74 49 71Q-3 78 12 35"
              fill={marked.includes(i) ? "#307b6a" : "#69ac59"}
              stroke="#20684a"
              strokeWidth="2"
            />
            {times(cols, (j) => {
              const row = Math.floor(j / 3),
                count = Math.min(3, cols - 3 * row),
                cx = 46 + ((j % 3) - (count - 1) / 2) * 18,
                cy = 24 + row * 17;
              return (
                <g key={j}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="7"
                    fill="#fc6853"
                    stroke="#9a3635"
                  />
                  <circle cx={cx - 2} cy={cy - 2} r="2" fill="#ffd999" />
                </g>
              );
            })}
          </svg>
        </button>
      ))}
    </div>
  );
}
export function MathScene({ question: q }) {
  const vals = (q.match(/\d+/g) || []).map(Number);
  const [x, y, z] = vals;
  const equation = /^\d+ [×÷+−] \d+$/.test(q);
  let title = q.split("\n\n").at(-1),
    pic;
  if (equation && q.includes("×")) {
    title =
      "A dragon guards " +
      x +
      " rows of gems. Each row holds " +
      y +
      ". How many gems are there?";
    pic = <ArrayGarden rows={x} cols={y} />;
    if (y > 0 && y <= 9 && x <= 9 && (x + y) % 3 === 0) {
      title =
        "All " +
        x +
        " trees have the same number of apples. Count one tree. How many apples grow in the orchard?";
      pic = <GardenPlot rows={x} cols={y} />;
    } else if (y > 0 && x >= 3 && x <= 10 && (x + y) % 3 === 1) {
      const covered = Math.floor(x / 2);
      title =
        "Every chest holds " +
        y +
        " gems. Some are still locked. How many gems are in all " +
        x +
        " chests?";
      pic = (
        <div className="chest-groups">
          {times(x, (i) => (
            <span key={i}>{i < covered ? "🔒" : <strong>{y} 💎</strong>}</span>
          ))}
        </div>
      );
    } else if (y > 0 && x > 5) {
      title =
        "The first 5 rows are blue. Every row has " +
        y +
        " gems. How many gems are in both colors together?";
    }
  } else if (q.includes("bikes with")) {
    pic = (
      <div className="math-objects">
        {times(x, (i) => (
          <span key={i}>🚲</span>
        ))}
      </div>
    );
  } else if (
    (equation && q.includes("÷")) ||
    q.startsWith("Share ") ||
    q.startsWith("Pack ") ||
    q.includes("× ? =")
  ) {
    const missing = q.includes("× ?"),
      total = missing ? y : x,
      groups = missing ? x : y;
    const bags = q.startsWith("Pack ");
    if (equation)
      title =
        "Share " +
        x +
        " gems equally among " +
        y +
        " chests. How many gems belong in each?";
    if (missing)
      title =
        "Each crate has " +
        x +
        " apples. You have " +
        y +
        " apples in all. How many crates are full?";
    pic = (
      <div>
        <strong>
          {missing || bags ? "🍎" : "💎"} {total} in all
        </strong>
        <div className="math-objects">
          {bags || missing ? (
            <>
              <span>📦 {groups}</span> × <span>?</span>
            </>
          ) : (
            times(groups, (i) => <span key={i}>🧰 ?</span>)
          )}
        </div>
      </div>
    );
  } else if (equation) {
    const plus = q.includes("+");
    title = plus
      ? "Two teams collect stars. How many stars do they have together?"
      : "You spend " + y + " stars from a stash of " + x + ". How many remain?";
    pic = (
      <div className="part-bar">
        <b>⭐ {plus ? "?" : x}</b>
        <div>
          <span style={{ flex: plus ? x : x - y }}>{plus ? x : "?"}</span>
          <span style={{ flex: y }}>{y}</span>
        </div>
      </div>
    );
  } else if (q.startsWith("Round ")) {
    const lower = Math.floor(x / y) * y,
      offset = 20 + (280 * (x - lower)) / y;
    pic = (
      <svg viewBox="0 0 320 78" width="100%" style={{ maxWidth: 420 }}>
        <path
          d="M20 40H300 M20 31V49 M160 34V46 M300 31V49"
          stroke="#374263"
          strokeWidth="2"
        />
        <circle cx={offset} cy="40" r="6" fill="#7750c9" />
        {[
          [lower, 20, 68],
          [x, offset, 21],
          [lower + y, 300, 68],
        ].map(([label, pos, top], i) => (
          <text
            textAnchor="middle"
            key={i}
            x={pos}
            y={top}
            fill="#342867"
            fontSize="15"
          >
            {label}
          </text>
        ))}
      </svg>
    );
  } else if (q.includes("acorns."))
    pic = (
      <div className="math-objects">
        <span>🌳 {x}</span> + <span>🐿️ {y}</span> − <span>🕳️ {z}</span>
      </div>
    );
  else if (q.startsWith("You pay $1"))
    pic = (
      <div className="math-objects">
        <span>💵 $1</span>
        <span>🍎 {y}¢</span>
        <span>🍐 {z}¢</span>
      </div>
    );
  else if (q.startsWith("Your shift"))
    pic = (
      <div className="time-pair">
        {q.match(/\d+:\d+/g).map((t) => (
          <div key={t}>
            <Clock value={t} />
            <b>{t}</b>
          </div>
        ))}
      </div>
    );
  else if (q.includes("rectangle")) {
    const fence = q.startsWith("A garden"),
      unit = Math.min(32, 215 / Math.max(x, y));
    pic = (
      <div className="math-lot">
        <div
          style={{
            width: x * unit,
            height: y * unit,
            backgroundSize: unit + "px " + unit + "px",
          }}
          className={fence ? "fence" : ""}
        >
          <b>
            {x} {fence ? "m" : "ft"}
          </b>
          <small>
            {y} {fence ? "m" : "ft"}
          </small>
        </div>
      </div>
    );
  } else if (
    q.startsWith("Choose the sign") ||
    q.includes("Find the missing number")
  ) {
    const [a, b, c, d] = vals;
    pic = (
      <div className="fraction-bars">
        {[
          [a, b],
          [d ? c : 0, d || c],
        ].map(([top, count], j) => (
          <div key={j}>
            {times(count, (i) => (
              <i key={i} className={i < top ? "shaded" : ""} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      <h3 data-question={q}>{title}</h3>
      {pic && (
        <div className="math-picture">
          {pic}
          {equation && (
            <details>
              <summary>Show the number sentence</summary>
              <b>{q} = ?</b>
            </details>
          )}
        </div>
      )}
    </>
  );
}
