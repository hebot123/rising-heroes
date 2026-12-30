import React, { useState, useEffect, useRef } from "react";
import { DateTime } from "luxon";
import {
  Camera,
  Heart,
  RefreshCw,
  Trophy,
  LockKeyhole,
  ImagePlus,
} from "lucide-react";
import { weeklyRequest } from "./device.js";
import "./weekly.css";

async function preparePhoto(file) {
  if (!file.type.startsWith("image/") || file.type.includes("svg"))
    throw Error("Choose a photo.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    for (const size of [1200, 960, 680]) {
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.86);
      if (data.length <= 700000 && data.startsWith("data:image/jpeg;base64,"))
        return data;
    }
    throw Error();
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Approval({ label, run, busy, action, children }) {
  return (
    <form
      className="week-approval"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        const password = form.elements.pass;
        password.value = "";
        await run({ ...action, ...data, approved: data.approved === "on" });
      }}
    >
      {children}
      <label>
        <span>
          <LockKeyhole size={16} /> Parent password
        </span>
        <input
          type="password"
          name="pass"
          required
          maxLength={128}
          autoComplete="off"
        />
      </label>
      <button className="primary" disabled={busy}>
        {label}
      </button>
    </form>
  );
}

function Prompt({ active, run, busy }) {
  const edit = !!active;
  return (
    <details className="week-editor">
      <summary>
        {edit ? "Edit challenge" : "Post this week’s challenge"}
      </summary>
      <p>
        One parent can set the challenge for the whole circle. You can edit it
        until the first photo arrives.
      </p>
      <Approval
        label={edit ? "Save challenge" : "Post challenge"}
        {...{ run, busy }}
        action={{ operation: edit ? "edit" : "post", week: active?.id }}
      >
        <label>
          Challenge for all families
          <textarea
            rows={3}
            name="prompt"
            maxLength={360}
            required
            defaultValue={active?.prompt}
            placeholder="Build the tallest tower you can with things you find around the house."
          />
        </label>
      </Approval>
    </details>
  );
}
function PhotoForm({ week, run, busy }) {
  const [data, show] = useState("");
  const [loading, load] = useState(false);
  const [error, fail] = useState("");
  async function pick(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    fail("");
    load(true);
    show("");
    try {
      show(await preparePhoto(file));
    } catch {
      fail("We couldn’t open that photo. Try another picture or a JPEG.");
    } finally {
      load(false);
    }
  }
  return (
    <section className="week-upload">
      <h2>
        <Camera /> Your family’s entry
      </h2>
      <p>
        Show just your creation. Leave out faces, names, school logos and
        addresses.
      </p>
      <div className="week-pickers">
        <label>
          <Camera size={19} />
          Take photo
          <input
            disabled={loading || busy}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={pick}
          />
        </label>
        <label>
          <ImagePlus size={19} />
          Choose photo
          <input
            disabled={loading || busy}
            type="file"
            accept="image/*"
            onChange={pick}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Preparing your photo…</p>}
      {data && (
        <div className="week-preview">
          <img alt="Private preview of your entry" src={data} />
          <div>
            <button disabled={busy} onClick={() => show("")}>
              Discard preview
            </button>
            <Approval
              action={{ operation: "submit", week, photo: data }}
              label="Approve and share photo"
              {...{ busy, run }}
            >
              <label className="pick">
                <input type="checkbox" required name="approved" />
                I’ve checked this photo and approve sharing it with all
                signed-in families, including families outside our friend list.
              </label>
            </Approval>
          </div>
        </div>
      )}
    </section>
  );
}
function Gallery({ round, closed = false, busy, run }) {
  const [remove, choose] = useState(null);
  const winning = closed ? round.entries.filter((e) => e.winner) : [];
  return (
    <section className="week-gallery">
      <h2>
        {closed ? (
          <>
            <Trophy /> Sunday results
          </>
        ) : (
          <>
            <Heart /> Family gallery · {round.entries.length}
          </>
        )}
      </h2>
      {closed ? (
        <>
          <p>{round.prompt}</p>
          <strong className="week-win">
            {winning.length
              ? (winning.length > 1 ? "It’s a tie! " : "Winner! ") +
                winning
                  .map(
                    (e) =>
                      "Creation #" + e.number + (e.mine ? " (yours!)" : ""),
                  )
                  .join(" · ")
              : "No votes this week."}
          </strong>
        </>
      ) : (
        <p>
          {round.entries.length
            ? "Pick another family’s creation. Your family has one vote. You can change it until Saturday night. Vote totals stay hidden until Sunday."
            : "No photos yet. Be the first to show your creation!"}
        </p>
      )}
      <div className="week-grid">
        {round.entries.map((entry) => {
          const selected = entry.id === round.vote;
          return (
            <article
              key={entry.id}
              className={selected || entry.winner ? "featured" : ""}
            >
              {entry.photo ? (
                <img
                  loading="lazy"
                  alt={"Creation #" + entry.number}
                  src={entry.photo}
                />
              ) : (
                <p>Photo removed</p>
              )}
              <div className="week-content">
                <h3>
                  {entry.winner ? "🏆 " : ""}Creation #{entry.number}
                  {entry.mine ? " · Yours" : ""}
                </h3>
                {closed ? (
                  <strong>
                    {entry.count} {entry.count === 1 ? "vote" : "votes"}
                  </strong>
                ) : (
                  !entry.mine && (
                    <button
                      className="stretch"
                      aria-pressed={selected}
                      disabled={busy}
                      onClick={() => {
                        if (!selected)
                          run({
                            operation: "vote",
                            week: round.id,
                            entry: entry.id,
                            previous: round.vote,
                          });
                      }}
                    >
                      <Heart
                        size={19}
                        fill={selected ? "currentColor" : "none"}
                      />
                      {selected
                        ? "Your family’s vote"
                        : round.vote
                          ? "Move vote here"
                          : "Vote for this"}
                    </button>
                  )
                )}
                {entry.canRemove &&
                  (remove === entry.id ? (
                    <>
                      <p>
                        {closed
                          ? "The final score will stay."
                          : "This will also clear votes for this photo."}
                      </p>
                      <Approval
                        {...{ busy, run }}
                        label="Confirm removal"
                        action={{
                          operation: "remove",
                          week: round.id,
                          entry: entry.id,
                        }}
                      />
                      <button disabled={busy} onClick={() => choose(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button className="plain" onClick={() => choose(entry.id)}>
                      Remove photo
                    </button>
                  ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
export function SundayRecap({ nav }) {
  const [winners, set] = useState([]);
  useEffect(() => {
    weeklyRequest({ operation: "recap" })
      .then((r) => set(r.recap))
      .catch(() => {});
  }, []);
  if (!winners.length) return null;
  return (
    <button className="stretch week-recap" onClick={() => nav("Guild")}>
      <Trophy />{" "}
      {winners.some((w) => w.mine)
        ? "Your family won!"
        : winners.length === 1
          ? "Sunday winner!"
          : "Sunday winners!"}{" "}
      {winners.map((w) => "Creation #" + w.number).join(" · ")} · See results
    </button>
  );
}
export function WeeklyChallenge({ connected }) {
  const [board, set] = useState(null);
  const [busy, spin] = useState(false);
  const [error, fail] = useState("");
  const [notice, say] = useState("");
  const request = useRef(false),
    latest = useRef(null);
  async function run(action = { operation: "read" }) {
    if (request.current) return;
    const previous = latest.current;
    const read = action.operation === "read";
    request.current = true;
    spin(true);
    fail("");
    if (!read) say("");
    try {
      const data = await weeklyRequest({
        ...action,
        start: previous?.start,
        version: previous?.version,
      });
      if (data.gallery) {
        latest.current = data.gallery;
        set(data.gallery);
        say(
          {
            post: "Your challenge is live!",
            edit: "Challenge updated.",
            submit: "Your photo is in the gallery!",
            vote: "Family vote saved!",
            remove: "Photo removed.",
          }[action.operation] || "",
        );
      }
    } catch (e) {
      fail(e.message);
    } finally {
      spin(false);
      request.current = false;
    }
  }
  useEffect(() => {
    if (!connected) return;
    run();
    function refresh() {
      if (!document.hidden) run();
    }
    const poll = setInterval(refresh, 120000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [connected]);
  useEffect(() => {
    if (!board) return;
    const timer = setTimeout(
      () => run(),
      Math.max(1000, board.end - board.now + 500),
    );
    return () => clearTimeout(timer);
  }, [board]);
  if (!connected)
    return (
      <section className="weekly">
        <h2>
          <Trophy /> Build, share and vote
        </h2>
        <p>
          Each week a parent posts a challenge. Share one photo per family and
          vote for your favorite. Entries close Saturday night and winners
          appear here on Sunday.
        </p>
        <p>
          Ask a parent to create or join a synced town in Parents to take part.
          Photos are shared with all signed-in families after parent approval.
        </p>
      </section>
    );
  const active = board?.active;
  const end = board && DateTime.fromMillis(board.end, { zone: board.zone });
  const results = board?.previous && (
    <Gallery
      key={board.previous.id}
      closed
      round={board.previous}
      {...{ run, busy }}
    />
  );
  return (
    <div className="weekly">
      <div className="week-tools">
        <strong>
          {board ? "All signed-in families" : "Loading the gallery…"}
        </strong>
        <button disabled={busy} onClick={() => run()}>
          <RefreshCw size={18} />
          Refresh gallery
        </button>
      </div>
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="week-notice" role="status">
          {notice}
        </p>
      )}
      {board && (
        <>
          {!active && results}
          <div key={active?.id || board.start}>
            <div className="week-banner">
              <small>THIS WEEK’S CHALLENGE</small>
              <h2>{active?.prompt || "What will we create this week?"}</h2>
              <p>
                Photos and voting close{" "}
                {end.minus({ minutes: 1 }).toFormat("cccc, MMM d 'at' h:mm a")}.
                Results appear here {end.toFormat("cccc, MMM d")} at midnight.
                All times in {board.zone.replaceAll("_", " ")}.
              </p>
            </div>
            {(!active || active.canEdit) && (
              <Prompt {...{ active, run, busy }} />
            )}
            {!active && (
              <p>Any family’s parent can post this week’s challenge.</p>
            )}
            {active && !active.entries.some((e) => e.mine) && (
              <PhotoForm week={active.id} {...{ busy, run }} />
            )}
            {active && <Gallery round={active} {...{ busy, run }} />}
          </div>
          {active && results}
        </>
      )}
    </div>
  );
}
