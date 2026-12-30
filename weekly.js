import { DateTime } from "luxon";
import { randomUUID } from "node:crypto";

function check(ok, message) {
  if (!ok) throw Error(message);
}
export function schedule(now, zone) {
  const today = DateTime.fromMillis(now, { zone }).startOf("day");
  check(today.isValid, "Check the town time zone.");
  const start = today.minus({ days: today.weekday % 7 });
  return {
    start: start.toMillis(),
    end: start.plus({ days: 7 }).toMillis(),
    zone,
  };
}
async function photoData(input) {
  const { default: sharp } = await import("sharp");
  check(
    typeof input === "string" &&
      input.length <= 700000 &&
      input.startsWith("data:image/jpeg;base64,"),
    "Choose a smaller photo.",
  );
  try {
    const bytes = Buffer.from(input.slice(23), "base64");
    if (bytes[0] !== 255 || bytes[1] !== 216) throw Error();
    const picture = sharp(bytes, {
      limitInputPixels: 2000000,
      failOn: "warning",
    }).rotate();
    // Re-encode pixels without the original metadata. Bound both weeks of photos
    // so even a full circle fits in one private response.
    for (const [size, quality] of [
      [960, 83],
      [760, 75],
      [580, 65],
      [440, 55],
    ]) {
      const out = await picture
        .clone()
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality })
        .toBuffer();
      if (out.length <= 78000)
        return "data:image/jpeg;base64," + out.toString("base64");
    }
  } catch {}
  throw Error("Couldn’t read that photo. Try a different picture.");
}
function results(round, familyId, moderator) {
  const counts = new Map();
  for (const id of Object.values(round.votes))
    counts.set(id, (counts.get(id) || 0) + 1);
  const top = Math.max(0, ...counts.values());
  return {
    id: round.id,
    prompt: round.prompt,
    ended: round.end,
    entries: round.entries
      .map((e) => {
        const count = counts.get(e.id) || 0;
        return {
          id: e.id,
          number: e.number,
          mine: e.family === familyId,
          photo: e.photo,
          count,
          winner: top > 0 && count === top,
          canRemove:
            !!e.photo &&
            (moderator || e.family === familyId || round.host === familyId),
        };
      })
      .sort((a, b) => b.count - a.count),
  };
}
export function weeklyView(store, familyId, moderator, now) {
  const timing = schedule(now, store.zone);
  const current = store.rounds.find((r) => r.start === timing.start);
  const last = store.rounds.find((r) => r.end === timing.start);
  return {
    ...timing,
    now,
    version: store.version,
    previous: last ? results(last, familyId, moderator) : null,
    active: current
      ? {
          id: current.id,
          prompt: current.prompt,
          canEdit: current.host === familyId && !current.entries.length,
          vote: current.votes[familyId] || null,
          entries: current.entries.map((e) => ({
            id: e.id,
            number: e.number,
            photo: e.photo,
            mine: e.family === familyId,
            canRemove:
              moderator || e.family === familyId || current.host === familyId,
          })),
        }
      : null,
  };
}
export async function updateWeekly(store, a, familyId, moderator, parent, now) {
  const timing = schedule(now, store.zone);
  const current = store.rounds.find((r) => r.start === timing.start);
  check(a.operation === "vote" || parent, "A parent must approve this change.");
  check(
    a.start === timing.start,
    "A new challenge week has started. Refresh the gallery.",
  );
  const stale = "The gallery changed. Refresh and try again.";
  if (a.operation === "post" || a.operation === "edit") {
    const prompt = typeof a.prompt === "string" && a.prompt.trim();
    check(
      prompt && prompt.length <= 360,
      "Enter a challenge up to 360 characters long.",
    );
    if (a.operation === "post") {
      check(
        !current,
        "A family already posted this week’s challenge. Refresh to see it.",
      );
      store.rounds.unshift({
        ...timing,
        id: randomUUID(),
        host: familyId,
        prompt,
        entries: [],
        votes: {},
        counter: 0,
      });
    } else {
      check(
        current &&
          a.week === current.id &&
          current.host === familyId &&
          !current.entries.length,
        stale,
      );
      current.prompt = prompt;
      current.id = randomUUID();
    }
  } else if (a.operation === "remove") {
    const round = store.rounds.find(
      (r) => r.id === a.week && (r === current || r.end === timing.start),
    );
    const entry = round?.entries.find((e) => e.id === a.entry);
    check(
      entry &&
        entry.photo &&
        (familyId === entry.family || familyId === round.host || moderator),
      "This photo cannot be removed by this family.",
    );
    if (round === current) {
      round.entries = round.entries.filter((e) => e !== entry);
      for (const id of Object.keys(round.votes))
        if (round.votes[id] === entry.id) delete round.votes[id];
    } else entry.photo = null;
  } else {
    check(current && current.id === a.week, stale);
    if (a.operation === "submit") {
      check(
        !current.entries.some((e) => e.family === familyId),
        "Your family already entered. Remove your entry before posting another.",
      );
      check(current.entries.length < 16, "The gallery is full.");
      check(a.approved === true, "Review your photo before sharing.");
      const photo = await photoData(a.photo);
      current.entries.push({
        family: familyId,
        id: randomUUID(),
        number: ++current.counter,
        photo,
      });
    } else {
      check(a.operation === "vote", stale);
      check((current.votes[familyId] || null) === a.previous, stale);
      const entry = current.entries.find((e) => e.id === a.entry);
      check(
        entry && entry.family !== familyId,
        "Choose another family’s creation.",
      );
      current.votes[familyId] = entry.id;
    }
  }
  store.rounds = store.rounds.filter(
    (r) => r.start === timing.start || r.end === timing.start,
  );
  store.version = randomUUID();
}
