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
    title = `Each row has ${y} ${y === 1 ? "gem" : "gems"}. How many gems are there in all?`;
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
        (y === 1 ? " gem." : " gems.") +
        " How many gems are in all " +
        x +
        " chests?";
      pic = (
        <div className="chest-groups">
          {times(x, (i) => (
            <span key={i}>{i < covered ? "🔒" : <strong>{y} 💎</strong>}</span>
          ))}
        </div>
      );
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

export function VisualClue({ model: m }) {
  const strip = (n, d, caption) => (
    <div className="skill-strip" aria-label={caption}>
      {times(d, (i) => (
        <span key={i} className={i < n ? "filled" : ""}>
          {m.unknown ? "?" : i < n ? m.symbol : ""}
        </span>
      ))}
    </div>
  );
  let body;
  switch (m.type) {
    case "chart":
      body = (
        <table>
          <caption>{m.title}</caption>
          <tbody>
            {m.rows.map(([name, value], i) => (
              <tr key={i}>
                <th scope="row">{name}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
      break;
    case "key":
      body = (
        <>
          <b>Reading log</b>
          <div
            className="book-key"
            role="img"
            aria-label={m.count + " book symbols"}
          >
            {m.symbol.repeat(m.count)}
          </div>
          <div>
            {m.symbol} = {m.unit} books
          </div>
        </>
      );
      break;
    case "grid":
    case "array": {
      const seats = m.type === "array";
      body = (
        <>
          <div
            className={"clue-grid " + (seats ? "seats" : "floor")}
            role="img"
            aria-label={
              m.rows +
              " rows of " +
              m.cols +
              (seats ? " seats" : " squares, first row shaded")
            }
            style={{
              gridTemplateColumns: "repeat(" + m.cols + ",1fr)",
              maxWidth: m.cols * 31,
            }}
          >
            {times(m.rows * m.cols, (i) => (
              <i
                key={i}
                style={
                  seats
                    ? {
                        background:
                          i % m.cols < m.split ? "#38739b" : "#8452c5",
                        transform:
                          "translateX(" +
                          (i % m.cols < m.split ? -4 : 4) +
                          "px)",
                      }
                    : { background: i < m.cols ? "#319583" : "#fff" }
                }
              />
            ))}
          </div>
          <b>{seats ? "🎭 Stage" : "Each square fits one tile"}</b>
        </>
      );
      break;
    }
    case "strip":
      body = (
        <>
          <b>{m.label}</b>
          {strip(
            m.fill,
            m.count,
            m.unknown
              ? m.count + " equal pieces"
              : m.fill + " shaded sections out of " + m.count,
          )}
        </>
      );
      break;
    case "line":
      body = (
        <svg
          viewBox="0 0 320 73"
          role="img"
          aria-label={
            "A line in " +
            m.count +
            " equal parts with a dot " +
            m.fill +
            " spaces after zero"
          }
        >
          <path d="M20 30H300" stroke="#382f62" strokeWidth="3" />
          {times(m.count + 1, (i) => (
            <path
              key={i}
              d={"M" + (20 + (i * 280) / m.count) + " 20v20"}
              stroke="#382f62"
              strokeWidth="3"
            />
          ))}
          <circle
            cx={20 + (280 * m.fill) / m.count}
            cy="30"
            r="8"
            fill="#713ccc"
            stroke="white"
            strokeWidth="2"
          />
          <text x="15" y="62">
            0
          </text>
          <text x="296" y="62">
            1
          </text>
        </svg>
      );
      break;
    case "double":
      body = (
        <>
          {strip(m.fill, m.count, m.fill + " of " + m.count + " parts shaded")}
          {strip(0, m.count * 2, 2 * m.count + " blank sections")}
        </>
      );
      break;
    case "pair":
      body = m.parts.map(([n, d]) => (
        <div key={d}>
          {n}/{d}
          {strip(n, d, n + " out of " + d + " parts shaded")}
        </div>
      ));
      break;
    case "fence": {
      const w = m.w * 22,
        h = m.h * 22;
      body = (
        <svg
          viewBox={"0 0 300 " + (h + 82)}
          role="img"
          aria-label={
            "Garden " +
            m.w +
            " meters wide and " +
            m.h +
            " meters tall, wall across the top"
          }
        >
          <g transform={"translate(" + (150 - w / 2) + " 38)"}>
            <rect
              width={w}
              height={h}
              fill="#bde5b3"
              stroke="#206958"
              strokeWidth="4"
              strokeDasharray="7 4"
            />
            <path d={"M-4 0h" + (w + 8)} stroke="#87562d" strokeWidth="12" />
            <text x={w / 2} y="-14" textAnchor="middle">
              Wall
            </text>
            <text x={w + 9} y={h / 2 + 5}>
              {m.h} m
            </text>
            <text x={w / 2} y={h + 25} textAnchor="middle">
              {m.w} m
            </text>
          </g>
        </svg>
      );
      break;
    }
    default:
      return null;
  }
  return <div className="visual-clue">{body}</div>;
}
