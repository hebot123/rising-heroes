import { randomBytes } from "node:crypto";
import { requireThat as check, stars, act, DAY, townName } from "./ledger.js";
import { award, kit, traits, bosses, levels, pets, tiers } from "./heroes.js";
import { games, groveGames, lands } from "./puzzles.js";
const groupName = (i) => (i >= 8 ? games[i - 8][0] : bosses[i][1]);
const uid = () => randomBytes(9).toString("hex");
export const presets = [
  "🌟 Amazing work!",
  "👏 Well done!",
  "🛡️ We’ve got this!",
  "🐉 Great battle!",
  "🤝 Thanks, teammate!",
  "💎 You rock!",
];
const activities = [
  "Read for 20 minutes",
  "Help with a family chore",
  "Make a piece of art",
  "Practice a new skill for 15 minutes",
];
export function guild(root) {
  const g = (root.guild ??= {
    families: {},
    invites: [],
    bonds: [],
    teams: [],
    mail: [],
  });
  const all = { home: root, ...g.families };
  const get = (id) => {
    check(Object.hasOwn(all, id), "Unknown family.");
    return all[id];
  };
  const linked = (a, b) =>
    a !== b &&
    g.bonds.some((x) => x.pair.includes(a) && x.pair.includes(b) && x.ok);
  const name = (id) => get(id).s.sharedProfile?.name || "Hero " + id.slice(-4);
  function card(id) {
    const s = get(id).s,
      p = s.sharedProfile,
      k = kit(s, stars(s));
    return {
      id,
      name: name(id),
      bio: p?.bio || "",
      avatar: p?.avatar ?? 0,
      level: levels[k.level - 1],
      gear: k.items.includes(s.gear) ? s.gear : "",
      pet: pets.includes(s.pet) || s.pet === "🦦 Marsh otter" ? s.pet : "",
      badges: (s.showcase || [])
        .filter(
          (k) =>
            [
              "day",
              "bank",
              "job",
              "Team spirit",
              "Bronze Dragon",
              "Silver Dragon",
              "Gold Dragon",
              "Diamond Dragon",
            ].includes(k) ||
            /^Table ([1-9]|1[0-2])$/.test(k) ||
            lands.some((l) => k === l[4]) ||
            groveGames.some((g) => k === g[0] + " Ace") ||
            games.some(
              (g) => k === g[0] + " Ace" || k === "Guild victory · " + g[0],
            ) ||
            bosses.some(
              (b) =>
                tiers.some((t) => k === b[3] + " · " + t) ||
                k === "Guild victory · " + b[1],
            ),
        )
        .slice(0, 5),
    };
  }
  function view(id, admin) {
    const bonds = g.bonds.filter((x) => x.pair.includes(id));
    return {
      id,
      activities,
      presets,
      mastery: true,
      words: true,
      code: admin
        ? g.invites.find((x) => x.owner === id && x.until > Date.now())?.code
        : null,
      friends: bonds
        .filter((x) => x.ok)
        .map((x) => card(x.pair.find((i) => i !== id))),
      pending: admin
        ? bonds
            .filter((x) => !x.ok)
            .map((x) => ({
              key: x.key,
              owner: x.pair[0] === id,
              other: x.pair.find((i) => i !== id),
            }))
        : [],
      mail: g.mail
        .filter((m) => m.to === id && linked(m.from, id))
        .slice(0, 10)
        .map((m) => ({ name: name(m.from), message: presets[m.index] })),
      teams: g.teams
        .filter((t) => t.members.some((m) => m.id === id))
        .map((t) => ({
          ...t,
          members: t.members.map((m) => ({ ...m, name: name(m.id) })),
        })),
    };
  }
  function consume(code, id, now) {
    const inv = g.invites.find(
      (i) => i.code === String(code).trim() && i.until > now,
    );
    check(
      inv && inv.owner !== id,
      "That invitation is missing, expired or already used.",
    );
    check(
      !g.bonds.some((b) => b.pair.includes(id) && b.pair.includes(inv.owner)),
      "Already connected or waiting for approval.",
    );
    g.invites = g.invites.filter((i) => i !== inv);
    g.bonds.push({ key: uid(), pair: [inv.owner, id], ok: false });
    get(inv.owner).s.rev++;
  }
  function resolve(input) {
    const raw = String(input).trim().toLowerCase();
    if (Object.hasOwn(all, raw)) return raw;
    const key = townName(input).toLowerCase();
    return Object.keys(all).find(
      (id) => all[id].s?.townName?.toLowerCase() === key,
    );
  }
  function uniqueName(value, owner) {
    const name = townName(value);
    const match = resolve(name);
    check(
      !match || match === owner,
      "This name is taken. Try adding a favorite number or another word.",
    );
    return name;
  }
  function register(record) {
    if (record.s.townName !== undefined)
      record.s.townName = uniqueName(record.s.townName);
    check(Object.keys(all).length < 16, "This private circle is full.");
    const id = uid();
    check(!Object.hasOwn(all, id), "Please retry registration.");
    g.families[id] = record;
    all[id] = record;
    return id;
  }
  function run(id, a, now, parent) {
    const s = get(id).s;
    const partner = a.friend;
    const admin = () => check(parent, "Unlock Guild Masters first.");
    const touch = (i) => {
      if (i !== id) get(i).s.rev++;
    };
    const team = (key) => {
      const t = g.teams.find(
        (t) => t.id === key && t.members.some((m) => m.id === id),
      );
      check(t, "Mission unavailable.");
      return t;
    };
    const ready = (t) => t.members.every((m) => m.status !== "invited");
    function complete(t) {
      if (!t.members.every((m) => m.status === "done")) return;
      for (const m of t.members) {
        const town = get(m.id).s;
        const key =
          t.boss !== null
            ? "Guild victory · " + groupName(t.boss)
            : "Team spirit";
        if (!award(town, key, 5, traits[2])) {
          town.bonusStars = (town.bonusStars || 0) + 5;
          town.traits ??= {};
          town.traits.Kindness = (town.traits.Kindness || 0) + 5;
        }
        town.notices.unshift({
          id: "guild-" + t.id,
          name: "Team victory! +5 stars",
          page: "Guild",
          time: now,
        });
      }
      g.teams = g.teams.filter((x) => x !== t);
    }
    switch (a.type) {
      case "renameTown":
        admin();
        s.townName = uniqueName(a.townName, id);
        break;
      case "invite":
        admin();
        g.invites = g.invites.filter((x) => x.owner !== id && x.until > now);
        g.invites.push({ code: uid(), until: now + 2 * DAY, owner: id });
        break;
      case "redeem":
        admin();
        consume(a.code, id, now);
        break;
      case "allowFriend":
      case "unfriend": {
        admin();
        const b = g.bonds.find(
          (b) =>
            b.pair.includes(id) &&
            (b.key === a.target ||
              (b.ok && b.pair.includes(partner) && partner !== id)),
        );
        check(b);
        if (a.type === "allowFriend") {
          check(b.pair[0] === id && !b.ok);
          b.ok = true;
        } else {
          g.bonds = g.bonds.filter((x) => x !== b);
          g.mail = g.mail.filter(
            (x) => !(b.pair.includes(x.from) && b.pair.includes(x.to)),
          );
          g.teams = g.teams.filter(
            (t) => !b.pair.every((p) => t.members.some((m) => m.id === p)),
          );
        }
        b.pair.forEach(touch);
        break;
      }
      case "cheer":
        check(
          linked(id, partner) && Number.isInteger(a.index) && presets[a.index],
        );
        g.mail.unshift({ to: partner, from: id, index: a.index });
        g.mail = g.mail.slice(0, 150);
        touch(partner);
        break;
      case "formTeam": {
        check(Array.isArray(a.friends));
        const ids = [id, ...new Set(a.friends)];
        check(
          ids.length >= 2 &&
            ids.length <= 6 &&
            ids.every((i) => ids.every((j) => i === j || linked(i, j))),
          "Choose two to six heroes who are all approved friends.",
        );
        check(
          g.teams.filter((t) => t.owner === id).length < 6,
          "Finish or close an active mission first.",
        );
        const boss = a.boss ?? null;
        check(
          boss === null
            ? Number.isInteger(a.activity) && activities[a.activity]
            : Number.isInteger(boss) &&
                ((bosses[boss] && boss < 7) || games[boss - 8]),
        );
        if (boss === null) admin();
        g.teams.push({
          id: uid(),
          owner: id,
          boss,
          title: boss === null ? activities[a.activity] : groupName(boss),
          members: ids.map((i) => ({
            id: i,
            status: i === id && boss !== null ? "ready" : "invited",
          })),
        });
        ids.forEach(touch);
        break;
      }
      case "acceptTeam":
      case "leaveTeam":
      case "submitTeam":
      case "verifyTeam":
      case "closeTeam": {
        const t = team(a.target),
          m = t.members.find((x) => x.id === id);
        if (a.type === "acceptTeam") {
          check(m.status === "invited");
          m.status = "ready";
        }
        if (a.type === "submitTeam") {
          check(ready(t) && m.status === "ready" && t.boss === null);
          m.status = "pending";
        }
        if (a.type === "verifyTeam") {
          admin();
          check(m.status === "pending" && t.boss === null);
          if (a.cents) {
            check(
              Number.isSafeInteger(a.cents) &&
                a.cents > 0 &&
                a.cents <= 100000000 &&
                Number.isSafeInteger(s.wallet + a.cents),
            );
            s.wallet += a.cents;
            s.events.unshift({
              id: "reward-" + t.id,
              name: t.title,
              time: now,
              delta: a.cents,
            });
          }
          m.status = "done";
          complete(t);
        }
        if (a.type === "closeTeam") {
          admin();
          check(t.owner === id);
          g.teams = g.teams.filter((x) => x !== t);
        }
        if (a.type === "leaveTeam") {
          t.members = t.members.filter((x) => x !== m);
          if (t.members.length < 2) g.teams = g.teams.filter((x) => x !== t);
          else {
            if (t.owner === id) t.owner = t.members[0].id;
            complete(t);
          }
        }
        t.members.forEach((x) => touch(x.id));
        break;
      }
      default: {
        if (a.type === "wildStart" && a.team) {
          const t = team(a.team);
          check(
            Number.isInteger(a.game) &&
              t.boss === 8 + a.game &&
              ready(t) &&
              t.members.find((m) => m.id === id).status === "ready",
          );
        }
        if (a.type === "startFight" && a.team) {
          const t = team(a.team);
          check(
            t.boss === a.kind &&
              ready(t) &&
              !a.table &&
              t.members.find((m) => m.id === id).status === "ready",
          );
        }
        const battle = a.type === "finishFight" && s.fight?.team;
        const wildTeam = a.type === "wildAnswer" && s.wild?.round?.team;
        if (wildTeam) team(wildTeam);
        act(s, a, now, parent);
        if (wildTeam && !s.wild.round) {
          const t = team(wildTeam),
            m = t.members.find((m) => m.id === id);
          check(
            m.status === "ready" &&
              ready(t) &&
              t.boss === 8 + s.wild.result.game,
          );
          m.status = "done";
          complete(t);
          t.members.forEach((x) => touch(x.id));
        }
        if (battle && s.result.won) {
          const t = team(battle),
            m = t.members.find((m) => m.id === id);
          check(m.status === "ready" && ready(t) && t.boss === s.result.kind);
          m.status = "done";
          complete(t);
          t.members.forEach((x) => touch(x.id));
        }
      }
    }
  }
  return { get, register, view, run, resolve };
}
