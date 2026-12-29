import { DateTime } from "luxon";
import { create, act, tick, DAY } from "./ledger.js";

export function practice(now) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const s = create(
    {
      zone,
      first: DateTime.fromMillis(now).plus({ days: 3 }).toISODate(),
      opening: 4250,
    },
    now,
  );
  act(s, { type: "deposit", id: "first", cents: 500 }, now - 8 * DAY);
  act(s, { type: "deposit", id: "second", cents: 1000 }, now - 2 * DAY);
  tick(s, now);
  act(
    s,
    {
      type: "addJob",
      name: "Water the plants",
      details: "Give each plant by the window a drink.",
      cents: 200,
      id: "plants",
    },
    now,
    true,
  );
  return s;
}
// GitHub Pages has no API. Practice never contacts the family server.
const storageKey = "rising-heroes.practice.v1";
export function practiceRequest(action) {
  const time = Date.now();
  const cached =
    sessionStorage.getItem(storageKey) ??
    sessionStorage.getItem("sophieville.practice.v1");
  const state =
    cached && action.type !== "reset"
      ? JSON.parse(cached)
      : { town: practice(time), shift: 0 };
  if (action.type === "skip") state.shift += action.days * DAY;
  const now = time + state.shift;
  const s = state.town;
  tick(s, now);
  if (!["state", "skip", "reset"].includes(action.type)) {
    act(s, action, now, true);
    s.rev++;
  }
  sessionStorage.setItem(storageKey, JSON.stringify(state));
  return { s, now, demo: true, parent: true, localOnly: true };
}
