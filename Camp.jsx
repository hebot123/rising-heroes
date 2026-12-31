import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  Coins,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Gift,
  BookHeart,
  Sparkles,
  Check,
  LockKeyhole,
  Heart,
  Moon,
  Sun,
} from "lucide-react";
import { comebacks, skillName } from "./mastery.js";
import { trails } from "./grade3.js";
import { comebackWords } from "./words.js";
import { lands } from "./puzzles.js";
import { dateKey, finished } from "./ledger.js";
import {
  campView,
  lives,
  lifeCost,
  companions,
  snacks,
  stages,
  stageOf,
  petName,
  portraits,
  sets,
  setSize,
  rarity,
  tiers,
  furniture,
  refundWeek,
  refundOffer,
  sizes,
  floorCost,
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

const setFor = (id) => Math.floor(id / setSize);
const count = (c, region) =>
  Object.keys(c.cards).filter((id) => region == null || setFor(id) === region)
    .length;
const ready = (c, i) =>
  i
    ? c.rewards?.[i]?.pending || 0
    : Number(!c.today.chest) +
      Number(!c.today.bonus && c.today.done.length >= 3);
function habitat(id) {
  const region = setFor(id);
  return region === 0
    ? "Base Camp"
    : (region === 1 ? trails : lands)[id % 8][0];
}
export function RegionCard({ s, now, region, send, busy, summary = false }) {
  const c = campView(s, dateKey(s, now));
  if (ready(c, region))
    return (
      <button
        className="primary region-card"
        disabled={busy}
        onClick={() => send({ type: "campRegion", region }, "Card album")}
      >
        <Gift size={20} />
        Open {sets[region].name} card
      </button>
    );
  if (!summary) return null;
  return (
    <small className="region-progress">
      <BookHeart size={18} />
      {count(c, region)}/{setSize} cards ·{" "}
      {c.rewards?.[region]?.day === c.today.day
        ? "Today’s card collected"
        : "Finish a challenge for a card"}
    </small>
  );
}
function Art({ id, card = false, stage = 3 }) {
  if (!card && id >= 33)
    return (
      <span
        className="prop sketch-art"
        aria-hidden="true"
        style={{
          backgroundPosition:
            ((id - 33) % 2) * 100 + "% " + (id >= 35 ? 100 : 0) + "%",
        }}
      />
    );
  if (!card && id >= 17)
    return (
      <span
        className="prop woodland-art"
        aria-hidden="true"
        style={{
          backgroundPosition:
            (((id - 17) % 4) * 100) / 3 +
            "% " +
            (Math.floor((id - 17) / 4) * 100) / 3 +
            "%",
        }}
      />
    );
  if (!card && id >= 13)
    return (
      <span
        className="prop pet-art"
        data-stage={stages[stage]}
        aria-hidden="true"
        style={{
          backgroundPosition:
            ((id - 13) * 100) / 3 + "% " + [null, -2, 44, 94][stage] + "%",
        }}
      />
    );
  const tile = id % setSize;
  return (
    <span
      data-set={card ? setFor(id) : undefined}
      aria-hidden="true"
      className={card ? "portrait" : id === 12 ? "prop egg-art" : "prop"}
      style={{
        backgroundPosition:
          ((tile % 4) * 100) / 3 +
          "% " +
          (Math.floor(tile / 4) * 100) / 3 +
          "%",
      }}
    />
  );
}
function Balance({ c, open }) {
  return (
    <button
      className="camp-coins"
      aria-haspopup="dialog"
      aria-label={c.coins + " Adventure Coins, earn more"}
      onClick={() => open("Earn Adventure Coins")}
    >
      <Coins size={21} />
      <span>{c.coins} Adventure Coins</span>
      <ChevronRight size={17} />
    </button>
  );
}
function goToBoard(nav, id) {
  nav("Today");
  requestAnimationFrame(() =>
    document.getElementById(id)?.scrollIntoView({ block: "start" }),
  );
}
export function EarnCoins({ s, now, nav }) {
  const c = campView(s, dateKey(s, now));
  const quests = s.tasks.filter((t) => !finished(s, t, now)).length;
  const missions = s.jobs.filter((j) => j.status === "open").length;
  const pending = s.jobs.filter((j) => j.status === "pending").length;
  const cards = sets.reduce((n, _, i) => n + ready(c, i), 0);
  const adventures = 5 - c.today.done.length;
  const ways = [
    [
      Sparkles,
      "Adventure board",
      adventures ? adventures + " left today" : "All done for today!",
      5,
      () => nav("Adventure board"),
    ],
    [
      ClipboardCheck,
      "Quests",
      quests ? quests + " left to do" : "No quests left today",
      2,
      () => goToBoard(nav, "quests"),
    ],
    [
      Compass,
      "Missions",
      missions
        ? missions + " open · Earn coins after a parent checks your work."
        : pending
          ? pending + " waiting for a parent"
          : "No open missions",
      5,
      () => goToBoard(nav, "missions"),
    ],
    [
      BookHeart,
      "Card album",
      (cards
        ? cards + (cards === 1 ? " card ready. " : " cards ready. ")
        : "") + "Only extra copies earn coins.",
      5,
      () => nav("Card album"),
    ],
  ];
  return (
    <>
      <p>
        Pick a way to earn coins for the camp shop. Each reward is just for
        play.
      </p>
      <div className="earn-ways">
        {ways.map(([Icon, title, detail, coins, go]) => (
          <button key={title} onClick={go}>
            <Icon />
            <span>
              {title}
              <small>{detail}</small>
            </span>
            <b className="camp-coins">
              <Coins size={17} />+{coins}
            </b>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
    </>
  );
}
export function CampMap({ s, now, nav, send, busy, payday, open }) {
  const day = dateKey(s, now),
    c = campView(s, day),
    { done } = c.today;
  const [x, y] = spots[indexFor(day)];
  const free = sets.some((_, i) => ready(c, i));
  return (
    <div className="camp">
      <div className="camp-head">
        <div>
          <h1>Starlands</h1>
          <small style={{ overflowWrap: "anywhere" }}>
            {s.townName || "Base Camp"} · Payday on {payday}
          </small>
        </div>
        <div className="camp-tools">
          <Balance c={c} open={open} />
          <button className="primary" onClick={() => nav("Card album")}>
            {free ? <Gift /> : <BookHeart />}
            {free ? "Free card" : "Card album"} · {count(c)}/{portraits.length}
          </button>
        </div>
      </div>
      <div className={"village" + (c.foundIn && !c.pet ? " has-egg" : "")}>
        {c.pet && (
          <div className="nest-resident">
            <Art id={c.pet} stage={stageOf(c)} />
          </div>
        )}
        <div className="camp-locations">
          {[
            "Treehouse",
            "Board",
            c.pet ? "Buddy" : c.foundIn ? "Egg" : "Nest",
            "Shop",
          ].map((title, i) => (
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
                      : !c.foundIn
                        ? "Explore"
                        : c.warmth === 3
                          ? "Hatch!"
                          : c.warmth + "/3 warm",
                    "New things",
                  ][i]
                }
              </span>
            </button>
          ))}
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
export function CampPage({
  s,
  now,
  nav,
  page,
  send,
  busy,
  open,
  mastery,
  words,
}) {
  const day = dateKey(s, now),
    c = campView(s, day);
  const props = { s, c, day, nav, send, busy, open, mastery, words };
  const Body = [Room, Board, Nest, Shop, Album][campPages.indexOf(page)];
  return (
    <div className="camp">
      <div className="camp-head">
        <button onClick={() => nav("Today")}>
          <ArrowLeft />
          Back to camp
        </button>
        <Balance c={c} open={open} />
      </div>
      <h1>
        {page !== "Mystery egg"
          ? page
          : c.pet
            ? "My buddy"
            : c.foundIn
              ? "Mystery egg"
              : "The nest"}
      </h1>
      <Body {...props} />
    </div>
  );
}
// Optional. Only skills still being learned appear, and skipping costs nothing.
function ComebackTrail({ s, day, send, open, busy, nav, words }) {
  const due = comebacks(s, day);
  const spelling =
    words && s.school
      ? ["spell", "mean"].flatMap((kind) => comebackWords(s, kind, day)).length
      : 0;
  if (!due.length && !spelling) return null;
  return (
    <section className="camp-list">
      <h2>Comeback Trail</h2>
      <p>Skills ready for a quick check. Pick one if you like.</p>
      {due.map(({ kind, stage, step }) => (
        <div key={kind + "-" + stage}>
          <b>
            {skillName(kind, stage)}
            <small>
              {trails[kind][1]} · +{step + 1} stars
            </small>
          </b>
          <button
            disabled={busy}
            onClick={() => {
              const action = { type: "startFight", kind, stage };
              if (s.fight) open("Start over?", action);
              else send(action, "Battle");
            }}
          >
            Check it
          </button>
        </div>
      ))}
      {spelling > 0 && (
        <div>
          <b>
            School words from earlier lists
            <small>Word Quest · {spelling} to check</small>
          </b>
          <button onClick={() => nav("Word Quest")}>Go</button>
        </div>
      )}
    </section>
  );
}
function Board({ s, c, day, nav, send, busy, open, mastery, words }) {
  const { done, bonus } = c.today;
  return (
    <>
      <p>
        Pick any three for a bonus card and a lifeline. You have {lives(c)}{" "}
        lifelines. Each adventure earns 5 coins
        {c.foundIn && !c.pet && c.warmth < 3 ? " and warms your egg" : ""}.
      </p>
      <section className="camp-list">
        {[
          ["find", "Find a sparkle in Base Camp.", "Look", "Today"],
          ["room", "Move a toy in your treehouse.", "Decorate", "Treehouse"],
          [
            "quest",
            "Finish a quest or have a mission verified.",
            "Quests",
            "quests",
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
                    ? place === "quests"
                      ? goToBoard(nav, place)
                      : nav(place)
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
      {mastery && (
        <ComebackTrail {...{ s, day, send, open, busy, nav, words }} />
      )}
      <div className="camp-head">
        <b>
          {Math.min(3, done.length)}/3 adventures ·{" "}
          {bonus
            ? "Bonus opened"
            : done.length >= 3
              ? "Bonus ready!"
              : "Keep exploring"}
        </b>
        <button className="primary" onClick={() => nav("Card album")}>
          Card album
        </button>
      </div>
    </>
  );
}
function Album({ c, send, busy, nav, day }) {
  const { latest, bonus, chest, done } = c.today;
  const last = c.today[latest];
  const choose = sets.findIndex((_, i) => c.picks?.[i] > 0);
  const [region, switchSet] = useState(
    choose >= 0
      ? choose
      : last
        ? setFor(last.id)
        : Math.max(
            0,
            sets.findIndex((_, i) => ready(c, i)),
          ),
  );
  const [selected, select] = useState(null);
  const picks = c.picks?.[region] || 0;
  const { name, start, page } = sets[region];
  const owned = count(c, region);
  const recent = last && setFor(last.id) === region ? last : null;
  const current =
    selected ??
    recent?.id ??
    Object.keys(c.cards)
      .map(Number)
      .find((id) => setFor(id) === region);
  function open(type) {
    select(null);
    send({ type, region });
  }
  return (
    <>
      <div className="set-picker" role="group" aria-label="Card sets">
        {sets.map((set, i) => (
          <button
            key={set.name}
            aria-pressed={region === i}
            onClick={() => {
              switchSet(i);
              select(null);
            }}
          >
            <b>{set.name}</b>
            <span>
              {count(c, i)}/{setSize}
              {ready(c, i) > 0 && (
                <>
                  <Gift size={17} />
                  {ready(c, i)} ready
                </>
              )}
            </span>
          </button>
        ))}
      </div>
      <div className="camp-feature">
        {current != null ? (
          <div className={"collector r" + rarity(current).start}>
            <Art card id={current} />
            <h2>{portraits[current]}</h2>
            <b>{rarity(current).name}</b>
            <small>{habitat(current)}</small>
          </div>
        ) : (
          <div aria-hidden="true" className={"set-cover cover-" + region}>
            <Gift size={48} />
          </div>
        )}
        <div aria-live="polite">
          <h2>
            {name} · {owned} of {setSize}
          </h2>
          {owned === setSize && <p>Complete set!</p>}
          {recent && selected === null && (
            <p>
              {recent.duplicate
                ? "Another " + portraits[recent.id] + "! +5 Adventure Coins"
                : "You found " + portraits[recent.id] + "!"}
            </p>
          )}
          {region === 0 ? (
            <>
              <p>
                Open a free card every day. Complete three board adventures for
                a bonus.
              </p>
              <div className="camp-tools">
                {!chest && (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => open("campChest")}
                  >
                    Open daily card
                  </button>
                )}
                {!bonus && done.length >= 3 && (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => open("campBonus")}
                  >
                    Open bonus card
                  </button>
                )}
                {bonus && chest && <b>Both cards opened today!</b>}
                <button onClick={() => nav("Adventure board")}>
                  Adventure board
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                Earn a card each day by finishing a daily puzzle, a game or{" "}
                {region === 1 ? "a trail challenge" : "an expedition"} in {name}
                .
              </p>
              <div className="camp-tools">
                {ready(c, region) > 0 ? (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => open("campRegion")}
                  >
                    Open {name} card
                  </button>
                ) : (
                  c.rewards?.[region]?.day === day && (
                    <b>Today’s card collected!</b>
                  )
                )}
                <button onClick={() => nav(page)}>Explore {name}</button>
              </div>
            </>
          )}
          {picks > 0 && owned < setSize && (
            <p>
              <b>You mastered a skill!</b> Choose {picks} missing{" "}
              {picks === 1 ? "card" : "cards"} below.
            </p>
          )}
          <small>Extra copies earn 5 Adventure Coins.</small>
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
        {portraits.slice(start, start + setSize).map((name, i) => {
          const id = start + i;
          return (
            <button
              key={id}
              className={"collector r" + rarity(id).start}
              disabled={!c.cards[id] && (!picks || busy)}
              onClick={() => {
                if (!c.cards[id])
                  send({ type: "campPick", region, target: id });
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
              <b>
                {c.cards[id]
                  ? name
                  : picks
                    ? "Choose " + name
                    : "No. " + (i + 1)}
              </b>
              {region > 0 && <small>{habitat(id)}</small>}
              <small>
                {rarity(id).name}
                {c.cards[id] > 1 ? " ×" + c.cards[id] : ""}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}
export function EggFind({ s, result, nav }) {
  if (!result?.foundEgg || s.camp?.pet || !s.camp?.foundIn) return null;
  return (
    <button className="egg-find" onClick={() => nav("Mystery egg")}>
      <Art id={12} />
      <span>
        You found a mystery egg!<small>Visit the nest in Base Camp</small>
      </span>
      <ChevronRight />
    </button>
  );
}
function BuddyCare({ c, send, busy }) {
  const [game, setGame] = useState(null);
  const [feeding, feed] = useState(false);
  const [note, say] = useState("");
  const name = petName(c);
  function startGame() {
    feed(false);
    setGame({ hiding: Math.floor(Math.random() * 3), checked: [] });
    say("Where is " + name + " hiding? Tap a spot.");
  }
  function look(i) {
    if (i === game.hiding) {
      setGame(null);
      say("You found " + name + "!");
      send({ type: "campPlay" });
    } else {
      setGame({ ...game, checked: [...game.checked, i] });
      say("A little rustle… Try another spot!");
    }
  }
  return (
    <section className={"buddy-care" + (game ? " seeking" : "")}>
      <div className="camp-head">
        <h2>Time together</h2>
        <small>Free to play</small>
      </div>
      {stageOf(c) !== 3 && (
        <small>
          Earn one heart for the first snack and one for the first game each
          day. Your hearts stay if you take a break.
        </small>
      )}
      <div className="camp-tools">
        <button
          onClick={() => {
            feed(true);
            setGame(null);
            say("Choose a snack for " + name + ".");
          }}
          disabled={busy}
        >
          Feed{" "}
          <Heart size={18} fill={c.today.snack ? "currentColor" : "none"} />
        </button>
        <button onClick={startGame} disabled={busy || !!game}>
          Play hide-and-seek{" "}
          <Heart size={18} fill={c.today.played ? "currentColor" : "none"} />
        </button>
      </div>
      <p role="status">
        {note ||
          [
            c.today.snack && "Snack today · " + c.today.snack,
            c.today.played && "You played together today!",
          ]
            .filter(Boolean)
            .join(" · ") ||
          "Pick a snack or play together."}
      </p>
      {feeding && (
        <div className="pet-choices">
          {snacks.map((snack, i) => (
            <button
              disabled={busy}
              key={snack}
              onClick={() => {
                feed(false);
                say(
                  name +
                    [
                      " crunches the apple!",
                      " has a blue nose!",
                      " nibbles the carrot!",
                    ][i],
                );
                send({ type: "campFeed", snack });
              }}
            >
              <span aria-hidden="true">{["🍎", "🫐", "🥕"][i]}</span>
              {snack}
            </button>
          ))}
        </div>
      )}
      {game && (
        <div className="pet-choices">
          {[1, 4, 5].map((id, i) => (
            <button
              disabled={busy || game.checked.includes(i)}
              onClick={() => look(i)}
              key={id}
            >
              <Art id={id} />
              {game.checked.includes(i)
                ? "Empty"
                : ["Chair", "Plant", "Books"][i]}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
function Growth({ c }) {
  const stage = stageOf(c);
  const hearts = c.growth || 0;
  return (
    <div className="growth" aria-live="polite">
      <ol aria-label="Pet stages">
        {stages.map((title, i) => (
          <li key={title} aria-current={i === stage ? "step" : undefined}>
            {title}
          </li>
        ))}
      </ol>
      {stage > 0 && (
        <div className="growth-hearts">
          {Array.from({ length: 6 }, (_, i) => (
            <Heart
              key={i}
              size={20}
              fill={i < hearts ? "currentColor" : "none"}
            />
          ))}
          <b>{hearts}/6</b>
        </div>
      )}
      {stage === 3 ? (
        <small>
          All grown up! You can stay together or let your buddy return to the
          wild.
        </small>
      ) : (
        stage > 0 && (
          <small>
            {3 * stage - hearts} {3 * stage - hearts === 1 ? "heart" : "hearts"}{" "}
            until {stages[stage + 1]}. Only adults can return to the wild.
          </small>
        )
      )}
    </div>
  );
}
function Nest({ c, nav, send, busy, open }) {
  return (
    <>
      {!c.pet && !c.foundIn ? (
        <div className="camp-feature">
          <div className="nest-view" aria-hidden="true" />
          <div>
            <h2>Who will move in?</h2>
            <p>
              Finish a puzzle, a game or a trail challenge. You might find a
              mystery egg along the way!
            </p>
            <div className="camp-tools">
              <button onClick={() => nav("Arena")}>Guardian Grove</button>
              <button onClick={() => nav("Wilds")}>Thinking Wilds</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="camp-feature">
          <Art id={c.pet || 12} stage={stageOf(c)} />
          {c.pet ? (
            <div>
              <h2>{petName(c)}</h2>
              <p>
                Your {companions[c.pet - 13].toLowerCase()} lives in the
                treehouse.{" "}
                {c.foundIn && "You found the egg in " + c.foundIn + "."}
              </p>
              <Growth c={c} />
              <form
                className="camp-tools"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(
                    {
                      type: "campName",
                      name: e.target.elements.nickname.value,
                    },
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
              <button className="primary" onClick={() => nav("Treehouse")}>
                Visit treehouse
              </button>
            </div>
          ) : (
            <div>
              <h2>Who’s hiding inside?</h2>
              <Growth c={c} />
              <p>
                You found this egg in {c.foundIn}! Finish three board adventures
                to hatch your buddy. Your egg stays warm overnight.
              </p>
              <div className="camp-tools">
                {[1, 2, 3].map((n) => (
                  <Heart
                    key={n}
                    fill={c.warmth >= n ? "currentColor" : "none"}
                  />
                ))}
                {c.warmth}/3 warm
              </div>
              {c.warmth === 3 ? (
                <button
                  className="primary"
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
      )}
      {c.pet && <BuddyCare key={c.pet} {...{ c, send, busy }} />}
      {c.journal && (
        <section>
          <h2>Pets I’ve met</h2>
          <div className="camp-tools pet-history">
            {Object.entries(c.journal).map(([id, entry]) => (
              <div key={id}>
                <Art id={Number(id)} />
                <b>{entry.name}</b>
                <small>
                  {companions[id - 13]} · {entry.home}
                </small>
              </div>
            ))}
          </div>
        </section>
      )}
      {stageOf(c) === 3 && (
        <button
          className="release-pet"
          disabled={busy}
          onClick={() =>
            open("Release to the wild?", { id: c.pet, name: petName(c) })
          }
        >
          Release to the wild
        </button>
      )}
    </>
  );
}
export function Lifeline({ c, send, busy, region, target, step, saved }) {
  const buy = !region,
    count = lives(c),
    price = buy || !count ? lifeCost : 0;
  if (saved)
    return (
      <p role="status">
        <Heart size={18} fill="currentColor" /> One more try! Another miss will
        need a new lifeline.
      </p>
    );
  return (
    <div
      style={{
        padding: "12px",
        marginBlock: 12,
        borderRadius: 18,
        background: "#f2edff",
        color: "#483579",
        textAlign: "center",
      }}
    >
      <strong>
        <Heart size={18} fill="currentColor" /> Lifelines · {count}
      </strong>
      <p style={{ marginBlock: 8 }}>
        {buy
          ? "Retry one missed boss question without starting over."
          : "Restart this boss for free or use a lifeline for one more try."}{" "}
        Earn one with three adventures today.
      </p>
      <button
        type="button"
        disabled={busy || price > (c?.coins ?? 15)}
        onClick={() =>
          send(
            {
              type: "campLife",
              mode: buy ? "buy" : "use",
              region,
              target,
              step,
              price,
            },
            null,
            buy ? "Lifeline added!" : "One more try!",
          )
        }
      >
        {buy
          ? "Buy a lifeline"
          : price
            ? "Buy & use a lifeline"
            : "Use a lifeline"}
        {price ? " · " + price + " Adventure Coins" : ""}
      </button>
    </div>
  );
}
function Shop({ c, nav, busy, send, open, day }) {
  const week = refundWeek(day);
  const [preview, tryToy] = useState({});
  return (
    <>
      <Lifeline {...{ c, busy, send }} />
      <p>
        Bigger items cost more Adventure Coins. Tap your coin balance to find
        ways to earn more. Your wallet stays the same.
      </p>
      <div className="camp-tools">
        <button onClick={() => nav("Treehouse")}>Visit treehouse</button>
        {!c.upstairs && (
          <button onClick={() => nav("Treehouse")}>
            Second floor · {floorCost} coins
          </button>
        )}
        <button onClick={() => nav("Adventure board")}>Adventure board</button>
      </div>
      <p>Tap a picture to try it out. Use Buy to add it to your basket.</p>
      <div className="refund-guide">
        <strong>
          {c.fullRefundWeek === week
            ? "90% back until Monday"
            : "One full refund available"}
        </strong>
        <p>
          Your first return each week gives you all your coins back. After that,
          you get 90% back, rounded to the nearest coin. A new week starts
          Monday.
        </p>
      </div>
      {[
        ["Sophie’s designs", 33, 37],
        ["Woodland collection", 17, 33],
        ["Camp favorites", 0, 12],
      ].map(([title, start, end]) => (
        <React.Fragment key={title}>
          <h2>{title}</h2>
          <div className="camp-grid">
            {furniture.slice(start, end).map(([name, price], index) => {
              const id = start + index;
              const offer = refundOffer(c, id, week);
              return (
                <div className="camp-product" key={id}>
                  <button
                    className="try-toy"
                    aria-label={"Preview " + name}
                    onClick={() =>
                      tryToy({ id, count: (preview.count || 0) + 1 })
                    }
                  >
                    <AnimatedToy id={id} action={preview} />
                  </button>
                  <h3>{name}</h3>
                  {offer ? (
                    <>
                      <small>Owned</small>
                      <button
                        disabled={busy}
                        aria-label={
                          "Refund " + name + " for " + offer.coins + " coins"
                        }
                        onClick={() => open("Return this item?", offer)}
                      >
                        Refund · {offer.coins}
                      </button>
                    </>
                  ) : c.owned.includes(id) ? (
                    <span>
                      <Check size={16} /> Owned
                    </span>
                  ) : (
                    <button
                      aria-label={"Buy " + name + " for " + price + " coins"}
                      disabled={busy || price > c.coins}
                      onClick={() =>
                        send(
                          { type: "campBuy", target: id, price },
                          null,
                          name + " is in your treehouse basket!",
                        )
                      }
                    >
                      <Coins size={18} />
                      Buy · {price}
                    </button>
                  )}
                  {!c.owned.includes(id) && price > c.coins && (
                    <small>Save {price - c.coins} more</small>
                  )}
                </div>
              );
            })}
          </div>
        </React.Fragment>
      ))}
    </>
  );
}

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
  null,
  null,
  null,
  null,
  null,
  "A cozy spot for sweet dreams.",
  "Pop! A rainbow of gumballs!",
  "The fireflies are out!",
  "Three, two, one… lift off!",
  "A tiny flower just opened!",
  "You found a pirate’s stash!",
  "Time for a dance party!",
  "A berry bouncy seat!",
  "Splash! The lilies are floating.",
  "The moon is glowing.",
  "Choo choo! Next stop, the grove!",
  "A sweet treat!",
  "Time for a little nap.",
  "A splash of color!",
  "A tiny snowstorm!",
  "Hoot hoot! It’s playtime!",
  "Slurp! A boba pearl popped up the straw.",
  "A soft hug from a heart!",
  "Six slices to share!",
  "Time for a pizza picnic!",
];
const effects = [
  "z",
  "✦",
  "☕",
  "★",
  "🌱",
  "✦",
  "✦",
  "○",
  "🍓",
  "♥",
  "♪",
  "★",
  null,
  null,
  null,
  null,
  null,
  "z",
  "●",
  "✦",
  "✦",
  "🌸",
  "🪙",
  "♫",
  "🍓",
  "○",
  "★",
  "☁",
  "🐝",
  "z",
  "●",
  "❄",
  "♪",
  "●",
  "♥",
  "🍕",
  "✦",
];
function AnimatedToy({ id, action, stage, pet = false }) {
  const active = id === action.id;
  const joining = pet && [10, 23, 29, 17, 20, 27, 31].includes(action.id);
  const moving = active || joining;
  const nap = [17, 29].includes(action.id);
  const motion = nap
    ? "nap"
    : pet
      ? joining || action.count % 2 === 0
        ? "dance"
        : "hop"
      : id === 20
        ? "launch"
        : id === 27
          ? "ride"
          : [10, 23, 31, 32].includes(id)
            ? "dance"
            : "hop";
  const icon = pet ? (nap ? "z" : joining ? "♫" : "♥") : effects[id];
  return (
    <span
      key={moving ? action.count : "idle"}
      className="toy-stage"
      data-motion={moving ? motion : undefined}
    >
      <Art id={id} stage={stage} />
      {moving && (
        <span className="toy-sparks" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <i key={i}>{icon}</i>
          ))}
        </span>
      )}
    </span>
  );
}
function openSpot(layout) {
  if (!Object.keys(layout).length) return [50, 72];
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
function Room(props) {
  const { c, busy, send } = props;
  const [up, setUp] = useState(false);
  const [confirm, ask] = useState(false);
  const upstairs = up && !!c.upstairs;
  return (
    <>
      {c.upstairs ? (
        <div className="camp-tools">
          {["Downstairs", "Upstairs"].map((label, i) => (
            <button
              key={label}
              className={upstairs === !!i ? "primary" : ""}
              aria-pressed={upstairs === !!i}
              disabled={busy}
              onClick={() => setUp(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : (
        <section className="floor-offer">
          <div className="loft-preview" aria-hidden="true" />
          <div>
            <h3>Build a second floor</h3>
            <progress
              aria-label="Second floor savings"
              value={Math.min(c.coins, floorCost)}
              max={floorCost}
            />
            {c.coins < floorCost ? (
              <small>
                {c.coins} / {floorCost} Adventure Coins · Save{" "}
                {floorCost - c.coins} more
              </small>
            ) : confirm ? (
              <>
                <p>
                  Spend {floorCost} Adventure Coins? You’ll have{" "}
                  {c.coins - floorCost} left.
                </p>
                <div className="camp-tools">
                  <button disabled={busy} onClick={() => ask(false)}>
                    Cancel
                  </button>
                  <button
                    disabled={busy}
                    className="primary"
                    onClick={() => {
                      setUp(true);
                      ask(false);
                      send(
                        { type: "campFloor", confirm: true },
                        null,
                        "Welcome upstairs!",
                      );
                    }}
                  >
                    Spend {floorCost} coins
                  </button>
                </div>
              </>
            ) : (
              <button
                className="primary"
                disabled={busy}
                onClick={() => ask(true)}
              >
                Build upstairs · {floorCost} coins
              </button>
            )}
          </div>
        </section>
      )}
      <Floor key={String(upstairs)} {...props} upstairs={upstairs} />
    </>
  );
}
function Floor({ c, send, busy, nav, upstairs }) {
  const [actionToy, reactTo] = useState({ count: 0 });
  const layout = upstairs ? c.upstairs : c.layout;
  const other = upstairs ? c.layout : c.upstairs;
  const action = (id) =>
    layout[id] ? "Select" : other?.[id] ? "Move here" : "Place";
  const [picked, pick] = useState(null),
    [night, setNight] = useState(false),
    [drag, setDrag] = useState(null),
    [line, say] = useState("");
  const start = useRef(null);
  const label = (id) => (id === c.pet ? petName(c) : furniture[id][0]);
  const play = (id) => {
    pick(id);
    reactTo((a) => ({ id, count: a.count + 1 }));
    if ([6, 11, 19, 26].includes(id)) setNight((n) => !n);
    say(
      id === c.pet
        ? petName(c) +
            (actionToy.count % 2 === 0
              ? " wants a cuddle!"
              : " did a little dance!")
        : reactions[id],
    );
  };
  function place(id, x, y) {
    pick(id);
    say("");
    send(
      { type: "campMove", target: id, x, y, floor: upstairs ? 2 : 1 },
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
    if (!layout[d.id]) return;
    const [ox, oy] = layout[d.id],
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
      <div
        className={
          "room-scene" +
          (upstairs ? " upstairs" : "") +
          (night ? " evening" : "")
        }
      >
        {Object.entries(layout).map(([key, coords]) => {
          const id = Number(key),
            [x, y] = drag?.id === id ? drag.xy : coords;
          const edge = sizes[id] / 2;
          return (
            <button
              key={key}
              className={id === 3 ? "room-object floor-rug" : "room-object"}
              data-item={id}
              disabled={busy}
              aria-label={label(id)}
              aria-pressed={id === picked}
              style={{
                width: sizes[id] + "%",
                left: "clamp(" + edge + "%," + x + "%," + (100 - edge) + "%)",
                top:
                  id === 3
                    ? "clamp(73%," + y + "%,88%)"
                    : "clamp(" +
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
                      : picked === id && id !== 36 && id !== 2
                        ? 180
                        : id === c.pet
                          ? 150
                          : [33, 34, 35].includes(id)
                            ? 110 + Math.round(y / 4)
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
              <AnimatedToy
                id={id}
                stage={stageOf(c)}
                action={actionToy}
                pet={id === c.pet}
              />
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
        {picked === c.pet && c.pet && (
          <button onClick={() => nav("Mystery egg")}>Feed or play</button>
        )}
        {picked != null && layout[picked] && (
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
              aria-label={action(id) + " " + label(id)}
              onClick={() =>
                layout[id] ? play(id) : place(id, ...openSpot(layout))
              }
            >
              <Art id={id} stage={stageOf(c)} />
              {action(id)}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
