export const furniture = [
  ["Fern sofa", 15],
  ["Toadstool seat", 10],
  ["Tea table", 0],
  ["Moon rug", 0],
  ["Sprout", 5],
  ["Story shelf", 15],
  ["Bloom lamp", 10],
  ["Fish bowl", 20],
  ["Berry cake", 5],
  ["Teddy", 0],
  ["Tiny piano", 25],
  ["Telescope", 20],
];
export const companions = ["Cloud dragon", "Winged fox", "Fairy bunny"];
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
export function campView(s, day) {
  const camp = s.camp ?? {
    coins: 15,
    owned: [2, 3, 9],
    layout: { 2: [35, 74], 3: [53, 81], 9: [68, 71] },
    warmth: 0,
    cards: {},
  };
  return camp.today?.day === day ? camp : { ...camp, today: { day, done: [] } };
}
export function discover(s, day, key) {
  const c = (s.camp = campView(s, day));
  if (c.today.done.includes(key)) return;
  c.today.done.push(key);
  c.coins += 5;
  c.warmth = Math.min(3, c.warmth + 1);
}
// Unopened rewards carry over. Only validated challenge completions can earn one.
export function earnRegion(s, day, region) {
  const c = (s.camp = campView(s, day));
  const rewards = (c.rewards ??= {});
  const reward = (rewards[region] ??= { pending: 0 });
  if (reward.day === day) return;
  reward.day = day;
  reward.pending++;
}
function check(test, message = "Try another item.") {
  if (!test) throw Error(message);
}
export function campAction(s, a, day) {
  const c = (s.camp = campView(s, day));
  const { target } = a;
  switch (a.type) {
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
    case "campFind":
    case "campCreate":
      check(a.day === day, "A new day has started. Refresh Base Camp.");
      discover(s, day, a.type === "campFind" ? "find" : "create");
      break;
    case "campHatch":
      check(c.warmth === 3 && !c.pet, "Your egg needs more warmth.");
      c.pet = 13 + Math.floor(Math.random() * 3);
      c.owned.push(c.pet);
      c.layout[c.pet] = [52, 65];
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
          target < furniture.length &&
          !c.owned.includes(target),
      );
      const price = furniture[target][1];
      check(c.coins >= price, "You need more Adventure Coins.");
      c.coins -= price;
      c.owned.push(target);
      break;
    }
    case "campMove": {
      check(c.owned.includes(target));
      const { x, y } = a;
      check(
        Number.isFinite(x) &&
          x >= 0 &&
          x <= 100 &&
          Number.isFinite(y) &&
          y >= 0 &&
          y <= 100,
      );
      const old = c.layout[target];
      c.layout[target] = [x, y];
      if (!old || old[0] !== x || old[1] !== y) discover(s, day, "room");
      break;
    }
    case "campStore":
      check(c.owned.includes(target));
      delete c.layout[target];
      break;
    default:
      throw Error("Unknown action.");
  }
}
