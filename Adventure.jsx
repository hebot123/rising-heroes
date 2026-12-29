import React, { useState } from "react";
import { Pencil, Star, ChevronRight, Medal, Compass } from "lucide-react";
import { missionStars, stars, usd, ranks } from "./ledger";

const pals = ["🐰", "🦊", "🐼", "🐯", "🦉", "🐉"];
const places = [
  [
    0,
    "Base camp",
    "⛺",
    "A little rabbit hands you a map. A line of tiny paw prints leads out of camp. Who do you think left them?",
  ],
  [
    5,
    "Fox woods",
    "🌲",
    "A fox has hidden a compass inside a hollow tree. The needle points straight at a waterfall!",
  ],
  [
    12,
    "Crystal falls",
    "💎",
    "Behind the falling water you find a blue crystal. When you hold it up to the light, a tiny mountain appears inside.",
  ],
  [
    20,
    "Cloud peak",
    "🏔️",
    "A dragon offers you a ride above the clouds. From up here you can see a golden castle. What would you name your dragon?",
  ],
  [
    30,
    "Star castle",
    "🏰",
    "You open the castle gates with the crystal. The queen gives you a crown! Every 30 stars earns another crown for your collection.",
  ],
];
function journey(s) {
  const total = stars(s),
    lap = Math.floor(total / 30),
    score = total;
  return { total, lap, score };
}
export function Rank({ job }) {
  return (
    <span className={"rank " + (job.rank || "Bronze")}>
      <Medal size={16} />
      {job.rank || "Bronze"} · {missionStars(job)} stars
    </span>
  );
}
export function RankSelect({ job }) {
  return (
    <label>
      Mission rank
      <select name="rank" defaultValue={job?.rank || "Bronze"}>
        {ranks.map((rank, i) => (
          <option key={rank} value={rank}>
            {rank} ·{" "}
            {["Quick", "Challenging", "Epic", "Elite", "Major", "Ultimate"][i]}{" "}
            · {missionStars({ rank })} stars
          </option>
        ))}
      </select>
    </label>
  );
}
export function Adventure({ s, open }) {
  const { total, lap, score } = journey(s);
  const next = places.find(([cost]) => cost > score);
  return (
    <section className="atlas">
      <button
        className="passport"
        onClick={() => open(s.profile ? "Hero profile" : "Create my hero")}
      >
        <span className="pal">{pals[s.profile?.avatar || 0]}</span>
        <span className="grow">
          <small>{s.profile ? "My profile" : "My adventure"}</small>
          <b>{s.profile?.name || "Create my hero"}</b>
        </span>
        <ChevronRight size={19} />
      </button>
      <div className="route">
        <div className="line">
          <strong>
            <Star size={18} fill="#ffca43" /> {total}{" "}
            {total === 1 ? "star" : "stars"}
          </strong>
          <small>
            {next
              ? next[0] - score + " more to " + next[1]
              : "👑 " +
                lap +
                " · " +
                (30 - (total % 30)) +
                " stars to next crown"}
          </small>
        </div>
        <div className="stops">
          {places.map(([n, name, icon, story], i) => (
            <button
              key={name}
              className={n <= score ? "visited" : ""}
              onClick={() => open(name, { icon, story, n, score, lap })}
            >
              <span>{icon}</span>
              {name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
export const adventureTitles = [
  "Hero profile",
  "Create my hero",
  "Edit hero",
  "Change rank",
  ...places.map((p) => p[1]),
];
export function AdventureModal({ s, send, open, title, item }) {
  const profile = s.profile,
    [avatar, choose] = useState(profile?.avatar || 0);
  const { total, lap, score } = journey(s);
  if (title === "Change rank")
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(
            {
              type: "rankMission",
              target: item.id,
              rank: e.target.elements.rank.value,
            },
            null,
            "Mission updated!",
          );
        }}
      >
        <h3>{item.name}</h3>
        <RankSelect job={item} />
        <button className="primary">Save rank</button>
      </form>
    );
  if (item?.story)
    return (
      <div className="story">
        <span>{item.icon}</span>
        <h3>
          Adventure trail ·{" "}
          {score >= item.n ? "Discovered!" : item.n - score + " stars to go"}
        </h3>
        <p>
          {score >= item.n
            ? item.story
            : "Collect " +
              item.n +
              " stars on this trail to uncover the story here."}
        </p>
        <small>
          Daily and weekly quests earn 1 star each. Bronze missions earn 3,
          Silver 5, Gold 8 and higher ranks up to 30 after a parent checks them.
          Stars never cost money.
        </small>
      </div>
    );
  if (title === "Hero profile")
    return (
      <>
        <div className="story">
          <span>{pals[avatar]}</span>
          <h2>{profile.name}</h2>
          <small>
            {lap} {lap === 1 ? "crown" : "crowns"} · {total} stars
          </small>
          {profile.bio && <p>{profile.bio}</p>}
          {profile.dream && (
            <>
              <b>My next big adventure</b>
              <p>{profile.dream}</p>
            </>
          )}
          <button onClick={() => open("Edit hero")}>
            <Pencil size={17} /> Edit profile
          </button>
        </div>
        <h3>
          <Compass />
          Mission log
        </h3>
        {s.jobs.some((j) => j.status === "paid") ? (
          s.jobs
            .filter((j) => j.status === "paid")
            .map((j) => (
              <div className="row" key={j.id}>
                <div className="grow">
                  {j.name}
                  <small>
                    {j.rank || "Bronze"} · {missionStars(j)} stars
                  </small>
                </div>
                {usd(j.cents)}
              </div>
            ))
        ) : (
          <p>Your completed missions will appear here.</p>
        )}
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        send(
          {
            type: "profile",
            ...data,
            bio: data.bio.trim(),
            dream: data.dream.trim(),
            avatar,
          },
          null,
          "Hero profile saved!",
        );
      }}
    >
      <label>
        My explorer name
        <input
          name="name"
          required
          maxLength={24}
          placeholder="Pick a nickname"
          defaultValue={profile?.name}
        />
      </label>
      <div>
        Choose your explorer
        <div className="pals">
          {pals.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-label={
                ["Bunny", "Fox", "Panda", "Tiger", "Owl", "Dragon"][i]
              }
              aria-pressed={avatar === i}
              onClick={() => choose(i)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <label>
        My story
        <textarea
          name="bio"
          rows={4}
          maxLength={300}
          placeholder="What do you love? What are you great at?"
          defaultValue={profile?.bio}
        />
      </label>
      <label>
        My next big adventure
        <input
          name="dream"
          maxLength={100}
          placeholder="One day I want to…"
          defaultValue={profile?.dream}
        />
      </label>
      <small>
        Keep your school, address and phone number out of your story.
      </small>
      <button className="primary">Save my profile</button>
    </form>
  );
}
