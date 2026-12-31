import { DateTime } from "luxon";
// Width as a percentage of the room. IDs also index the illustration sheet.
export const floorCost = 200;
export const sizes = [
  26, 18, 19, 31, 13, 19, 14, 14, 10, 13, 21, 15, 13, 15, 15, 15, 19, 30, 13,
  11, 17, 12, 18, 14, 23, 24, 15, 18, 10, 22, 21, 14, 16, 9, 13, 11, 25,
];
const starters = [2, 3, 9];
// Price by the square footprint, rounded to a five-coin board reward.
export const furniture = [
  "Fern sofa",
  "Toadstool seat",
  "Tea table",
  "Moon rug",
  "Sprout",
  "Story shelf",
  "Bloom lamp",
  "Fish bowl",
  "Berry cake",
  "Teddy",
  "Tiny piano",
  "Telescope",
  // The egg and four pets already occupy IDs 12–16 in saved rooms.
  null,
  null,
  null,
  null,
  null,
  "Acorn bed",
  "Gumball machine",
  "Firefly jar",
  "Star rocket",
  "Cactus pal",
  "Treasure chest",
  "Trail radio",
  "Strawberry chair",
  "Lily fountain",
  "Moon light",
  "Pinecone express",
  "Honey pot",
  "Starlight pet bed",
  "Forest easel",
  "Snow globe",
  "Owl clock",
  "Boba drink",
  "Heart pillow",
  "Pizza",
  "Peachwood table",
].map(
  (name, id) =>
    name && [
      name,
      starters.includes(id) ? 0 : 5 * Math.round(sizes[id] ** 2 / 40),
    ],
);
export const companions = [
  "Cloud dragon",
  "Winged fox",
  "Fairy bunny",
  "Forest dragon",
];
export const petName = (c) => c.name || companions[c.pet - 13];
export const snacks = ["Apple", "Blueberries", "Carrot"];
export const stages = ["Egg", "Hatchling", "Kid", "Adult"];
export const stageOf = (c) =>
  !c.pet ? 0 : (c.growth || 0) >= 6 ? 3 : (c.growth || 0) >= 3 ? 2 : 1;
// Stable album IDs: each sheet is a block of 16. The first block keeps all original IDs.
export const sets = [
  { name: "Base Camp", page: "Today", start: 0 },
  { name: "Guardian Grove", page: "Arena", start: 16 },
  { name: "Thinking Wilds", page: "Wilds", start: 32 },
];
export const setSize = 16;
export const portraits = [
  "Pip",
  "Breeze",
  "Skip",
  "Russet",
  "Honey",
  "Bramble",
  "Professor Fig",
  "Ripple",
  "Flutter",
  "Nimbus",
  "Pebble",
  "Luna",
  "Sol",
  "Amethyst",
  "Starlight",
  "Ember",
  "Scout",
  "Cinder",
  "Brook",
  "Fern",
  "Summit",
  "Quill",
  "Harvest Basket",
  "Echo",
  "Trail Map",
  "Obsidian Egg",
  "River Crystal",
  "Wizard’s Hat",
  "Stone Gate",
  "Tree Library",
  "Golden Castle",
  "Shadow Dragon",
  "Cave Crystal",
  "Raven Feather",
  "Flurry",
  "Knight’s Shield",
  "Marsh Lotus",
  "Cog",
  "Skipper",
  "Golden Compass",
  "Prism Fox",
  "Raven Sage",
  "Snow Sphinx",
  "Castle Captain",
  "Lotus Lynx",
  "Gear Griffin",
  "River Spirit",
  "The Oracle",
];
export const tiers = [
  { name: "Common", odds: 55, start: 0, count: 6 },
  { name: "Uncommon", odds: 30, start: 6, count: 5 },
  { name: "Rare", odds: 12, start: 11, count: 3 },
  { name: "Ultra Rare", odds: 3, start: 14, count: 2 },
];
export const rarity = (id) =>
  tiers.find(
    (t) => id % setSize >= t.start && id % setSize < t.start + t.count,
  );
export function draw(roll, pick, region = 0) {
  let ceiling = 0;
  const tier = tiers.find((t) => roll * 100 < (ceiling += t.odds));
  return sets[region].start + tier.start + Math.floor(pick * tier.count);
}
export const groveBoss = (f) => !f.stage && !f.table;
export const wildBoss = (r) => r.level === 5 && !r.daily && r.game == null;
export const pausedFight = (f) =>
  groveBoss(f) && !!f.feedback && !f.feedback.correct && !f.feedback.saved;
export const pausedPuzzle = (r) => wildBoss(r) && r.misses > 0 && !r.saved;
export const lifeCost = 10;
export const lives = (c) => c?.lifelines ?? 2;
// day is already the town's local calendar date. Use the same Monday as weekly quests.
export const refundWeek = (day) =>
  DateTime.fromISO(day, { zone: "utc" }).startOf("week").toISODate();
