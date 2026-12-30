import React from "react";
import { DateTime } from "luxon";
import { GraduationCap } from "lucide-react";
import { trails } from "./grade3";
import { progress, tiers } from "./heroes";
import { dateKey } from "./ledger";
import { skillKey, skillName, skillsOf, steps, subjects } from "./mastery";
import { pastWords, wordSkill } from "./words";
import { wordPool } from "./school";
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
const wordStatus = (x) =>
  x.missed
    ? "Missed " + shortDate(x.missed)
    : x.step === 3
      ? (x.how === "proof" ? "Knew it on " : "Checked over time · ") +
        shortDate(x.mastered)
      : x.next
        ? "Next check from " + shortDate(x.next)
        : x.step
          ? "Ready for a check"
          : "";
function Step({ x }) {
  return (
    <b className={"step step-" + x.step}>
      {!x.step && x.missed ? "Learning" : steps[x.step]}
    </b>
  );
}
function SchoolWords({ s, day }) {
  const list = s.school,
    past = pastWords(s);
  if (!list && !past.length) return null;
  const tested = list ? wordPool(list, "test") : [];
  const spelled = tested.map((i) => wordSkill(s, list.words[i], "spell", day));
  const learning = past.filter((x) => x.spell?.missed || x.mean?.missed);
  const known = past.filter((x) => x.spell?.step === 3).length;
  return (
    <div className="report-subject">
      {list && (
        <>
          <h3>
            School words · {list.title}
            {list.testDay >= day && (
              <small>School test {shortDate(list.testDay)}</small>
            )}
          </h3>
          <p>
            <strong>
              {spelled.filter((x) => x.ready).length} of {spelled.length} ready
              for the spelling test
            </strong>{" "}
            · {masteredCount(spelled)} mastered
          </p>
          <details>
            <summary>Word by word</summary>
            <ul>
              {list.words.map((entry, i) => {
                const spell =
                    tested.includes(i) && wordSkill(s, entry, "spell", day),
                  mean = entry.meaning && wordSkill(s, entry, "mean", day);
                return (
                  <li key={entry.word}>
                    <span className="grow">
                      {entry.word}
                      <small>
                        {[
                          spell && wordStatus(spell),
                          mean &&
                            "Meaning: " +
                              (wordStatus(mean) || "Not checked yet"),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    {(spell || mean) && <Step x={spell || mean} />}
                  </li>
                );
              })}
            </ul>
          </details>
        </>
      )}
      {past.length > 0 && (
        <p>
          <strong>Earlier lists:</strong> {known} of {past.length} words
          mastered in spelling
          {learning.length > 0 &&
            ". Missed last time: " +
              learning
                .slice(0, 12)
                .map((x) => x.word)
                .join(", ") +
              (learning.length > 12 ? " and more" : "")}
        </p>
      )}
      <p>
        <small>
          Ready means right first time from hearing the word. Mastered means
          your child could spell it before any practice here, or got it right
          again after 3 days and after 3 more weeks. Meanings are multiple
          choice, so they always need a later check.
        </small>
      </p>
    </div>
  );
}
export function ReportCard({ s, now, words }) {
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
      {words && <SchoolWords s={s} day={day} />}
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
