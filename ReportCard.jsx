import React from "react";
import { DateTime } from "luxon";
import { GraduationCap } from "lucide-react";
import { trails } from "./grade3";
import { progress, tiers } from "./heroes";
import { dateKey } from "./ledger";
import { skillKey, skillName, skillsOf, steps, subjects } from "./mastery";
import "./mastery.css";

export const shortDate = (day) => DateTime.fromISO(day).toFormat("MMM d");
export const masteredCount = (skills) =>
  skills.filter((x) => x.step === 3).length;
const hits = (x) =>
  (x.recent || []).reduce((n, r) => n + r[0], 0) /
  (x.recent || []).reduce((n, r) => n + r[1], 0);

export function MathMastery({ s, now, nav }) {
  const day = dateKey(s, now);
  return (
    <div className="mastery-summary">
      <h2>Math mastery</h2>
      {subjects.map((kind) => {
        const done = masteredCount(skillsOf(s, kind, day));
        return (
          <p key={kind}>
            <b>{trails[kind][1]}</b>
            <span>{done} of 4 mastered</span>
          </p>
        );
      })}
      <button onClick={() => nav("Arena")}>Go to the trails</button>
    </div>
  );
}
function detail(x, s, tier) {
  if (x.step === 3)
    return (
      (x.how === "proof" ? "Proved it on " : "Checked over time · ") +
      shortDate(x.mastered)
    );
  if (x.step && x.next) return "Next check from " + shortDate(x.next);
  if (x.step) return "Ready for a check";
  const other = [0, 1, 2].find(
    (t) => t !== tier && s.mastery?.[skillKey(x.kind, x.stage, t)]?.step === 3,
  );
  return other === undefined ? "" : "Mastered in " + tiers[other];
}
export function ReportCard({ s, now }) {
  const day = dateKey(s, now),
    tier = s.tier || 0;
  const rows = subjects.map((kind) => [kind, skillsOf(s, kind, day)]);
  const all = rows.flatMap((r) => r[1]);
  const learning = all.filter((x) => x.step === 1 || x.step === 2);
  const started = all.filter((x) => x.step < 3 && x.recent);
  const practice = [...started]
    .filter((x) => hits(x) < 0.9)
    .sort((a, b) => hits(a) - hits(b))
    .slice(0, 2);
  return (
    <section className="report-card">
      <h2>
        <GraduationCap /> {s.profile?.name || "Your hero"}’s report card
      </h2>
      <p>
        <strong>
          {masteredCount(all)} of {all.length} math skills mastered
        </strong>
        {learning.length > 0 && " · " + learning.length + " in progress"}
      </p>
      <p>
        Mastered means passing checks days and then weeks after first learning a
        skill, or getting 9 of 10 right first time in a Prove it round. Mastered
        skills are never assigned again.
      </p>
      {rows.map(([kind, skills]) => (
        <div className="report-subject" key={kind}>
          <h3>
            {trails[kind][1]}
            <small>{masteredCount(skills)} of 4 mastered</small>
          </h3>
          <ul>
            {skills.map((x) => (
              <li key={x.stage}>
                <span className="grow">
                  {skillName(kind, x.stage)}
                  <small>
                    {[
                      detail(x, s, tier),
                      x.recent &&
                        "Recent rounds " +
                          x.recent.map((r) => r[0] + "/" + r[1]).join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
                <b className={"step step-" + x.step}>
                  {!x.step && x.recent ? "Learning" : steps[x.step]}
                </b>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {practice.length > 0 && (
        <p>
          <strong>Practice next:</strong>{" "}
          {practice.map((x) => skillName(x.kind, x.stage)).join(" and ")}
        </p>
      )}
      <h3>Not checked for mastery yet</h3>
      <p>
        {[4, 3, 5]
          .map((k) => trails[k][1] + " · " + progress(s, k) + " of 5 cleared")
          .join("\u2003")}
      </p>
      <small>
        Grade 3 · {tiers[tier]}. Scores count first tries. This covers the app’s
        own questions, not a full school assessment. Only your family sees it.
      </small>
    </section>
  );
}
