import { reasoning } from "./learning.js";
export const lands = [
  ["Mystic Caverns", "Patterns", "🔮", "Prism Fox", "Pattern Finder"],
  ["Raven’s Hollow", "Critical thinking", "🐦‍⬛", "Raven Sage", "Evidence Scout"],
  ["Puzzle Peaks", "Logic", "🏔️", "Snow Sphinx", "Clue Keeper"],
  ["Strategist’s Keep", "Planning", "🏰", "Castle Captain", "Master Planner"],
  ["Memory Marsh", "Memory", "🪷", "Lotus Lynx", "Memory Keeper"],
  ["Inventor’s Workshop", "Coding", "⚙️", "Gear Griffin", "Code Crafter"],
  ["Wisdom Falls", "Decisions", "💧", "River Spirit", "Wise Explorer"],
  ["Oracle’s Temple", "Mixed trials", "🔱", "The Oracle", "Wilds Champion"],
];
export const games = [
  ["Bridge Builder", "🌉", "Build to an exact length", 3],
  ["Dragon Defender", "🐉", "Power the castle shield", 0],
  ["Merchant’s Market", "🧺", "Stock a stall and count change", 6],
  ["Railway Rescue", "🚂", "Lay a safe route", 3],
  ["Gem Quest", "💎", "Complete a pattern", 0],
  ["Escape the Dungeon", "🗝️", "Open three linked locks", 2],
  ["Robot Rescue", "🤖", "Program a rescue", 5],
  ["Island Survival", "🏝️", "Pack for an expedition", 6],
];
export const levelNames = [
  "Explorer",
  "Scout",
  "Ranger",
  "Champion",
  "Guardian",
];
const evidence = [
  [
    "🌧️ 🐾 🏕️",
    "Paw prints lead into camp. Foxes and dogs both live nearby. What do we know for sure?",
    "An animal walked here",
    "A fox took the food",
    "A dog lives in the tent",
    "Prints show a visit. We need more clues to identify the visitor.",
  ],
  [
    "🌱 ☀️ 🌿",
    "One seed got light and water. Another got neither. Only the first grew. Did light alone make the difference?",
    "We cannot tell yet",
    "Yes, light was the only change",
    "No plant needs water",
    "Two things changed. Keep water equal to test light.",
  ],
  [
    "🐦 🐦 🌳",
    "Noah saw two birds in one tree. He says only two birds live in the forest. What would help check his claim?",
    "Look in more trees",
    "Measure that tree",
    "Count its leaves",
    "One tree is only part of the forest.",
  ],
  [
    "🗺️ 🌉 🚧",
    "An old map shows a bridge. A ranger says it closed today. What is the best way to check the route?",
    "Check today’s trail notice",
    "Trust the old map",
    "Count the river rocks",
    "Look for current information about the bridge.",
  ],
  [
    "🍪 🐿️ 🍂",
    "A cookie went missing. A squirrel was nearby. Which clue would best show what happened?",
    "A video of the cookie disappearing",
    "A drawing of a squirrel",
    "A list of favorite snacks",
    "Being nearby does not prove who took it.",
  ],
  [
    "🐢 🏁 🐇",
    "A rabbit crossed the finish line before a turtle. Which statement is an opinion?",
    "The rabbit was more fun to watch",
    "The turtle finished second",
    "The rabbit finished first",
    "People can disagree about what is fun.",
  ],
  [
    "🕯️ 🌬️ 🪟",
    "A candle went out when a window opened. How can we check whether the wind was blowing in?",
    "Watch a ribbon by the window",
    "Measure the glass",
    "Count the windows",
    "A ribbon moves when air moves.",
  ],
  [
    "⛵ 🌊 🧪",
    "Which test best compares how much two toy boats can carry?",
    "Add identical coins to each until it sinks",
    "Put rocks in one and cotton in the other",
    "Choose the brighter boat",
    "Use the same weights to make a fair comparison.",
  ],
  [
    "🏡 🌡️ 🌲",
    "A shaded porch is cooler than a sunny lawn. Which measurement helps test whether shade matters?",
    "Compare two parts of the lawn at the same time, one shaded",
    "Check yesterday’s rain",
    "Measure the height of the house",
    "Keep the surface and time the same.",
  ],
  [
    "🎣 🐟 🪣",
    "Luz caught more fish on Tuesday. She used new bait and fished twice as long. What should she do next to compare baits?",
    "Fish for equal times with each bait",
    "Keep changing both things",
    "Use a different lake every time",
    "Change one thing at a time.",
  ],
  [
    "📚 🦉 🏷️",
    "A shelf says 12 books. You count 10. What should you do before saying two are lost?",
    "Check the borrowing list",
    "Buy two books",
    "Blame the last visitor",
    "Someone might have borrowed them.",
  ],
  [
    "🌨️ 👣 🥾",
    "A trail of boot prints stops beside a sled. What is a possible explanation, but still a guess?",
    "The walker rode away on the sled",
    "There are boot prints",
    "A sled is nearby",
    "Spot the part nobody observed.",
  ],
];
const signs = ["🔷", "⭐", "🍀", "🔺", "🟣", "🌙"];
const steps = ["→", "↓", "←", "↑"];
export function walk(p, moves) {
  let at = p.start,
    visited = [at];
  for (const m of moves) {
    const dir = steps.indexOf(m[0]);
    if (dir < 0) return null;
    for (let i = 0; i < (m.endsWith("2") ? 2 : 1); i++) {
      if (
        (dir === 0 && at % p.size === p.size - 1) ||
        (dir === 2 && at % p.size === 0)
      )
        return null;
      at += [1, p.size, -1, -p.size][dir];
      if (at < 0 || at >= p.size * p.size || p.rocks.includes(at)) return null;
      visited.push(at);
    }
  }
  return visited;
}
import { passages } from "./grade3.js";
export const groveGames = [
  ["Acorn Rush", "🐿️", "Hit the target sum"],
  ["Dragon Orchard", "🍎", "Count equal groups"],
  ["Otter Picnic", "🦦", "Share the catch equally"],
  ["Spell Forge", "🪄", "Build a word from clues"],
  ["Moon Bakery", "🥧", "Serve fractions of a pie"],
  ["Story Sleuth", "🦉", "Find clues in a story"],
  ["Pocket Change", "🪙", "Make change at the market"],
];
const spellings = [
  ["forest", "A place full of trees", "🌲"],
  ["bridge", "Cross the river on this", "🌉"],
  ["shield", "A knight uses this for protection", "🛡️"],
  ["garden", "A place to grow flowers", "🌻"],
  ["castle", "A royal home with towers", "🏰"],
  ["dragon", "A creature that breathes fire", "🐲"],
  ["rocket", "A vehicle that flies into space", "🚀"],
  ["island", "Land surrounded by water", "🏝️"],
  ["basket", "A woven container with a handle", "🧺"],
  ["winter", "The coldest season", "❄️"],
  ["rabbit", "A hopping animal with long ears", "🐰"],
  ["school", "Where you go to learn", "🏫"],
];
// Four number choices built from likely mistakes, then from nearby numbers.
// How many wrong choices fall below the answer varies, so size gives no clue.
function numberChoices(n, slips, rand, mix) {
  const pool = [
    ...new Set([
      ...mix(slips),
      ...mix([n - 1, n + 1, n - 2, n + 2, n - 3, n + 3]),
    ]),
  ].filter((v) => v > 0 && v !== n);
  const low = pool.filter((v) => v < n),
    high = pool.filter((v) => v > n);
  const below = Math.min(rand(4), low.length);
  return [n, ...low.slice(0, below), ...high.slice(0, 3 - below)].map(String);
}
function grovePuzzle(r, rand, mix) {
  const kind = r.land,
    d = r.difficulty;
  const base = { kind, title: groveGames[kind][0] };
  const numbers = (n, k = 1) =>
    Array.from({ length: n }, (_, i) => String(i + k));
  const pick = (n, slips, other) => ({
    ...base,
    ...other,
    type: "pick",
    choices: mix(numberChoices(n, slips, rand, mix)),
    answer: [String(n)],
  });
  if (kind === 0) {
    const count = d >= 3 ? 3 : 2,
      values = mix(numbers(10, 2))
        .slice(0, 7)
        .map((v) => String(+v + (d - 1) * 10));
    const answer = values.slice(0, count),
      target = answer.reduce((a, v) => a + Number(v), 0);
    return {
      ...base,
      type: "sum",
      q:
        "Pick " +
        count +
        " different baskets to collect exactly " +
        target +
        " acorns.",
      choices: mix(values),
      target,
      answer,
      hint: "Subtract one basket from the target to see how many more you need.",
      why: "One way is " + answer.join(" + ") + " = " + target + ".",
    };
  }
  if (kind === 1) {
    const rows = 2 + rand(2 + d),
      cols = 2 + rand(4 + d);
    const slips = [
      rows + cols,
      (rows - 1) * cols,
      (rows + 1) * cols,
      rows * (cols - 1),
      rows * (cols + 1),
    ];
    return pick(rows * cols, slips, {
      rows,
      cols,
      q: "Each tree grows the same number of apples. How many apples can the dragon pick?",
      hint: "Count one tree, then count by that number.",
      why: rows + " trees × " + cols + " apples = " + rows * cols + " apples.",
    });
  }
  if (kind === 2) {
    const groups = 2 + rand(2 + d),
      n = 2 + rand(4 + d);
    return pick(n, [groups, n + groups, groups * n - groups], {
      groups,
      total: groups * n,
      q:
        "Share " +
        groups * n +
        " fish equally among " +
        groups +
        " otters. How many fish does each get?",
      hint: "Try multiplying the number of otters by each choice.",
      why: groups * n + " ÷ " + groups + " = " + n + " fish per otter.",
    });
  }
  const offset = Array.from(r.seed).reduce(
    (a, c) => (a * 31 + c.charCodeAt(0)) >>> 0,
    0,
  );
  if (kind === 3) {
    const [word, q, art] = spellings[(offset + r.step) % spellings.length];
    const answer = word.toUpperCase().split("");
    return {
      ...base,
      type: "spell",
      art,
      q: q + ". Tap the letters in order. You can reuse letters.",
      choices: mix([...new Set(answer)]),
      answer,
      hint: "Start with " + answer[0] + ".",
      why: "The word is " + word + ".",
    };
  }
  if (kind === 4) {
    const parts = [3, 4, 6, 8][rand(4)],
      n = 1 + rand(parts - 1);
    return {
      ...base,
      type: "pie",
      parts,
      q:
        "Serve " +
        n +
        "/" +
        parts +
        " of the pie. Tap that many different slices.",
      choices: numbers(parts),
      answer: numbers(n),
      hint: "The bottom number counts all the equal slices.",
      why:
        n + " out of " + parts + " equal slices make " + n + "/" + parts + ".",
    };
  }
  if (kind === 5) {
    const row = passages[(offset + r.step) % passages.length];
    const [q, a, b, c, why] = row[1 + rand(4)];
    return {
      ...base,
      type: "pick",
      story: row[0],
      q,
      choices: mix([a, b, c]),
      answer: [a],
      hint: "Read the passage again. Which choice fits the details?",
      why,
    };
  }
  const cost = 20 + rand(76),
    target = 100 - cost;
  const choices = ["25", "10", "5", "1"],
    answer = [];
  let left = target;
  for (const v of choices)
    while (left >= +v) {
      left -= +v;
      answer.push(v);
    }
  return {
    ...base,
    type: "market",
    cost,
    target,
    answer,
    choices,
    q:
      "A customer pays $1 for a " +
      cost +
      "¢ snack. Tap coins to give the right change.",
    hint: "One dollar is 100 cents.",
    why: "100¢ − " + cost + "¢ = " + target + "¢.",
  };
}
export function puzzle(r) {
  let seed = 0;
  for (const c of r.seed + "#" + r.step)
    seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const rand = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((n * seed) / 4294967296);
  };
  const mix = (xs) => {
    const a = [...xs];
    for (let i = a.length - 1; i; i--) {
      const j = rand(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  if (r.grove) return grovePuzzle(r, rand, mix);
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const d = r.difficulty,
    i = r.step,
    game = r.game;
  const kind = game != null ? games[game][3] : r.land === 7 ? i : r.land;
  // Preserve the puzzle sequence for already-started rounds and team games.
  if (
    r.rules >= 3 &&
    game == null &&
    !r.daily &&
    i === 1 &&
    [2, 4, 5].includes(r.level)
  )
    return reasoning(kind, d, rand, mix);
  const base = (type, title, q, choices, answer, hint, why, extra = {}) => ({
    type,
    title,
    q,
    choices,
    answer,
    hint,
    why,
    kind,
    ...extra,
  });
  const choice = (title, q, options, art, hint, why) =>
    base("pick", title, q, mix(options), [options[0]], hint, why, { art });
  const near = (n, slips) => numberChoices(n, slips, rand, mix);
  const tiles = mix(signs);
  const gameName = games[game]?.[0];
  if (game === 0 || (game == null && kind === 3 && i % 2 === 0)) {
    const planks = mix(list(6 + d, (k) => k + 1));
    const count = d < 3 ? 2 : d < 5 ? 3 : 4;
    const lengths = planks.slice(0, count);
    const target = lengths.reduce((x, y) => x + y);
    const unit = d === 5 ? "half-meter" : "meter";
    return base(
      "bridge",
      "Bridge Builder",
      "Cross " +
        (d === 5 ? target / 2 : target) +
        " meters using exactly " +
        count +
        " planks. Each block is " +
        (d === 5 ? "half a meter." : "one meter."),
      mix(planks).map(String),
      lengths.map(String),
      "Try subtracting your first plank from " + target + " blocks.",
      "One crossing uses " +
        lengths.join(" + ") +
        " = " +
        target +
        " " +
        unit +
        " blocks.",
      { target },
    );
  }
  if (game === 1) {
    const x = 2 + rand(4 + d),
      y = 2 + rand(3 + d),
      z = i ? 1 + rand(x) : 0;
    const n = x * y - z;
    return {
      ...choice(
        gameName,
        "Each crystal powers one shield. " +
          (z ? z + " have been used. " : "") +
          "How many shields can you cast?",
        near(n, [x * y, x * y + z, x + y - z, n - y, n + y]),
        "🐉",
        "Count equal rows, then remove used crystals.",
        x + " × " + y + " − " + z + " = " + n + ".",
      ),
      x,
      y,
      z,
    };
  }
  if (game === 2) {
    const price = 3 + rand(6),
      stock = 2 + rand(4),
      bill = 10 * stock;
    const cost = price * stock;
    const target = [cost, bill - cost, (price - 1) * stock][i];
    const q = [
      "Restock " +
        stock +
        " baskets at " +
        price +
        " coins each. Pay the supplier.",
      "A customer pays " +
        bill +
        " coins for " +
        stock +
        " baskets at " +
        price +
        " each. Give change.",
      "Sell " +
        stock +
        " baskets for " +
        price +
        " each. You spent 1 coin per basket. Put your profit in the jar.",
    ][i];
    const coins = [20, 10, 5, 2, 1],
      answer = [];
    let rest = target;
    for (const c of coins)
      while (rest >= c) {
        answer.push(String(c));
        rest -= c;
      }
    return base(
      "market",
      gameName,
      q,
      coins.map(String),
      answer,
      [
        "Add the price once per basket.",
        "Subtract the total price from the payment.",
        "Take away the cost of all baskets.",
      ][i],
      [
        stock + " × " + price + " = " + cost,
        bill + " − " + cost + " = " + target,
        cost + " − " + stock + " = " + target,
      ][i],
      { target, stock, price },
    );
  }
  if (
    game === 3 ||
    game === 6 ||
    (game == null && (kind === 5 || kind === 3))
  ) {
    const robot = kind === 5,
      size = 3 + Math.min(3, d - 1),
      flip = rand(2),
      start = flip ? size - 1 : 0;
    const east = flip ? "←" : "→";
    const path = mix([
      ...Array(size - 1).fill(east),
      ...Array(size - 1).fill("↓"),
    ]);
    const route = walk({ start, size, rocks: [] }, path);
    const rocks = mix(
      list(size * size, (x) => x).filter((x) => !route.includes(x)),
    ).slice(0, d + 1);
    const stop = route[size - 1],
      goal = route.at(-1);
    const answer = [];
    path.forEach((m, j) => {
      if (robot && answer.at(-1) === m) answer[answer.length - 1] = m + "2";
      else answer.push(m);
    });
    const limit = robot ? answer.length : path.length;
    return base(
      "route",
      robot ? "Robot Rescue" : "Railway Rescue",
      robot
        ? "Collect the battery and reach the fox in " +
            limit +
            " commands or fewer. ×2 repeats a move."
        : "Lay " +
            limit +
            " tracks. Stop at the station on your way to the castle.",
      robot ? [...steps, ...steps.map((s) => s + "2")] : steps,
      answer,
      "Plan a path through the middle stop. Avoid the rocks.",
      "One route is " + answer.join(" ") + ".",
      { start, size, rocks, stop, goal, robot, limit },
    );
  }
  if (game == null && kind === 0 && i === 2) {
    const start = 2 + rand(2),
      grow = 1 + rand(Math.min(3, d)),
      n = start + grow * 3;
    return {
      ...choice(
        "Growing gardens",
        "Each garden adds the same number of flowers. How many flowers belong in garden 4?",
        near(n, [n - grow, n + grow, start + n]),
        "",
        "Compare the first two gardens. What changes?",
        "Each garden has " + grow + " more flowers.",
      ),
      garden: [start, start + grow, start + 2 * grow],
    };
  }
  if (game === 4 || (game == null && kind === 0)) {
    if (game == null && i === 1) {
      const x = 1 + rand(8),
        inc = 1 + rand(4),
        values = [x];
      for (let k = 0; k < 5; k++)
        values.push(values.at(-1) + inc + (d > 2 ? k : 0));
      const n = values.pop();
      return choice(
        "Stepping stones",
        "Which number belongs on the next stone?",
        near(n, [values.at(-1) + inc, n + inc, n - inc]),
        values.join("   ·   ") + "   ·   ?",
        "Compare neighboring stones.",
        d > 2
          ? "The jumps grow by one each time."
          : "Add " + inc + " each time.",
      );
    }
    const motif = tiles.slice(0, 2 + Math.floor(d / 2));
    if (d >= 3) motif.splice(1, 0, motif[0]);
    const sequence = list(motif.length * 2 + 1, (k) => motif[k % motif.length]);
    const count = d > 2 ? 3 : 2,
      answer = list(count, (k) => motif[(k + 1) % motif.length]);
    return base(
      "gems",
      "Gem Quest",
      "Finish the necklace. Tap the next " + count + " gems in order.",
      mix(tiles.slice(0, 5)),
      answer,
      "Look for the shortest group that repeats.",
      "Repeat " + motif.join(" ") + " from the start.",
      { sequence },
    );
  }
  if (game === 5) {
    const key = Number(r.seed.charCodeAt(0) % 6) + 2;
    const code = [key, key + 2, 2 * key + 2];
    const n = code[i];
    const q = [
      "Two identical keys balance " +
        2 * key +
        " stones. How many stones equal one key?",
      "The second lock is two more than your first key.",
      "The final lock needs the sum of your two keys.",
    ][i];
    return choice(
      gameName,
      q,
      near(
        n,
        [
          [2 * key, key + 2, 2 * key - 2],
          [key, 2 * key, key + 1],
          [2 * key, key + 2, 2 * key + 4],
        ][i],
      ),
      i
        ? "🗝️ " + code.slice(0, i).join("    🗝️ ") + "    🔒"
        : "🗝️ 🗝️  ⚖️  " + 2 * key + " 🪨",
      i
        ? "Use your collected key numbers."
        : "Split the stones into two equal piles.",
      [
        "Divide " + 2 * key + " by two.",
        key + " + 2 = " + n,
        code[0] + " + " + code[1] + " = " + n,
      ][i],
    );
  }
  if (game == null && kind === 6 && i % 2 === 1) {
    const people = 4 + rand(3) + d,
      small = 2 + rand(2);
    // The first boat is the answer. Rounds saved before rules 2 keep their boats.
    let offers = [
      [people, small + 1],
      [people + 1, small + 4],
      [people - 1, small],
    ];
    let why =
      "The cheapest boat is one seat short. The exact fit costs less than the largest boat.";
    if (r.rules >= 2) {
      const spare = rand(3),
        price = small + 2;
      const tooSmall = [people - 1 - rand(2), price + (rand(2) ? 2 : -1)];
      const dearer = [spare ? people + rand(spare) : people + 2, price + 1];
      offers = [[people + spare, price], dearer, tooSmall];
      why =
        "The boat with " +
        tooSmall[0] +
        " seats is too small. Of the boats that fit, " +
        price +
        " coins is the lowest price.";
    }
    const labels = offers.map(
      ([n, price]) => n + " seats · " + price + " coins",
    );
    return choice(
      "The last ferry",
      "Take " +
        people +
        " friends across in one boat. Which boat fits everyone for the fewest coins?",
      labels,
      "⛵  " + people + " passengers",
      "Rule out boats that are too small, then compare prices.",
      why,
    );
  }
  if (game === 7 || kind === 6) {
    const days = 2 + rand(2 + d),
      cost = 2 + rand(3),
      food = 1 + rand(2),
      budget = days * (cost + food) + 1;
    const choices = ["💧 Water", "🍎 Food", "🧸 Toy"];
    return base(
      "island",
      "Island Survival",
      "Pack one water and one food per day for " +
        days +
        " days. Stay within " +
        budget +
        " coins.",
      choices,
      [...Array(days).fill(choices[0]), ...Array(days).fill(choices[1])],
      "Meet every need before buying extras.",
      days +
        " × (" +
        cost +
        " + " +
        food +
        ") costs " +
        (budget - 1) +
        " coins.",
      { days, prices: [cost, food, 3], budget },
    );
  }
  if (kind === 1 && i === 2) {
    const left = 2 + rand(3),
      right = 2 + rand(4),
      shared = 1 + rand(d + 1),
      n = left + right + shared;
    return {
      ...choice(
        "Two clubs",
        "Some heroes joined both clubs. How many different heroes joined at least one club?",
        near(n, [n + shared, left + right, left + shared, right + shared]),
        "",
        "Each dot is a hero. Count the middle only once.",
        left +
          " + " +
          shared +
          " + " +
          right +
          " = " +
          n +
          " different heroes.",
      ),
      venn: [left, shared, right],
    };
  }
  if (kind === 2 && i % 2 === 1) {
    const a = 2 + rand(3 + d),
      b = 1 + rand(3 + d),
      m = d > 2 ? 3 : 2;
    return {
      ...choice(
        "Crystal scales",
        "The scales balance. What is the weight of one moon?",
        near(b, [a, a + b, m * b]),
        "",
        "Find one star first. Take it off the second total.",
        "A star weighs " +
          a +
          ". Subtract " +
          a +
          " from " +
          (a + m * b) +
          " and split the rest among " +
          m +
          " moons.",
      ),
      balance: [a, m, b],
    };
  }
  if (kind === 1) {
    const [art, q, a, b, c, why] =
      evidence[((r.level - 1) * 3 + i + rand(2) * 6) % evidence.length];
    return choice(
      "Raven’s casebook",
      q,
      [a, b, c],
      art,
      "What did someone actually see or measure?",
      why,
    );
  }
  if (kind === 2) {
    const animals = mix([
      "🦊 Fox",
      "🦉 Owl",
      "🐇 Rabbit",
      "🦁 Lion",
      "🐼 Panda",
    ]).slice(0, d < 3 ? 3 : d < 5 ? 4 : 5);
    const answer = mix([
      "💎 Diamond",
      "🔴 Ruby",
      "🟢 Emerald",
      "🟡 Gold",
      "🔵 Sapphire",
    ]).slice(0, animals.length);
    const clues = [
      animals[1] + " has " + answer[1] + ".",
      animals[0] + " does not have " + answer[2] + ".",
    ];
    for (let j = 3; j < animals.length; j++)
      clues.push(animals[j] + " has " + answer[j] + ".");
    return base(
      "logic",
      "The missing treasure",
      "Give each animal a different treasure.",
      mix(answer),
      answer,
      "Start with the clues that tell you who has a treasure.",
      animals[0] +
        " can only have " +
        answer[0] +
        ". Give the last treasure to " +
        animals[2] +
        ".",
      { animals, clues: mix(clues) },
    );
  }
  const sequence = list(2 + d, () => tiles[rand(4)]);
  const reverse = d >= 3 && i % 2 === 1;
  const answer = reverse ? [...sequence].reverse() : sequence;
  return base(
    "memory",
    "Lotus lights",
    reverse
      ? "Remember the symbols. Hide them, then tap them in reverse order, from last to first."
      : "Remember the symbols. Hide them, then tap them in the same order.",
    tiles.slice(0, 4),
    answer,
    "Remember them in pairs.",
    "Say the symbols out loud as you look.",
    { sequence },
  );
}
export function solves(p, values) {
  if (
    !Array.isArray(values) ||
    values.length > 60 ||
    values.some((v) => !p.choices.includes(v))
  )
    return false;
  const total = values.reduce((n, v) => n + Number(v), 0);
  if (p.type === "route") {
    const path = walk(p, values);
    return (
      values.length <= p.limit &&
      path?.at(-1) === p.goal &&
      path.includes(p.stop)
    );
  }
  if (p.type === "pie")
    return (
      new Set(values).size === values.length &&
      values.length === p.answer.length
    );
  if (p.type === "sum" || p.type === "bridge")
    return (
      new Set(values).size === values.length &&
      values.length === p.answer.length &&
      total === p.target
    );
  if (p.type === "market") return total === p.target;
  if (p.type === "island")
    return (
      p.choices
        .slice(0, 2)
        .every((c) => values.filter((v) => v === c).length >= p.days) &&
      values.reduce((n, v) => n + p.prices[p.choices.indexOf(v)], 0) <= p.budget
    );
  return (
    p.answer.length === values.length &&
    p.answer.every((v, i) => values[i] === v)
  );
}
