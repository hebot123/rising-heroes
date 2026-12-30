import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  Coins,
  Gift,
  BookHeart,
  Sparkles,
  Check,
  LockKeyhole,
  Heart,
  Moon,
  Sun,
} from "lucide-react";
import { dateKey } from "./ledger.js";
import {
  campView,
  companions,
  portraits,
  rarity,
  tiers,
  furniture,
} from "./camp.js";
export const campPages = [
  "Treehouse",
  "Adventure board",
  "Mystery egg",
  "Camp shop",
  "Card album",
];
const prompts = [
  "Draw a door to a secret world.",
  "Build a tiny fort for a toy.",
  "Invent a new flavor of ice cream.",
  "Make a pattern with five things.",
  "Give a toy a funny new voice.",
  "Draw a map of a hidden island.",
  "Tell a story about a lost star.",
];
const spots = [
  [26, 22],
  [73, 42],
  [49, 29],
  [10, 51],
  [88, 20],
  [34, 41],
  [62, 19],
];
const indexFor = (day) => Math.floor(Date.parse(day) / 86400000) % spots.length;
const petName = (c) => c.name || companions[c.pet - 13];
const count = (c) => Object.keys(c.cards).length;
function Art({ id, card = false }) {
  return (
    <span
      aria-hidden="true"
      className={card ? "portrait" : "prop"}
      style={{
        backgroundPosition:
          ((id % 4) * 100) / 3 + "% " + (Math.floor(id / 4) * 100) / 3 + "%",
      }}
    />
  );
}
function Balance({ c }) {
  return (
    <span className="camp-coins">
      <Coins size={21} />
      {c.coins} Adventure Coins
    </span>
  );
}
export function CampMap({ s, now, nav, send, busy, payday }) {
  const day = dateKey(s, now),
    c = campView(s, day),
    { done, chest, bonus } = c.today;
  const [x, y] = spots[indexFor(day)];
  const free = !chest || (!bonus && done.length >= 3);
  return (
    <div className="camp">
      <div className="camp-head">
        <div>
          <h1>Starlands</h1>
          <small>Base Camp · Payday on {payday}</small>
        </div>
        <div className="camp-tools">
          <Balance c={c} />
          <button className="camp-cta" onClick={() => nav("Card album")}>
            {free ? <Gift /> : <BookHeart />}
            {free ? "Free card" : "Card album"} · {count(c)}/16
          </button>
        </div>
      </div>
      <div className="village">
        <div className="camp-locations">
          {["Treehouse", "Board", c.pet ? "Buddy" : "Egg", "Shop"].map(
            (title, i) => (
              <button
                key={i}
                style={{ left: [15, 39, 60, 85][i] + "%" }}
                onClick={() => nav(campPages[i])}
              >
                <b>{title}</b>
                <span>
                  {
                    [
                      "Decorate",
                      Math.min(3, done.length) + "/3 done",
                      c.pet
                        ? petName(c)
                        : c.warmth === 3
                          ? "Hatch!"
                          : c.warmth + "/3 warm",
                      "New things",
                    ][i]
                  }
                </span>
              </button>
            ),
          )}
        </div>
        {!done.includes("find") && (
          <button
            aria-label="Find the sparkle"
            disabled={busy}
            className="firefly"
            style={{ left: x + "%", top: y + "%" }}
            onClick={() =>
              send(
                { type: "campFind", day },
                null,
                "A firefly left you 5 Adventure Coins!",
              )
            }
          >
            <Sparkles />
          </button>
        )}
      </div>
    </div>
  );
}
export function CampPage({ s, now, nav, page, send, busy }) {
  const day = dateKey(s, now),
    c = campView(s, day);
  const props = { c, day, nav, send, busy };
  const Body = [Room, Board, Nest, Shop, Album][campPages.indexOf(page)];
  return (
    <div className="camp">
      <div className="camp-head">
        <button onClick={() => nav("Today")}>
          <ArrowLeft />
          Back to camp
        </button>
        <Balance c={c} />
      </div>
      <h1>{page === "Mystery egg" && c.pet ? "My buddy" : page}</h1>
      <Body {...props} />
    </div>
  );
}
function Board({ c, day, nav, send, busy }) {
  const { done, bonus } = c.today;
  function go(page) {
    nav(page);
    if (page === "Today")
      requestAnimationFrame(() =>
        document.getElementById("quests")?.scrollIntoView({ block: "center" }),
      );
  }
  return (
    <>
      <p>
        Pick any three for a bonus card. Each adventure earns 5 coins
        {!c.pet && c.warmth < 3 ? " and warms your egg" : ""}.
      </p>
      <section className="camp-list">
        {[
          ["find", "Find a sparkle in Base Camp.", "Look", "Today"],
          ["room", "Move a toy in your treehouse.", "Decorate", "Treehouse"],
          [
            "quest",
            "Finish a quest or have a mission verified.",
            "Quests",
            "Today",
          ],
          [
            "puzzle",
            "Solve a game puzzle or win a trail challenge.",
            "Play",
            "Wilds",
          ],
          ["create", prompts[indexFor(day)], "I did it"],
        ].map(([key, name, label, place]) => (
          <div key={key}>
            <b>{name}</b>
            {done.includes(key) ? (
              <span className="camp-coins">
                <Check />
                +5
              </span>
            ) : (
              <button
                disabled={busy}
                onClick={() =>
                  place
                    ? go(place)
                    : send(
                        { type: "campCreate", day },
                        null,
                        "+5 Adventure Coins!",
                      )
                }
              >
                {label}
              </button>
            )}
          </div>
        ))}
      </section>
      <div className="camp-head">
        <b>
          {Math.min(3, done.length)}/3 adventures ·{" "}
          {bonus
            ? "Bonus opened"
            : done.length >= 3
              ? "Bonus ready!"
              : "Keep exploring"}
        </b>
        <button className="camp-cta" onClick={() => nav("Card album")}>
          Card album
        </button>
      </div>
    </>
  );
}
function Album({ c, send, busy, nav }) {
  const { latest, bonus, chest, done } = c.today;
  const last = c.today[latest];
  const [chosen, select] = useState(null);
  const current = chosen ?? last?.id;
  const draw = (type) => {
    select(null);
    send({ type });
  };
  return (
    <>
      <div className="camp-feature">
        {current != null ? (
          <div className={"collector r" + rarity(current).start}>
            <Art card id={current} />
            <h2>{portraits[current]}</h2>
            <b>{rarity(current).name}</b>
          </div>
        ) : (
          <Gift size={88} />
        )}
        <div aria-live="polite">
          <h2>{count(c)} of 16 forest friends</h2>
          {last && chosen === null && (
            <p>
              {last.duplicate
                ? "Another " + portraits[last.id] + "! +5 Adventure Coins"
                : "You found " + portraits[last.id] + "!"}
            </p>
          )}
          <p>
            One free card each day. Finish three adventures for another. Extra
            copies earn 5 coins.
          </p>
          <div className="camp-tools">
            {!chest && (
              <button
                className="camp-cta"
                disabled={busy}
                onClick={() => draw("campChest")}
              >
                Open daily card
              </button>
            )}
            {!bonus && done.length >= 3 && (
              <button
                className="camp-cta"
                disabled={busy}
                onClick={() => draw("campBonus")}
              >
                Open bonus card
              </button>
            )}
            {bonus && chest && <b>Both cards opened today!</b>}
            <button onClick={() => nav("Adventure board")}>
              Adventure board
            </button>
          </div>
        </div>
      </div>
      <h2>Chance per card</h2>
      <div className="odds">
        {tiers.map((t) => (
          <span key={t.start} className={"r" + t.start}>
            {t.name} {t.odds}%
          </span>
        ))}
      </div>
      <div className="camp-grid">
        {portraits.map((name, id) => (
          <button
            key={name}
            className={"collector r" + rarity(id).start}
            disabled={!c.cards[id]}
            onClick={() => {
              select(id);
              window.scrollTo(0, 0);
            }}
          >
            {c.cards[id] ? (
              <Art card id={id} />
            ) : (
              <span className="unknown">
                <LockKeyhole />
              </span>
            )}
            <b>{c.cards[id] ? name : "No. " + (id + 1)}</b>
            <small>
              {rarity(id).name}
              {c.cards[id] > 1 ? " ×" + c.cards[id] : ""}
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
function Nest({ c, nav, send, busy }) {
  return (
    <div className="camp-feature">
      <Art id={c.pet || 12} />
      {c.pet ? (
        <div>
          <h2>{petName(c)}</h2>
          <p>
            Your {companions[c.pet - 13].toLowerCase()} lives in the treehouse.
            Tap your buddy to play!
          </p>
          <form
            className="camp-tools"
            onSubmit={(e) => {
              e.preventDefault();
              send(
                { type: "campName", name: e.target.elements.nickname.value },
                null,
                "Name saved!",
              );
            }}
          >
            <input
              name="nickname"
              aria-label="Buddy name"
              placeholder="Choose a name"
              maxLength={20}
              required
              defaultValue={c.name}
            />
            <button disabled={busy}>Save name</button>
          </form>
          <button className="camp-cta" onClick={() => nav("Treehouse")}>
            Visit treehouse
          </button>
        </div>
      ) : (
        <div>
          <h2>Who’s hiding inside?</h2>
          <p>
            Finish three board adventures to hatch your buddy. Your egg stays
            warm overnight.
          </p>
          <div className="camp-tools">
            {[1, 2, 3].map((n) => (
              <Heart key={n} fill={c.warmth >= n ? "currentColor" : "none"} />
            ))}
            {c.warmth}/3 warm
          </div>
          {c.warmth === 3 ? (
            <button
              className="camp-cta"
              disabled={busy}
              onClick={() => send({ type: "campHatch" })}
            >
              Hatch my egg
            </button>
          ) : (
            <button onClick={() => nav("Adventure board")}>
              Adventure board
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function Shop({ c, nav, busy, send }) {
  return (
    <>
      <p>
        Adventure Coins are just for play. Earn 2 per quest, 5 per verified
        mission and 5 per board adventure. Your wallet stays the same.
      </p>
      <div className="camp-tools">
        <button onClick={() => nav("Treehouse")}>Visit treehouse</button>
        <button onClick={() => nav("Adventure board")}>Adventure board</button>
      </div>
      <div className="camp-grid">
        {furniture.map(([name, price], id) => (
          <div className="camp-product" key={id}>
            <Art id={id} />
            <h3>{name}</h3>
            {c.owned.includes(id) ? (
              <span>
                <Check size={16} /> Owned
              </span>
            ) : (
              <button
                aria-label={"Buy " + name + " for " + price + " coins"}
                disabled={busy || price > c.coins}
                onClick={() =>
                  send(
                    { type: "campBuy", target: id },
                    null,
                    name + " is in your treehouse basket!",
                  )
                }
              >
                <Coins size={18} />
                Buy · {price}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

const sizes = [26, 18, 19, 34, 13, 19, 14, 14, 10, 13, 21, 15, 13, 15, 15, 15];
const reactions = [
  "A perfect spot for a nap…",
  "Boing! This seat is springy!",
  "Tea for two?",
  "A tiny star is sewn into the rug.",
  "A leaf just waved at you!",
  "You found a secret bookmark!",
  "Click!",
  "The fish blows you a bubble.",
  "A berry for you and one for me!",
  "Bear hug!",
  "♪ Do, mi, sol! ♫",
  "You spotted a shooting star!",
];
function openSpot(layout) {
  // Leave space in the center for the egg to hatch.
  const spots = [
    [16, 69],
    [85, 72],
    [50, 79],
    [32, 56],
    [66, 52],
    [14, 42],
    [86, 43],
  ];
  const clearance = ([x, y]) =>
    Math.min(
      ...Object.entries(layout)
        .filter(([id]) => id !== "3")
        .map(([, [a, b]]) => Math.hypot(x - a, ((y - b) * 9) / 16)),
      Math.hypot(x - 52, ((y - 65) * 9) / 16),
    );
  return spots.sort((a, b) => clearance(b) - clearance(a))[0];
}
function Room({ c, send, busy, nav }) {
  const [picked, pick] = useState(null),
    [night, setNight] = useState(false),
    [drag, setDrag] = useState(null),
    [line, say] = useState("");
  const start = useRef(null);
  const label = (id) => (id === c.pet ? petName(c) : furniture[id][0]);
  const play = (id) => {
    pick(id);
    if (id === 6 || id === 11) setNight((n) => !n);
    say(
      id === c.pet
        ? petName(c) +
            [" wants a cuddle!", " did a little dance!", " found a cookie!"][
              Math.floor(Math.random() * 3)
            ]
        : reactions[id],
    );
  };
  function place(id, x, y) {
    pick(id);
    say("");
    send(
      { type: "campMove", target: id, x, y },
      null,
      c.today.done.includes("room")
        ? null
        : "Room adventure complete! +5 coins",
    );
  }
  function pointer(e, id) {
    const el = e.currentTarget;
    if (!e.isPrimary || e.button !== 0 || busy) return;
    el.setPointerCapture(e.pointerId);
    start.current = {
      id,
      px: e.clientX,
      py: e.clientY,
      box: el.parentElement.getBoundingClientRect(),
    };
  }
  function move(e, end) {
    const d = start.current;
    if (!d || !e.isPrimary) return;
    const dx = e.clientX - d.px,
      dy = e.clientY - d.py;
    if (end) {
      start.current = null;
      setDrag(null);
    }
    if (Math.hypot(dx, dy) < 5) {
      if (end) play(d.id);
      return;
    }
    const [ox, oy] = c.layout[d.id],
      x = ox + (100 * dx) / d.box.width,
      y = oy + (100 * dy) / d.box.height;
    const limit = (n) => Math.min(100, Math.max(0, Math.round(n * 10) / 10));
    if (end) place(d.id, limit(x), limit(y));
    else setDrag({ id: d.id, xy: [limit(x), limit(y)] });
  }
  return (
    <>
      <div className="camp-head">
        <span>Drag things around. Tap to play!</span>
        <button onClick={() => setNight(!night)}>
          {night ? <Sun /> : <Moon />}
          {night ? "Day" : "Night"}
        </button>
      </div>
      <div className={"room-scene" + (night ? " evening" : "")}>
        {Object.entries(c.layout).map(([key, coords]) => {
          const id = Number(key),
            [x, y] = drag?.id === id ? drag.xy : coords;
          const edge = sizes[id] / 2;
          return (
            <button
              key={key}
              className="room-object"
              disabled={busy}
              aria-label={label(id)}
              aria-pressed={id === picked}
              style={{
                width: sizes[id] + "%",
                left: "clamp(" + edge + "%," + x + "%," + (100 - edge) + "%)",
                top:
                  "clamp(" +
                  (edge * 16) / 9 +
                  "%," +
                  y +
                  "%," +
                  (100 - (edge * 16) / 9) +
                  "%)",
                zIndex:
                  drag?.id === id
                    ? 200
                    : id === 3
                      ? 0
                      : picked === id
                        ? 180
                        : id === c.pet
                          ? 150
                          : Math.round(y) + 1,
              }}
              onPointerDown={(e) => pointer(e, id)}
              onPointerMove={(e) => move(e, false)}
              onPointerUp={(e) => move(e, true)}
              onPointerCancel={() => {
                start.current = null;
                setDrag(null);
              }}
              onClick={(e) => {
                if (e.detail === 0) play(id);
              }}
              onKeyDown={(e) => {
                const delta = {
                  ArrowUp: [0, -4],
                  ArrowDown: [0, 4],
                  ArrowLeft: [-4, 0],
                  ArrowRight: [4, 0],
                }[e.key];
                if (delta) {
                  e.preventDefault();
                  place(
                    id,
                    Math.max(0, Math.min(100, x + delta[0])),
                    Math.max(0, Math.min(100, y + delta[1])),
                  );
                }
              }}
            >
              <Art id={id} />
            </button>
          );
        })}
      </div>
      <div className="camp-head" aria-live="polite">
        <b>
          {line ||
            (picked != null
              ? label(picked) + " is here!"
              : "Choose a toy from your basket.")}
        </b>
        {picked != null && c.layout[picked] && (
          <button
            disabled={busy}
            onClick={() => {
              send({ type: "campStore", target: picked });
              say("");
              pick(null);
            }}
          >
            Put away {label(picked)}
          </button>
        )}
      </div>
      <section>
        <div className="camp-head">
          <h2>My basket</h2>
          <button onClick={() => nav("Camp shop")}>Camp shop</button>
        </div>
        <div className="camp-tools basket">
          {c.owned.map((id) => (
            <button
              key={id}
              disabled={busy}
              aria-label={(c.layout[id] ? "Select " : "Place ") + label(id)}
              onClick={() =>
                c.layout[id] ? play(id) : place(id, ...openSpot(c.layout))
              }
            >
              <Art id={id} />
              {c.layout[id] ? "Select" : "Place"}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
