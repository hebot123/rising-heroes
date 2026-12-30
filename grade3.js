import { applied, editing, newTexts } from "./learning.js";
// Guardian Grove. Stage order and progress are versioned separately from future maps.
export const trails = [
  [
    "Wolfwood Trail",
    "Number sense",
    "Round to tens and hundreds",
    "Add within 1,000",
    "Subtract within 1,000",
    "Two-step stories",
  ],
  [
    "Dragon Ridge",
    "Multiplication",
    "Groups of 2, 5 and 10",
    "Threes and fours",
    "Sixes and sevens",
    "Eights and nines",
  ],
  [
    "Crystal River",
    "Division",
    "Share equally",
    "Count groups",
    "Missing factors",
    "Divide within 100",
  ],
  [
    "Whispering Woods",
    "Word skills",
    "Spelling patterns",
    "Plural nouns",
    "Past tense",
    "Prefixes and suffixes",
  ],
  [
    "Stone Mountain",
    "Fractions",
    "Equal parts",
    "Number lines",
    "Equivalent fractions",
    "Compare fractions",
  ],
  [
    "Ancient Library",
    "Reading",
    "Find a detail",
    "Follow the events",
    "Clues in context",
    "Main ideas and lessons",
  ],
  [
    "Golden Valley",
    "Market math",
    "Make change",
    "Time at the market",
    "Area of a stall",
    "Fence the garden",
  ],
  ["Shadow Dragon’s Lair", "Mixed skills"],
];
export function shuffle(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
function card(q, a, why, wrong) {
  a = String(a);
  return {
    q,
    a,
    why,
    options: wrong ? shuffle([a, ...wrong.map(String)]) : undefined,
  };
}
// Two wrong fractions from common mistakes. How many are smaller than the
// answer varies, so its size gives no clue.
function fractionSlips(n, d, slips = []) {
  const value = (v) => v.split("/").reduce((x, y) => x / y);
  const pool = shuffle([
    ...new Set([
      n - 1 + "/" + d,
      n + 1 + "/" + d,
      n + 2 + "/" + d,
      ...(n > 1 ? [n - 2 + "/" + d] : []),
      ...slips,
    ]),
  ]).filter((v) => value(v) !== n / d);
  const low = pool.filter((v) => value(v) < n / d),
    high = pool.filter((v) => value(v) > n / d);
  const below = Math.min(Math.floor(Math.random() * 3), low.length);
  return [...low.slice(0, below), ...high.slice(0, 2 - below)];
}
const words = [
  ["carrying", "carying", "carrieing", "Keep the y before adding -ing."],
  [
    "happier",
    "happyer",
    "hapier",
    "Change the y in happy to i before adding -er.",
  ],
  ["stopped", "stoped", "stopt", "Double the final p before adding -ed."],
  ["making", "makeing", "makking", "Drop the silent e before adding -ing."],
  [
    "running",
    "runing",
    "runninng",
    "Double the final n in run before adding -ing.",
  ],
  ["careful", "carefull", "carefule", "Add -ful with one l to care."],
  ["tried", "tryed", "tride", "Change the y in try to i before adding -ed."],
  ["helpful", "helpfull", "helful", "Keep help and add -ful."],
];
const plurals = [
  ["mouse", "mice", "mouses", "mouse"],
  ["leaf", "leaves", "leafs", "leafes"],
  ["child", "children", "childs", "childrens"],
  ["foot", "feet", "foots", "feets"],
  ["goose", "geese", "gooses", "geeses"],
  ["box", "boxes", "boxs", "boxies"],
  ["berry", "berries", "berrys", "berryes"],
  ["tooth", "teeth", "tooths", "teeths"],
];
const verbs = [
  ["go", "went", "goed", "gone"],
  ["bring", "brought", "brang", "bringed"],
  ["swim", "swam", "swimmed", "swum"],
  ["catch", "caught", "catched", "catch"],
  ["fly", "flew", "flied", "flown"],
  ["write", "wrote", "writed", "written"],
  ["eat", "ate", "eated", "eaten"],
  ["choose", "chose", "choosed", "chosen"],
];
const roots = [
  [
    "rebuild",
    "build again",
    "stop building",
    "build quickly",
    "Re- means again.",
  ],
  ["unsafe", "not safe", "safe again", "very safe", "Un- can mean not."],
  [
    "fearless",
    "without fear",
    "full of fear",
    "afraid again",
    "-less means without.",
  ],
  ["joyful", "full of joy", "without joy", "make joy", "-ful means full of."],
  ["preview", "see in advance", "see again", "look away", "Pre- means before."],
  [
    "misread",
    "read incorrectly",
    "read again",
    "read quietly",
    "Mis- means wrongly.",
  ],
  [
    "disagree",
    "not agree",
    "agree again",
    "agree at once",
    "Dis- can mean not.",
  ],
  [
    "reread",
    "read again",
    "read slowly",
    "read in advance",
    "Re- means again.",
  ],
];
function language(stage) {
  if (stage === 1)
    return words.map(([a, b, c, why]) =>
      card("Which word is spelled correctly?", a, why, [b, c]),
    );
  if (stage === 2)
    return plurals.map(([w, a, b, c]) =>
      card(
        "One " + w + ", two ___.",
        a,
        "The plural of " + w + " is " + a + ".",
        [b, c],
      ),
    );
  if (stage === 3)
    return verbs.map(([w, a, b, c]) =>
      card(
        "Which verb finishes the sentence? Today I " + w + ". Yesterday I ___.",
        a,
        "Use " + a + " for an action that happened in the past.",
        [b, c],
      ),
    );
  return roots.map(([w, a, b, c, why]) =>
    card("What does “" + w + "” mean?", a, why, [b, c]),
  );
}
// Each passage has one prompt per reading skill. The first choice is the key.
export const passages = [
  ...newTexts,
  [
    "A gust scattered the seed packets. Nia put a stone on each one before she ran for the last packet. This time the others stayed put.",
    [
      "What held the packets down?",
      "Stones",
      "Sticks",
      "Seeds",
      "Nia put a stone on each packet.",
    ],
    [
      "What did Nia do just before chasing the last packet?",
      "Weighed down the others",
      "Planted the seeds",
      "Opened each packet",
      "Look at what Nia did before she ran.",
    ],
    [
      "What is a gust?",
      "A burst of wind",
      "A large seed",
      "A heavy stone",
      "It blew the packets apart.",
    ],
    [
      "What did Nia learn?",
      "Prevent a problem from happening again",
      "Always work alone",
      "Seeds need lots of sun",
      "The stones kept the wind from scattering the packets again.",
    ],
  ],
  [
    "Finn wanted to cross a stream. He tried to leap over it but landed in the water. His friend pointed to a row of flat stones. Finn stepped carefully from stone to stone and made it across.",
    [
      "Where did Finn land on his first try?",
      "In the water",
      "On a stone",
      "Across the stream",
      "His first leap landed in water.",
    ],
    [
      "What helped Finn cross after his leap failed?",
      "A friend showed him a route",
      "The water dried up",
      "He jumped farther",
      "The friend pointed out stepping stones.",
    ],
    [
      "Which word means leap?",
      "Jump",
      "Swim",
      "Tiptoe",
      "Finn tried to get over the stream in one move.",
    ],
    [
      "What lesson fits the story?",
      "A new approach can help",
      "Jumping always works",
      "Avoid asking for help",
      "Finn changed his plan and succeeded.",
    ],
  ],
  [
    "Many seeds travel far from their parent plants. Some have hooks that cling to fur. An animal carries the seeds until they fall off. Others have thin wings that let the wind carry them.",
    [
      "What catches on fur?",
      "Hooks",
      "Wings",
      "Roots",
      "The seeds have tiny hooks.",
    ],
    [
      "What happens after a seed sticks to fur?",
      "An animal carries it",
      "It grows wings",
      "It becomes a hook",
      "The animal moves with the seed attached.",
    ],
    [
      "What does cling mean?",
      "Stick tightly",
      "Drop quickly",
      "Grow taller",
      "The seeds stay on the fur during travel.",
    ],
    [
      "What is the main idea?",
      "Seeds travel in different ways",
      "Every seed needs fur",
      "Wings keep seeds still",
      "Both animals and wind move seeds.",
    ],
  ],
  [
    "Mara spent all morning painting a sign. When the rain began, the paint ran. She felt discouraged. Her brother held an umbrella while she painted it again. Together they hung the new sign.",
    [
      "Who held the umbrella?",
      "Her brother",
      "Mara",
      "A neighbor",
      "Her brother sheltered the sign.",
    ],
    [
      "What happened right after the rain began?",
      "The paint ran",
      "They hung the sign",
      "The sun came out",
      "Rain spoiled the first painting.",
    ],
    [
      "How did Mara feel when she was discouraged?",
      "Ready to give up",
      "Proud of her success",
      "Eager to dance",
      "Her hard work had been spoiled.",
    ],
    [
      "Which lesson fits best?",
      "Help can make it easier to try again",
      "Painting is always easy",
      "Rain makes signs better",
      "Mara finished with help from her brother.",
    ],
  ],
  [
    "Water in a shallow pond warms in the sun. Some of it evaporates and rises as water vapor. High above the pond, the vapor cools into tiny drops. Many drops together make a cloud.",
    [
      "What warms the water?",
      "The sun",
      "Tiny drops",
      "The cloud",
      "Sunlight heats the pond.",
    ],
    [
      "What happens as the vapor cools?",
      "Tiny drops form",
      "The sun rises",
      "The pond disappears",
      "Cooling changes vapor into drops.",
    ],
    [
      "What does evaporates mean here?",
      "Turns into vapor",
      "Turns into ice",
      "Falls as rain",
      "The water rises as vapor.",
    ],
    [
      "What does the passage explain?",
      "How a cloud can form",
      "Why fish need water",
      "How to build a pond",
      "Water changes into vapor and then drops.",
    ],
  ],
  [
    "Owen rushed to finish a wooden cart. He skipped the last step and one wheel fell off. He checked the directions, fastened the wheel with a pin and tested it. The cart rolled smoothly.",
    [
      "What secured the wheel?",
      "A pin",
      "Glue",
      "A string",
      "Owen used a pin.",
    ],
    [
      "Why did the wheel fall off?",
      "Owen skipped a step",
      "The cart hit a rock",
      "The wheel was too big",
      "He rushed through the directions.",
    ],
    [
      "What does fastened mean?",
      "Attached firmly",
      "Threw away",
      "Painted brightly",
      "The pin kept the wheel on.",
    ],
    [
      "What could Owen teach a friend?",
      "Follow each step and check your work",
      "Finish as fast as possible",
      "Carts need no wheels",
      "Checking the directions fixed the problem.",
    ],
  ],
  [
    "Beavers cut branches with strong teeth. They pack branches and mud across a stream to build a dam. The dam slows the current. A pond forms behind it and gives many animals a home.",
    [
      "What do beavers mix with branches?",
      "Mud",
      "Leaves only",
      "Sand only",
      "They pack branches and mud together.",
    ],
    [
      "What happens when the dam slows the water?",
      "A pond forms",
      "The dam vanishes",
      "The stream speeds up",
      "Water collects behind the dam.",
    ],
    [
      "What does current mean here?",
      "Flow of water",
      "A kind of tree",
      "A sharp tooth",
      "A dam slows moving water.",
    ],
    [
      "What is the passage mostly about?",
      "How beavers change a stream",
      "Why teeth fall out",
      "Why mud dries quickly",
      "A dam can create a new pond habitat.",
    ],
  ],
];
function reading(stage) {
  return passages.map((row) => {
    const [q, a, b, c, why] = row[stage];
    return card(row[0] + "\n\n" + q, a, why, [b, c]);
  });
}
function basics(kind, stage, tier) {
  if (kind === 3) return shuffle(language(stage));
  if (kind === 5) return shuffle(reading(stage));
  const cards = [];
  const add = (...args) => cards.push(card(...args));
  if (kind === 1) {
    for (const x of [
      [2, 5, 10],
      [3, 4],
      [6, 7],
      [8, 9],
    ][stage - 1])
      for (const y of [0, ...range(10)]) {
        add(
          x + " × " + y,
          x * y,
          y + " groups of " + x + " make " + x * y + ".",
        );
        if (stage === 1 && x === 2 && y > 1)
          add(
            "There are " + y + " bikes with 2 wheels each. How many wheels?",
            2 * y,
            "Count by twos " + y + " times.",
          );
      }
  } else if (kind === 2) {
    for (const x of range(9).slice(1))
      for (const y of range(10)) {
        const n = x * y;
        const q = [
          "Share " +
            n +
            " gems equally among " +
            x +
            " heroes. How many gems per hero?",
          "Pack " + n + " apples into bags of " + x + ". How many full bags?",
          x + " × ? = " + n,
          n + " ÷ " + x,
        ][stage - 1];
        add(
          q,
          y,
          x + " × " + y + " = " + n + ", so " + n + " ÷ " + x + " = " + y + ".",
        );
      }
  } else if (kind === 4) {
    for (const d of [2, 3, 4, 6, 8])
      for (const n of range(d)) {
        if (stage === 1)
          add(
            "A strip has " +
              d +
              " equal parts. You color " +
              n +
              ". What fraction is colored?",
            n + "/" + d,
            "Count " + n + " colored parts out of " + d + " equal parts.",
            fractionSlips(n, d, [n + "/" + (d + 1), d - n + "/" + d]),
          );
        if (stage === 2)
          add(
            "From 0 to 1 there are " +
              d +
              " equal jumps. Where do you land after " +
              n +
              " jumps from 0?",
            n + "/" + d,
            "Each jump is 1/" + d + ". Count " + n + " jumps.",
            fractionSlips(n, d),
          );
        if (stage === 3 && d <= 4)
          add(
            n + "/" + d + " = ?/" + 2 * d + ". Find the missing number.",
            2 * n,
            "Split each part in two. Both numbers double.",
          );
        if (stage === 3 && n === d)
          add(
            "How many whole pies do " + d + " slices of 1/" + d + " pie make?",
            1,
            "All " + d + " equal parts make one whole.",
          );
        if (stage === 4) {
          const other = { 2: 4, 3: 6, 4: 8, 6: 8, 8: 6 }[d];
          const compare = (a, b, sign, why) =>
            add(
              "Choose the sign for " + a + " ___ " + b + " (same whole).",
              sign,
              why,
              ["<", "=", ">"].filter((v) => v !== sign),
            );
          if (n <= other)
            compare(
              n + "/" + d,
              n + "/" + other,
              d < other ? ">" : "<",
              "With the same top number, fewer equal parts in the whole mean bigger pieces.",
            );
          compare(
            n + "/" + d,
            d - n + "/" + d,
            2 * n === d ? "=" : 2 * n > d ? ">" : "<",
            "The parts are the same size. Compare " +
              n +
              " and " +
              (d - n) +
              ".",
          );
        }
      }
  } else
    for (let i = 1; i <= 48; i++) {
      const rand = (n) => 1 + Math.floor(Math.random() * n);
      if (kind === 0) {
        const limit = [300, 700, 1000][tier];
        const x = rand(Math.floor(limit / 2)),
          y = rand(Math.floor(limit / 2)),
          z = rand(x);
        if (stage === 1) {
          const place = i % 2 ? 10 : 100,
            n = rand(999),
            result = Math.round(n / place) * place;
          add(
            "Round " + n + " to the nearest " + place + ".",
            result,
            "The last " +
              (place === 10 ? "digit" : "two digits") +
              " give " +
              (n % place) +
              ". Round " +
              (n % place >= place / 2 ? "up" : "down") +
              " to " +
              result +
              ".",
          );
        }
        if (stage === 2)
          add(
            x + " + " + y,
            x + y,
            "Add " +
              (y - (y % 10)) +
              " to get " +
              (x + y - (y % 10)) +
              ", then add " +
              (y % 10) +
              ".",
          );
        if (stage === 3)
          add(
            x + y + " − " + y,
            x,
            "Check by adding. " + x + " + " + y + " = " + (x + y) + ".",
          );
        if (stage === 4)
          add(
            "There were " +
              x +
              " acorns. A squirrel found " +
              y +
              " more, then buried " +
              z +
              ". How many are still above ground?",
            x + y - z,
            "First add to get " + (x + y) + ". Then subtract " + z + ".",
          );
      } else {
        const x = rand(9),
          y = rand(9);
        if (stage === 1) {
          const cost = rand(49);
          add(
            "You pay $1 for a " +
              cost +
              "¢ apple and a " +
              i +
              "¢ pear. How many cents come back?",
            100 - cost - i,
            "The fruit costs " + (cost + i) + "¢. Subtract that from 100¢.",
          );
        }
        if (stage === 2) {
          const start = rand(45),
            elapsed = rand(55);
          const fmt = (m) =>
            9 + Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
          add(
            "Your shift at the stall starts at " +
              fmt(start) +
              " a.m. and ends at " +
              fmt(start + elapsed) +
              " a.m. How many minutes pass?",
            elapsed,
            "Count from minute " +
              start +
              " to minute " +
              (start + elapsed) +
              " after 9 a.m.",
          );
        }
        if (stage === 3)
          add(
            "A market stall covers a rectangle " +
              x +
              " feet long and " +
              y +
              " feet wide. How many square feet does it cover?",
            x * y,
            "Multiply length by width. " + x + " × " + y + " = " + x * y + ".",
          );
        if (stage === 4)
          add(
            "A garden is a rectangle " +
              x +
              " meters long and " +
              y +
              " meters wide. How many meters of fence go all the way around?",
            2 * (x + y),
            "Add all four sides. " +
              x +
              " + " +
              y +
              " + " +
              x +
              " + " +
              y +
              " = " +
              2 * (x + y) +
              ".",
          );
      }
    }
  return shuffle([...new Map(cards.map((c) => [c.q, c])).values()]);
}
// Interleave two application problems per stop with three core skill checks.
function pool(kind, stage, tier) {
  let base = basics(kind, stage, tier),
    extra;
  if (kind === 5) {
    const recent = new Set(newTexts.map((row) => row[0]));
    const isNew = (c) => recent.has(c.q.split("\n\n")[0]);
    extra = base.filter(isNew);
    base = base.filter((c) => !isNew(c));
  } else if (kind === 3) {
    extra = editing[stage - 1].map(([q, a, b, c, why]) =>
      card(q, a, why, [b, c]),
    );
  } else extra = applied(kind, stage, tier, card, fractionSlips);
  const [one, two] = shuffle(extra);
  return [...shuffle([base[0], one, base[1]]), ...shuffle([base[2], two])];
}
export function gradeDeck(kind, tier, table, count, stage = 0) {
  if (table)
    return shuffle(
      range(12).map((n) =>
        card(
          table + " × " + n,
          table * n,
          n + " groups of " + table + " make " + n * table + ".",
        ),
      ),
    ).slice(0, count);
  if (kind === 7)
    return shuffle(range(7).flatMap((i) => gradeDeck(i - 1, tier, 0, 3))).slice(
      0,
      count,
    );
  if (stage) return pool(kind, stage, tier).slice(0, count);
  const sections = shuffle(range(4).map((n) => pool(kind, n, tier)));
  return shuffle(
    range(count).map((i) => sections[(i - 1) % 4][Math.floor((i - 1) / 4)]),
  );
}
