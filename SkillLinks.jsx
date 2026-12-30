import React, { useState } from "react";
import { ChevronDown, ChevronRight, LockKeyhole } from "lucide-react";
import { traits, bosses, canFight, progress } from "./heroes.js";
import { dateKey, finished, missionStars } from "./ledger.js";
import { trails } from "./grade3.js";
import { dailyKind, unlocked } from "./wild.js";
import { lands, games, groveGames } from "./puzzles.js";

const icons = ["📖", "🛡️", "💜", "🎨", "⚔️", "🪙"];
const ideas = [
  "Read a chapter",
  "Pack your school bag",
  "Help someone at home",
  "Draw a new creature",
  "Try a new activity",
  "Plan a shopping budget",
];
export function SkillLinks(props) {
  const [selected, select] = useState(null);
  return (
    <div className="skill-list">
      <h2>Hero skills</h2>
      <small>Tap a skill to see how to earn XP.</small>
      {traits.map((skill, i) => {
        const expanded = selected === i;
        return (
          <div className="skill-entry" key={skill}>
            <button
              className="skill-toggle"
              aria-expanded={expanded}
              onClick={() => select(expanded ? null : i)}
            >
              <span aria-hidden="true">{icons[i]}</span>
              <span className="grow">{skill}</span>
              <b>{props.s.traits?.[skill] || 0} XP</b>
              <ChevronDown size={19} aria-hidden="true" />
            </button>
            {expanded && (
              <Activities {...props} key={skill} skill={skill} index={i} />
            )}
          </div>
        );
      })}
    </div>
  );
}
function Activities({
  s,
  now,
  g,
  nav,
  open,
  send,
  busy,
  goTrail,
  newMission,
  skill,
  index,
}) {
  const day = dateKey(s, now);
  const links = [],
    challenges = [];
  function jump(page, id) {
    nav(page);
    requestAnimationFrame(() => {
      const dest = document.getElementById(id);
      dest?.scrollIntoView({ block: "center" });
      dest?.focus({ preventScroll: true });
    });
  }
  const tasks = s.tasks.filter(
    (t) => (t.kind === "Study" ? traits[0] : traits[1]) === skill,
  );
  for (const t of tasks) {
    if (!finished(s, t, now))
      links.push([
        t.name,
        t.freq === "weekly" ? "Weekly quest" : "Daily quest",
        1,
        () => jump("Today", "quest-" + t.id),
      ]);
  }
  const jobs = s.jobs.filter(
    (j) =>
      (traits.includes(j.attr) ? j.attr : traits[1]) === skill &&
      j.status !== "paid",
  );
  for (const j of jobs) {
    links.push([
      j.name,
      j.status === "open"
        ? "Mission · Earn after a parent checks it"
        : "Waiting for a parent",
      missionStars(j),
      j.status === "open" ? () => jump("Today", "mission-" + j.id) : null,
    ]);
  }
  if (index === 2) {
    for (const team of g?.teams || []) {
      const me = team.members.find((m) => m.id === g.id);
      if (me)
        links.push([
          team.title,
          "Team mission · Earn when everyone finishes",
          5,
          () => jump("Guild", "team-" + team.id),
        ]);
    }
  }
  if (index === 0 && s.school && s.wordRewardDay !== day)
    links.push([
      "Word Quest",
      s.school.title + " · Finish a round today",
      3,
      () => nav("Word Quest"),
    ]);
  if (index === 5) {
    for (const b of s.buys)
      if (b.alert && !b.rating)
        links.push([
          b.name,
          "Answer your happiness check-in",
          1,
          () => open("Happiness check-in", b),
        ]);
    if (s.wallet > 0)
      links.push([
        "Save in the bank",
        "A deposit locks your money for 7 days",
        1,
        () => nav("Bank"),
      ]);
  }
  if (index === 0 || index === 5) {
    const matches = (kind) => (kind === 6) === (index === 5);
    function expedition(grove, data) {
      const state = grove ? s.groveArcade : s.wild;
      const page = grove ? "GrovePlay" : "WildPlay";
      const r = state?.round;
      const action = { type: grove ? "groveStart" : "wildStart", ...data };
      if (!r) return send(action, page);
      if (
        !r.team &&
        (data.daily
          ? r.daily && r.day === day
          : data.game != null
            ? r.game === data.game
            : r.land === data.land &&
              r.level === data.level &&
              !r.daily &&
              r.game == null)
      )
        return nav(page);
      open("Start a new expedition?", action);
    }
    for (const grove of [true, false]) {
      const w = grove ? s.groveArcade : s.wild;
      const region = grove ? "Guardian Grove" : "Thinking Wilds";
      if (matches(dailyKind(day)) && w?.lastDaily !== day)
        links.push([
          region,
          "Solve today’s daily puzzle",
          2,
          () => expedition(grove, { daily: true }),
        ]);
    }
    trails.forEach(([name, , ...lessons], kind) => {
      const done = progress(s, kind);
      if (!matches(kind) || done >= 5 || !canFight(s, kind, s.tier || 0))
        return;
      const boss = kind === 7 || done === 4;
      challenges.push([
        name,
        boss ? "Defeat " + bosses[kind][1] : lessons[done],
        boss ? bosses[kind][4] : 1,
        () => goTrail(kind),
      ]);
    });
    if (
      index === 0 &&
      Array.from({ length: 12 }, (_, i) => i + 1).some(
        (i) => !s.badges.includes("Table " + i),
      )
    ) {
      challenges.push([
        "Times tables",
        "Win a new table on Dragon Ridge",
        3,
        () => {
          goTrail(1);
          requestAnimationFrame(() =>
            document
              .getElementById("xp-tables")
              ?.scrollIntoView({ block: "center" }),
          );
        },
      ]);
    }
    lands.forEach(([name, skillName], land) => {
      const level = land === 7 ? 5 : (s.wild?.levels?.[land] || 0) + 1;
      if (
        !matches(land) ||
        s.wild?.levels?.[land] === 5 ||
        !unlocked(s.wild, land, level)
      )
        return;
      challenges.push([
        name,
        skillName + " · Level " + level,
        land === 7 ? 25 : level === 5 ? 10 : 2,
        () => expedition(false, { land, level }),
      ]);
    });
    for (const grove of [true, false]) {
      const w = grove ? s.groveArcade : s.wild;
      (grove ? groveGames : games).forEach(([name, , hint, kind], game) => {
        if (matches(grove ? game : kind) && !w?.wins?.includes(game))
          challenges.push([name, hint, 3, () => expedition(grove, { game })]);
      });
    }
  }
  const render = ([title, hint, points, action], i) => (
    <button
      key={i}
      className="skill-link"
      onClick={action}
      disabled={!action || busy}
    >
      <span className="grow">
        {title}
        <small>{hint}</small>
      </span>
      <b>+{points} XP</b>
      {action && <ChevronRight size={17} aria-hidden="true" />}
    </button>
  );
  return (
    <div className="skill-options">
      {links.map(render)}
      {tasks.length > 0 && tasks.every((t) => finished(s, t, now)) && (
        <small>All your {skill} quests are done for now!</small>
      )}
      {challenges.length > 0 && (
        <>
          <small>Earn XP the first time you win each challenge.</small>
          {challenges.slice(0, 2).map(render)}
          {challenges.length > 2 && (
            <details>
              <summary>More challenges ({challenges.length - 2})</summary>
              {challenges.slice(2).map(render)}
            </details>
          )}
        </>
      )}
      {!jobs.some((j) => j.status === "open") && (
        <>
          <small>
            {links.length + challenges.length === 0
              ? "No open missions for this skill yet. "
              : ""}
            Ask a parent for a mission like “{ideas[index]}”.
          </small>
          <button className="skill-parent" onClick={() => newMission(skill)}>
            <LockKeyhole size={16} />
            Parent · Add {skill} mission
          </button>
        </>
      )}
    </div>
  );
}