export function refundOffer(c, target, week) {
  if (
    !Number.isInteger(target) ||
    !c.owned.includes(target) ||
    !furniture[target]?.[1]
  )
    return null;
  const [name, price] = furniture[target];
  // Older rooms saved ownership without a purchase receipt.
  const paid = c.paid?.[target] ?? price;
  const full = c.fullRefundWeek !== week;
  return {
    target,
    name,
    paid,
    full,
    coins: full ? paid : Math.round((paid * 9) / 10),
  };
}
export function campView(s, day) {
  const camp = s.camp ?? {
    coins: 15,
    owned: [...starters],
    layout: { 2: [35, 74], 3: [53, 81], 9: [68, 71] },
    warmth: 0,
    cards: {},
  };
  // Keep eggs already being warmed in the original camp.
  const current =
    !camp.foundIn && camp.warmth > 0 && !camp.pet
      ? { ...camp, foundIn: "Base Camp" }
      : camp;
  return current.today?.day === day
    ? current
    : { ...current, today: { day, done: [] } };
}
export function discover(s, day, key) {
  const c = (s.camp = campView(s, day));
  if (c.today.done.includes(key)) return;
  c.today.done.push(key);
  if (c.today.done.length === 3) c.lifelines = lives(c) + 1;
  c.coins += 5;
  if (c.foundIn && !c.pet) c.warmth = Math.min(3, c.warmth + 1);
}
// Unopened rewards carry over. Only validated challenge completions can earn one.
export function earnRegion(s, day, region, result) {
  const c = (s.camp = campView(s, day));
  // Roll only on a finished challenge. The third success guarantees an egg.
  if (!c.foundIn && !c.pet) {
    c.searches = (c.searches || 0) + 1;
    if (c.searches >= 3 || Math.random() < 1 / 3) {
      c.foundIn = sets[region].name;
      result.foundEgg = true;
      delete c.searches;
    }
  }
  const rewards = (c.rewards ??= {});
  const reward = (rewards[region] ??= { pending: 0 });
  if (reward.day === day) return;
  reward.day = day;
  reward.pending++;
}
export const missing = (c, region) =>
  Array.from({ length: setSize }, (_, i) => sets[region].start + i).filter(
    (id) => !c.cards[id],
  );
