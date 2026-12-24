const { randomInt } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const pinFile = path.join(process.env.DATA_DIR || "data", "admin-pin");
const pin =
  process.env.ADMIN_PIN ||
  (fs.existsSync(pinFile) ? fs.readFileSync(pinFile, "utf8").trim() : "");
const failures = new Map();
function login(address, value) {
  const now = Date.now();
  for (const [ip, entry] of failures)
    if (entry.until <= now) failures.delete(ip);
  const entry = failures.get(address) || { count: 0, until: now + 60000 };
  if (entry.count >= 5) throw Error("Too many attempts. Wait one minute.");
  if (!pin) throw Error("Admin PIN is not configured on this server.");
  if (value !== pin) {
    entry.count++;
    failures.set(address, entry);
    throw Error("Incorrect admin PIN.");
  }
  failures.delete(address);
}
const names =
  "Ammu Biju Chinnu Deepu Elsa Firoz Gopu Hema Isha Jo Kiran Laya Manu Neha Ovi Pavi Raju Sara Tinu Vinu".split(
    " ",
  );
function nextName(players) {
  let i = 0,
    name;
  do {
    name =
      "AI · " +
      names[i % names.length] +
      (i >= names.length ? " " + (1 + Math.floor(i / names.length)) : "");
    i++;
  } while (players.some((p) => p.name.toLowerCase() === name.toLowerCase()));
  return name;
}
const words = [
  "Anu Aluva Ant Apple",
  "Binu Bengaluru Bear Book",
  "Chitra Chennai Cat Cup",
  "Dev Delhi Dog Drum",
  "Gita Goa Goat Glass",
  "Hari Hyderabad Horse Hat",
  "John Jaipur Jaguar Jug",
  "Kavya Kochi Kangaroo Kite",
  "Linu London Lion Lamp",
  "Manju Munnar Monkey Mug",
  "Nikhil Nagpur Newt Notebook",
  "Priya Pune Panda Pen",
  "Riya Rome Rabbit Radio",
  "Sona Surat Snake Shoe",
  "Tom Thrissur Tiger Table",
  "Vijay Varkala Vulture Violin",
];
const examples = {
  Food: "Apple Banana Cake Dosa Grapes Honey Jam Kiwi Lemon Mango Noodles Puttu Rice Samosa Toast Vada".split(
    " ",
  ),
  Job: "Artist Baker Chef Driver Gardener Hairdresser Judge Keeper Lawyer Mechanic Nurse Pilot Reporter Singer Teacher Vet".split(
    " ",
  ),
  Action:
    "Ask Bake Clap Dance Grab Hop Jump Kick Laugh March Nod Paint Run Swim Talk Visit".split(
      " ",
    ),
};
function wordAnswers(prompt, fields) {
  const index = words.findIndex((x) => x.startsWith(prompt));
  const [Name, Place, Animal, Thing] = words[index].split(" ");
  const base = { Name, Place, Animal, Thing };
  return fields.map((field) => base[field] || examples[field][index]);
}
const choose = (arr) => arr[randomInt(arr.length)];
const sketches = {
  boat: [
    [80, 235, 520, 235, 450, 305, 145, 305, 80, 235],
    [300, 235, 300, 45, 465, 205, 300, 205],
    [55, 335, 150, 320, 240, 335, 330, 320, 435, 335, 530, 320],
  ],
  tree: [
    [
      300, 45, 185, 180, 235, 180, 135, 305, 465, 305, 365, 180, 415, 180, 300,
      45,
    ],
    [270, 305, 270, 360, 330, 360, 330, 305],
  ],
  gift: [
    [145, 145, 455, 145, 455, 345, 145, 345, 145, 145],
    [
      300, 345, 300, 145, 230, 65, 185, 100, 300, 145, 415, 100, 370, 65, 300,
      145,
    ],
    [145, 215, 455, 215],
  ],
  house: [
    [100, 200, 300, 45, 500, 200, 100, 200],
    [155, 200, 155, 345, 445, 345, 445, 200],
    [265, 345, 265, 255, 335, 255, 335, 345],
  ],
};
function sketch(task) {
  const item = Object.keys(sketches).find((k) =>
    task.toLowerCase().includes(k),
  );
  return sketches[item || choose(Object.keys(sketches))];
}
function guess(task) {
  return (
    Object.keys(sketches).find((k) => sketches[k] === task) ||
    choose(["Coconut tree", "Christmas star", "Auto", "Vallam"])
  );
}
function move(r, i) {
  const {
    game,
    phase,
    players,
    done,
    turn,
    top,
    singer,
    missed,
    actor,
    police,
    prompt,
    options,
  } = r.u;
  if (!players[i].bot || players[i].out || done.includes(i)) return;
  const p = r.private[i];
  const others = players
    .map((_, j) => j)
    .filter((j) => j !== i && !players[j].out);
  if (phase === "play") {
    if (game === 0 && police === i) return ["pick", choose(others)];
    if (game === 2 && singer === null && !missed.includes(i)) return ["buzz"];
    if (game === 7 && turn === i) {
      const matches = p.hand
        .map((_, j) => j)
        .filter((j) =>
          p.hand[j].split(" ").some((v, k) => v === top.split(" ")[k]),
        );
      return matches.length
        ? [p.hand.length === 2 ? "onnu" : "play", choose(matches)]
        : ["draw"];
    }
  }
  if (phase === "act" && actor === i) return ["pick", choose(others)];
  if (phase === "night" && p.secret !== "Villager")
    return ["answer", choose(others)];
  if (phase === "day" || phase === "vote") return ["answer", choose(others)];
  if (phase === "quiz")
    return [
      "answer",
      randomInt(3) ? options.indexOf(r.answer) : randomInt(options.length),
    ];
  if (phase === "draw") return ["answer", sketch(p.task)];
  if (phase === "guess") return ["answer", guess(p.task)];
  if (phase === "words") return ["answer", wordAnswers(prompt, r.u.fields)];
}
// One scheduler per room. Poll frequency and player count never accelerate turns.
function schedule(r) {
  const u = r.u;
  if (r.botStage === u.stage) return;
  r.botStage = u.stage;
  r.queue = [];
  if (
    [
      "lobby",
      "rules",
      "loading",
      "result",
      "review",
      "listen",
      "defend",
      "clue",
    ].includes(u.phase) ||
    u.game === 9
  )
    return;
  u.players.forEach((player, id) => {
    if (player.bot && !player.out)
      r.queue.push({
        id,
        at:
          Date.now() +
          (u.phase === "act" ? 4500 : u.game === 7 ? 700 : 1500) +
          randomInt(900),
      });
  });
  r.queue.sort((a, b) => a.at - b.at);
}
function tick(r, act) {
  schedule(r);
  while (r.queue.length && r.queue[0].at <= Date.now()) {
    const { id } = r.queue.shift(),
      action = move(r, id);
    if (!action) continue;
    act(r, id, ...action);
    r.version++;
    schedule(r);
  }
}
module.exports = { wordAnswers, login, nextName, schedule, tick };
