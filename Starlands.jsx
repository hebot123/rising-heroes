import React, { useState, useEffect } from "react";
import {
  bosses,
  tiers,
  kit,
  levels,
  traits,
  badgeName,
  thresholds,
  canFight,
} from "./heroes";
import { stars } from "./ledger";
import { Shield, Swords, UsersRound } from "lucide-react";
const pals = ["🐰", "🦊", "🐼", "🐯", "🦉", "🐉"];
export function Paths({ nav, s }) {
  const level = kit(s, stars(s)).level;
  return (
    <div className="paths">
      <button onClick={() => nav("Hero")}>
        <Shield /> My hero · Lv {level}
      </button>
      <button onClick={() => nav("Arena")}>
        <Swords /> Boss arena
      </button>
      <button onClick={() => nav("Guild")}>
        <UsersRound /> Guild hall
      </button>
    </div>
  );
}
function Hero({ s, open, send }) {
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
        <h2>Hero skills</h2>
        {traits.map((t, i) => (
          <div className="row" key={t}>
            <div className="grow">
              {["📖", "🛡️", "💜", "🎨", "⚔️", "🪙"][i]} {t}
            </div>
            {s.traits?.[t] || 0} XP
          </div>
        ))}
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
            Companion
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
function Fight({ s, send, nav, busy }) {
  const f = s.fight,
    b = bosses[f.kind],
    store = "rh.round." + f.id;
  const [answers, setAnswers] = useState(() =>
    JSON.parse(sessionStorage.getItem(store) || "[]"),
  );
  const [value, setValue] = useState(""),
    [time, setTime] = useState(0);
  useEffect(() => {
    if (f.timed) {
      const t = setInterval(
        () => setTime(Math.max(0, Math.round((Date.now() - f.started) / 1000))),
        1000,
      );
      return () => clearInterval(t);
    }
  }, []);
  const q = f.cards[answers.length];
  function answer(v) {
    const next = [...answers, v];
    sessionStorage.setItem(store, JSON.stringify(next));
    setAnswers(next);
    setValue("");
  }
  return (
    <section className="battle">
      <div className="beast" key={answers.length}>
        {b[0]}
      </div>
      <h2>{b[1]}</h2>
      <p>
        {f.team
          ? "Team battle · 8 correct to win"
          : f.table
            ? "Table " + f.table + " · 11 correct to win"
            : "18 correct to win"}{" "}
        {f.timed && " · " + time + "s"}
      </p>
      <div className="track">
        <div style={{ width: (100 * answers.length) / f.cards.length + "%" }} />
      </div>
      {q ? (
        <>
          <small>
            Question {answers.length + 1} of {f.cards.length}
          </small>
          <h3>{q.q}</h3>
          {q.options ? (
            <div className="choices">
              {q.options.map((x) => (
                <button key={x} onClick={() => answer(x)}>
                  {x}
                </button>
              ))}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (value) answer(String(Number(value)));
              }}
            >
              <input
                aria-label="Answer"
                placeholder="?"
                value={value}
                inputMode="numeric"
                onChange={(e) =>
                  setValue(e.target.value.replace(/\D/g, "").slice(0, 5))
                }
              />
              <div className="keys">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, "⌫", 0].map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() =>
                      setValue(
                        x === "⌫"
                          ? value.slice(0, -1)
                          : (value + x).slice(0, 5),
                      )
                    }
                  >
                    {x}
                  </button>
                ))}
                <button disabled={!value} className="primary">
                  Next
                </button>
              </div>
            </form>
          )}
        </>
      ) : (
        <button
          className="primary"
          disabled={busy}
          onClick={() =>
            send({ type: "finishFight", target: f.id, answers }, "Results")
          }
        >
          Reveal my result
        </button>
      )}
      <button className="plain" onClick={() => nav("Arena")}>
        Back to arena
      </button>
    </section>
  );
}
function Arena({ s, send, nav }) {
  const [timed, time] = useState(false),
    tier = s.tier || 0;
  const start = (kind, table = 0) =>
    send({ type: "startFight", kind, table, timed }, "Battle");
  return (
    <>
      <section>
        <div className="line">
          <h2>Choose your challenge</h2>
          <b className="pill">{tiers[tier]}</b>
        </div>
        <p>
          Get 18 out of 20 right. Collect the badge, stars and gear once per
          difficulty. You can try as often as you like.
        </p>
        <label className="pick">
          <input
            type="checkbox"
            checked={timed}
            onChange={(e) => time(e.target.checked)}
          />
          Show stopwatch
        </label>
        {s.fight && (
          <button onClick={() => nav("Battle")}>
            Resume {bosses[s.fight.kind][1]}
          </button>
        )}{" "}
        {s.result && (
          <button onClick={() => nav("Results")}>Last result</button>
        )}
      </section>
      <div className="bossGrid">
        {bosses.map(([icon, name, topic, badge, n, loot], i) => (
          <button
            key={name}
            className="boss"
            disabled={!canFight(s, i, tier)}
            onClick={() => start(i)}
          >
            <span>{icon}</span>
            <b>{name}</b>
            {topic}
            <small>
              {!canFight(s, i, tier)
                ? "Beat the other seven first"
                : s.badges.includes(badge + " · " + tiers[tier])
                  ? "🏅 " + badge
                  : "⭐ " + n + " · " + loot}
            </small>
          </button>
        ))}
      </div>
      <section>
        <h2>Multiplicus · Training grounds</h2>
        <p>Pick a table. Get 11 of 12 right to master it and earn 3 stars.</p>
        <div className="tables">
          {Array.from({ length: 12 }, (_, i) => (
            <button key={i} onClick={() => start(1, i + 1)}>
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
          Diamond Dragon · 20/20 against Multiplicus
        </p>
      </section>
    </>
  );
}
function Results({ s, nav }) {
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
        {r.score} / {r.count} correct{" "}
        {r.seconds != null ? " · " + r.seconds + " seconds" : ""}
      </p>
      <small>Boss health</small>
      <div className="track">
        <div
          style={{
            width:
              100 *
                Math.max(0, 1 - r.score / (r.team ? 8 : r.table ? 11 : 18)) +
              "%",
          }}
        />
      </div>
      {r.won && !r.team && (
        <p>
          🏅 {r.key}{" "}
          {r.earned ? " · +" + r.earned + " stars" : " · Already earned"}
        </p>
      )}
      <button
        className="primary"
        onClick={() => nav(r.team ? "Guild" : "Arena")}
      >
        {r.team ? "Guild hall" : "Choose another battle"}
      </button>
      {s.review?.length > 0 && (
        <>
          <h3>Try these again</h3>
          {s.review.map((q, i) => (
            <details key={i}>
              <summary>{q.q} · Reveal answer</summary>
              <p>
                {q.a} · {q.why}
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
  return (
    <>
      <div className="heading">
        <h1>
          {
            {
              Arena: "Boss arena",
              Hero: "My hero",
              Guild: "Guild hall",
              Battle: "Guardian battle",
              Results: "Battle report",
            }[page]
          }
        </h1>
        <button onClick={() => nav("Today")}>Back to camp</button>
      </div>
      {page === "Hero" ? (
        <Hero {...props} />
      ) : page === "Guild" ? (
        <Guild {...props} />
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
export function Guild({ s, g, send, manage = false }) {
  const run = (type, data = {}, msg) => send({ type, ...data }, null, msg);
  return (
    <>
      {manage && (
        <section>
          <h2>Adventure settings</h2>
          <label>
            Boss difficulty
            <select
              value={s.tier || 0}
              onChange={(e) =>
                run("difficulty", { tier: Number(e.target.value) })
              }
            >
              {tiers.map((x, i) => (
                <option key={x} value={i}>
                  {x} · ages {8 + i}–{9 + i}
                </option>
              ))}
            </select>
          </label>
          {g && s.profile && (
            <>
              <p>
                Review before sharing · {s.profile.name} — {s.profile.bio}
              </p>
              <button
                onClick={() =>
                  run("publish", { share: true }, "Profile approved")
                }
              >
                Approve friend profile
              </button>{" "}
              {s.sharedProfile && (
                <button onClick={() => run("publish", { share: false })}>
                  Hide profile
                </button>
              )}
            </>
          )}
        </section>
      )}
      {!g ? (
        <section>
          <h2>Gather your team</h2>
          <p>
            Friends need separate synced families. Set up your own town on the
            website, then ask a parent to enable sync or use a friend invitation
            in Guild Masters. Never share your password.
          </p>
        </section>
      ) : (
        <>
          <section>
            <h2>{manage ? "Family connections" : "My guild"}</h2>
            <small>Family ID · {g.id}</small>
            {manage && (
              <>
                <p>
                  Invite a parent you know. A new family uses this code when
                  connecting their own town. Codes work once and expire after 48
                  hours.
                </p>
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
                    Another family’s invitation
                    <input name="code" required />
                  </label>
                  <button>Request friendship</button>
                </form>
                {g.pending.map((x) => (
                  <div key={x.key} className="row">
                    <div className="grow">
                      {x.other} ·{" "}
                      {x.owner
                        ? "Confirm their family ID first"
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
                      [manage ? "activity" : "boss"]: Number(f.get("choice")),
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
                    : bosses.slice(0, 7).map((b) => b[1])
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
              <section key={target}>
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
                      (t.boss === null ? (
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
                          Fight · 8 of 10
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