// Mastering a skill lets the child choose a card that is still missing.
export function earnPick(s, day, region, result) {
  const c = (s.camp = campView(s, day));
  const picks = c.picks?.[region] || 0;
  if (picks >= missing(c, region).length) return;
  (c.picks ??= {})[region] = picks + 1;
  result.pick = true;
}
function check(test, message = "Try another item.") {
  if (!test) throw Error(message);
}
export function campAction(s, a, day) {
  const c = (s.camp = campView(s, day));
  const { target } = a;
  switch (a.type) {
    case "campLife": {
      const buy = a.mode === "buy";
      check(buy || a.mode === "use", "Choose a lifeline.");
      let question;
      if (!buy) {
        const round =
          a.region === "fight"
            ? s.fight
            : a.region === "wild"
              ? s.wild?.round
              : a.region === "grove"
                ? s.groveArcade?.round
                : null;
        check(round && round.id === target, "Resume your challenge.");
        question = a.region === "fight" ? round.feedback : round;
        check(
          (a.region === "fight" ? pausedFight(round) : pausedPuzzle(round)) &&
            question &&
            !question.saved &&
            (a.region === "fight"
              ? question.index === a.step && !question.correct
              : question.step === a.step && question.misses > 0),
          "Try the current question.",
        );
      }
      if (buy || !lives(c)) {
        check(
          a.price === lifeCost && c.coins >= lifeCost,
          "Check your Adventure Coins.",
        );
        c.coins -= lifeCost;
        if (buy) c.lifelines = lives(c) + 1;
      } else c.lifelines = lives(c) - 1;
      if (question) question.saved = true;
      break;
    }
    case "campChest":
    case "campBonus":
    case "campRegion": {
      const region = a.type === "campRegion" ? a.region : 0;
      if (a.type === "campRegion") {
        check(
          Number.isInteger(region) &&
            region > 0 &&
            region < sets.length &&
            c.rewards?.[region]?.pending > 0,
          "Finish a challenge in this region first.",
        );
        c.rewards[region].pending--;
      }
      const bonus = a.type === "campBonus";
      const key = region ? "region" + region : bonus ? "bonus" : "chest";
      check(region || !c.today[key], "You already opened this card today.");
      check(
        !bonus || c.today.done.length >= 3,
        "Finish three adventures first.",
      );
      const id = draw(Math.random(), Math.random(), region);
      const duplicate = !!c.cards[id];
      if (duplicate) c.coins += 5;
      c.cards[id] = (c.cards[id] || 0) + 1;
      c.today[key] = { id, duplicate };
      c.today.latest = key;
      break;
    }
    case "campPick": {
      const { region } = a;
      check(
        Number.isInteger(region) &&
          sets[region] &&
          c.picks?.[region] > 0 &&
          missing(c, region).includes(target),
        "Choose a card you haven’t found yet.",
      );
      c.picks[region]--;
      c.cards[target] = 1;
      break;
    }
    case "campFind":
    case "campCreate":
      check(a.day === day, "A new day has started. Refresh Base Camp.");
      discover(s, day, a.type === "campFind" ? "find" : "create");
      break;
    case "campHatch": {
      check(
        c.foundIn && c.warmth === 3 && !c.pet,
        "Your egg needs more warmth.",
      );
      const available = companions
        .map((_, i) => 13 + i)
        .filter((id) => id !== c.lastPet);
      const unseen = available.filter((id) => !c.journal?.[id]);
      const pool = unseen.length ? unseen : available;
      c.pet = pool[Math.floor(Math.random() * pool.length)];
      c.growth = 0;
      c.owned.push(c.pet);
      c.layout[c.pet] = [52, 65];
      break;
    }
    case "campRelease":
      check(stageOf(c) === 3, "Your buddy can return to the wild as an adult.");
      check(
        c.pet && target === c.pet && a.confirm === true,
        "Choose your buddy before releasing it.",
      );
      c.journal ??= {};
      c.journal[c.pet] = { name: petName(c), home: c.foundIn || "Base Camp" };
      c.lastPet = c.pet;
      c.owned = c.owned.filter((id) => id !== c.pet);
      delete c.layout[c.pet];
      if (c.upstairs) delete c.upstairs[c.pet];
      delete c.pet;
      delete c.growth;
      delete c.name;
      delete c.foundIn;
      delete c.today.snack;
      delete c.today.played;
      c.warmth = 0;
      break;
    case "campFeed":
      check(
        c.pet && snacks.includes(a.snack),
        "Choose a snack for your buddy.",
      );
      if (!c.today.snack) c.growth = Math.min(6, (c.growth || 0) + 1);
      c.today.snack = a.snack;
      break;
    case "campPlay":
      check(c.pet, "Hatch your egg first.");
      if (!c.today.played) c.growth = Math.min(6, (c.growth || 0) + 1);
      c.today.played = true;
      break;
    case "campName":
      check(
        c.pet &&
          typeof a.name === "string" &&
          a.name.trim() &&
          a.name.length <= 20,
        "Choose a name up to 20 letters long.",
      );
      c.name = a.name.trim();
      break;
    case "campBuy": {
      check(
        Number.isInteger(target) &&
          target >= 0 &&
          furniture[target] &&
          !c.owned.includes(target),
      );
      const price = furniture[target][1];
      check(
        a.price === price,
        "The shop price changed. Reload the app to see the new price.",
      );
      check(c.coins >= price, "You need more Adventure Coins.");
      c.coins -= price;
      c.owned.push(target);
      (c.paid ??= {})[target] = price;
      break;
    }
    case "campRefund": {
      const week = refundWeek(day);
      const offer = refundOffer(c, target, week);
      check(offer, "Only furniture and toys you bought can be returned.");
      check(
        a.confirm === true && a.coins === offer.coins,
        "The refund changed. Close this window and check the amount again.",
      );
      c.owned = c.owned.filter((id) => id !== target);
      delete c.layout[target];
      if (c.upstairs) delete c.upstairs[target];
      if (c.paid) delete c.paid[target];
      if (offer.full) c.fullRefundWeek = week;
      c.coins += offer.coins;
      break;
    }
    case "campFloor":
      check(!c.upstairs, "You already have a second floor.");
      check(
        a.confirm === true && c.coins >= floorCost,
        "Save 200 Adventure Coins to build upstairs.",
      );
      c.coins -= floorCost;
      c.upstairs = {};
      break;
    case "campMove": {
      check(c.owned.includes(target));
      const room = a.floor === 2 ? c.upstairs : c.layout;
      check(
        room && [1, 2].includes(a.floor ?? 1),
        "Build the second floor first.",
      );
      const { x, y } = a;
      check(
        Number.isFinite(x) &&
          x >= 0 &&
          x <= 100 &&
          Number.isFinite(y) &&
          y >= 0 &&
          y <= 100,
      );
      const old = room[target];
      delete c.layout[target];
      if (c.upstairs) delete c.upstairs[target];
      room[target] = [x, y];
      if (!old || old[0] !== x || old[1] !== y) discover(s, day, "room");
      break;
    }
    case "campStore":
      check(c.owned.includes(target));
      delete c.layout[target];
      if (c.upstairs) delete c.upstairs[target];
      break;
    default:
      throw Error("Unknown action.");
  }
}
