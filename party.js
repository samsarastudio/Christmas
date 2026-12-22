const { randomInt, randomBytes } = require("node:crypto");
const QR = require("qrcode");
const bots = require("./bots");
const games = require("./public/catalog");
const rooms = new Map();
const token = () => randomBytes(18).toString("hex");
const range = (n) => Array.from({ length: n }, (_, i) => i);
function mix(values) {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function check(ok, msg = "That move isn't available.") {
  if (!ok) throw Error(msg);
}
const decks = {
  1: "Manichitrathazhu|Kilukkam|Premam|Minnal Murali|Bangalore Days|Drishyam|Ustad Hotel|Kumbalangi Nights|Meesa Madhavan|Godfather|Pulimurugan|Nadodikkattu|Aavesham|Manjummel Boys|Home|Charlie|Vettam|Punjabi House|Kalyanaraman|Classmates".split(
    "|",
  ),
  2: "Ma|Pa|Ka|Nee|Va|Sa|Tha|Mu|Ra|Na|Po|Aa|Ee|O|La|Che|En|Ve|Ku|Me".split("|"),
  3: [
    "Appam|Idiyappam",
    "Chaya|Kaapi",
    "Kochi|Kozhikode",
    "Vallam|Houseboat",
    "Onam|Vishu",
    "Banana chips|Sharkara varatti",
    "Kappa|Chena",
    "Mammootty|Mohanlal",
    "Puttu|Upma",
    "Payasam|Falooda",
    "Auto|Taxi",
    "Plum cake|Fruit bread",
  ],
  4: [
    [
      "Which town is famous for the Nehru Trophy boat race?",
      "Alappuzha",
      "Kollam",
      "Thrissur",
      "Kannur",
    ],
    [
      "What gives a pink colour to traditional Kerala drinking water?",
      "Pathimugam",
      "Elakka",
      "Inji",
      "Jeerakam",
    ],
    [
      "Which film features the character George David?",
      "Premam",
      "Ustad Hotel",
      "Charlie",
      "Bangalore Days",
    ],
    [
      "Which Kerala district is Munnar in?",
      "Idukki",
      "Palakkad",
      "Kottayam",
      "Wayanad",
    ],
    [
      "Which is the first month of the Malayalam calendar?",
      "Chingam",
      "Medam",
      "Kanni",
      "Karkidakam",
    ],
    [
      "What is the main ingredient of pazham pori?",
      "Plantain",
      "Jackfruit",
      "Tapioca",
      "Yam",
    ],
    [
      "Who directed Drishyam in Malayalam?",
      "Jeethu Joseph",
      "Priyadarshan",
      "Lal Jose",
      "Sathyan Anthikad",
    ],
    [
      "What is Kerala’s state bird?",
      "Great hornbill",
      "Peacock",
      "Kingfisher",
      "House sparrow",
    ],
    [
      "How many players are on the field for one football team at kickoff with a full squad?",
      "11",
      "9",
      "10",
      "12",
    ],
    [
      "Which river flows past Aluva?",
      "Periyar",
      "Pamba",
      "Chaliyar",
      "Kallada",
    ],
    [
      "Which instrument is played with sticks?",
      "Chenda",
      "Veena",
      "Flute",
      "Violin",
    ],
    [
      "Which city hosts the famous Pooram at Thekkinkadu Maidan?",
      "Thrissur",
      "Kochi",
      "Kozhikode",
      "Kottayam",
    ],
  ],
  5: [
    "Aara first dance flooril ethuka?",
    "Who would eat the plum cake before dinner?",
    "Aara group chatil eppozhum silent?",
    "Who would sing all night at karaoke?",
    "Aara selfie edukkaan marakkaathathu?",
    "Who could talk their way out of a speeding ticket?",
    "Who would start a chaya kada abroad?",
    "Aara cinema dialogue paranju chirippikkuka?",
    "Who would forget their Secret Santa gift?",
    "Who would fall asleep during the interval?",
    "Aara last minute plan cancel cheyyuka?",
    "Who would make the best Santa?",
  ],
  6: [
    "Santa in an auto",
    "An elephant drinking chaya",
    "A dancing coconut",
    "A boat full of gifts",
    "A cat making appam",
    "A snowman in a mundu",
    "A flying KSRTC bus",
    "A tiger on a bicycle",
    "A fish under an umbrella",
    "A tree wearing sunglasses",
    "A monkey playing chenda",
    "A cake on a scooter",
    "A rooster singing carols",
    "A houseboat on the moon",
    "A penguin playing cricket",
    "A dog driving a jeep",
    "A banana taking a selfie",
    "A cow at the cinema",
    "A reindeer eating puttu",
    "A mermaid in a sari",
  ],
  8: [..."ABCDGHJKLMNPRSTV"],
  11: [
    "Doorbell",
    "Busy phone",
    "Birdsong",
    "Police siren",
    "Clock ticking",
    "Steam train",
    "Drum roll",
    "Camera shutter",
    "Car horn",
    "Heart beating",
    "Whistle",
    "Rain",
  ],
};
function take(r) {
  if (!r.bag.length) r.bag = mix(decks[r.u.game]);
  return r.bag.pop();
}
function phase(r, name, seconds = 0) {
  r.u.phase = name;
  r.u.stage++;
  r.u.end = seconds ? Date.now() + seconds * 1000 : 0;
  r.answers = {};
  r.u.done = [];
}
function finish(r, message, winners = [], points = 1, details = []) {
  for (const id of winners) r.u.players[id].score += points;
  phase(r, "result");
  Object.assign(r.u, { message, winners, details });
  r.u.players.forEach((p, i) => (p.gain = p.score - r.before[i]));
}
const colors = ["Red", "Gold", "Blue", "Green"];
const deck = () =>
  mix(colors.flatMap((c) => range(10).map((n) => c + " " + n)));
const lines = [
  ...range(5).flatMap((i) => [
    range(5).map((j) => 5 * i + j),
    range(5).map((j) => 5 * j + i),
  ]),
  range(5).map((i) => 6 * i),
  range(5).map((i) => 4 * i + 4),
];
function reset(r, game = r.u.game) {
  check(
    games[game] &&
      Number.isInteger(game) &&
      r.u.players.length <= games[game][4],
  );
  const { players, stage } = r.u;
  if (game !== r.u.game) {
    r.bag = [];
    r.round = 0;
    players.forEach((p) => (p.score = 0));
  }
  players.forEach((p) => {
    delete p.gain;
    delete p.out;
  });
  r.u = { game, players, stage, round: r.round };
  r.private = players.map(() => ({}));
  phase(r, "lobby");
}
function start(r) {
  const { game: g, players } = r.u,
    n = players.length;
  check(n >= games[g][1], "Wait for more players.");
  reset(r);
  const u = r.u,
    ids = mix(range(n)),
    priv = r.private;
  u.round = ++r.round;
  r.before = players.map((p) => p.score);
  phase(r, "play");
  switch (g) {
    case 0:
      u.police = ids[0];
      r.thief = ids[1];
      ids.forEach(
        (id, i) =>
          (priv[id].secret = ["Police", "Kallan"][i] || "Naattukaaran"),
      );
      break;
    case 1:
      u.actor = (u.round - 1) % n;
      priv[u.actor].secret = take(r);
      phase(r, "act", 90);
      break;
    case 2:
      u.prompt = take(r);
      u.singer = null;
      u.missed = [];
      break;
    case 3: {
      const words = mix(take(r).split("|"));
      r.thief = ids[0];
      priv.forEach((p, i) => (p.secret = words[+(i === r.thief)]));
      u.pass = 1;
      phase(r, "clue");
      break;
    }
    case 4:
    case 11: {
      const question = take(r);
      r.answer = g === 4 ? question[1] : question;
      u.prompt = g === 4 ? question[0] : "What’s that sound?";
      u.options =
        g === 4
          ? mix(question.slice(1))
          : mix([
              question,
              ...mix(decks[11].filter((x) => x !== question)).slice(0, 3),
            ]);
      if (g === 11) {
        u.sound = r.answer;
        phase(r, "listen");
      } else phase(r, "quiz", 25);
      break;
    }
    case 5:
      u.prompt = take(r);
      phase(r, "vote", 20);
      break;
    case 6:
      r.chains = mix(decks[6])
        .slice(0, n)
        .map((x) => [x]);
      priv.forEach((p, i) => (p.task = r.chains[i][0]));
      u.step = 1;
      u.steps = n >= 5 ? 4 : 2;
      phase(r, "draw");
      break;
    case 7:
      r.pile = deck();
      u.top = r.pile.pop();
      u.turn = (u.round - 1) % n;
      priv.forEach((p) => {
        if (r.pile.length < 5) r.pile.push(...deck());
        p.hand = r.pile.splice(-5);
      });
      u.counts = priv.map((p) => p.hand.length);
      break;
    case 8:
      u.prompt = take(r);
      phase(r, "words", 60);
      break;
    case 9:
      u.called = [];
      r.pile = mix(range(25).map((i) => i + 1));
      priv.forEach((p) => {
        p.board = mix(r.pile);
        p.lines = 0;
      });
      break;
    case 10:
      ids.forEach(
        (id, i) =>
          (priv[id].secret =
            ["Mafia", "Healer", ...(n >= 7 ? ["Detective"] : [])][i] ||
            "Villager"),
      );
      u.night = 1;
      phase(r, "night");
      break;
  }
}
function tally(a) {
  const counts = new Map();
  for (const id of Object.values(a)) counts.set(id, (counts.get(id) || 0) + 1);
  return [...counts.keys()].filter(
    (id) => counts.get(id) === Math.max(...counts.values()),
  );
}
function mafia(r) {
  const u = r.u,
    ps = u.players,
    priv = r.private;
  const role = (name) =>
    priv.findIndex((p, i) => !ps[i].out && p.secret === name);
  let victim;
  if (u.phase === "night") {
    victim = r.answers[role("Mafia")];
    if (victim === r.answers[role("Healer")]) victim = undefined;
    const detective = role("Detective"),
      suspect = r.answers[detective];
    if (suspect != null)
      priv[detective].intel =
        ps[suspect].name +
        " is " +
        (suspect === role("Mafia") ? "Mafia" : "innocent");
    u.event =
      victim == null
        ? "Everyone survived the night."
        : ps[victim].name + " was taken out overnight.";
    phase(r, "day");
  } else {
    const top = tally(r.answers);
    if (top.length === 1) victim = top[0];
    u.event =
      victim == null
        ? "No majority. Nobody leaves."
        : ps[victim].name + " was voted out.";
    u.night++;
    phase(r, "night");
  }
  if (victim != null) ps[victim].out = true;
  const bad = role("Mafia");
  if (bad < 0 || ps.filter((p) => !p.out).length <= 2)
    finish(
      r,
      u.event + (bad < 0 ? " Village wins!" : " Mafia wins!"),
      bad < 0
        ? range(ps.length).filter((i) => priv[i].secret !== "Mafia")
        : [bad],
      2,
      ps.map((p, i) => p.name + " · " + priv[i].secret),
    );
}
function resolve(r) {
  const u = r.u,
    ps = u.players,
    n = ps.length,
    a = r.answers,
    ids = u.done,
    g = u.game;
  switch (g) {
    case 1:
      return finish(r, "The film was " + r.private[u.actor].secret + ".");
    case 3:
    case 5: {
      const top = tally(a),
        names = top.map((i) => ps[i].name).join(", ");
      const summary = ps.map(
        (p, i) =>
          p.name +
          " · " +
          Object.values(a).filter((v) => v === i).length +
          " votes",
      );
      if (g === 3) {
        const caught = top.length === 1 && top[0] === r.thief;
        return finish(
          r,
          ps[r.thief].name +
            (caught ? " was caught!" : " got away!") +
            " Words: " +
            [...new Set(r.private.map((p) => p.secret))].join(" / "),
          caught ? ids.filter((i) => a[i] === r.thief) : [r.thief],
          2,
          summary,
        );
      }
      if (top.length !== 1)
        return finish(
          r,
          top.length ? "Tie: " + names : "No votes.",
          [],
          0,
          summary,
        );
      u.message = names + " gets 15 seconds to explain!";
      u.pick = top[0];
      r.votes = summary;
      phase(r, "defend", 15);
      return;
    }
    case 4:
    case 11: {
      const right = ids.filter((i) => u.options[a[i]] === r.answer);
      right.forEach((i, j) => (ps[i].score += j ? 1 : 2));
      return finish(
        r,
        "Answer: " +
          r.answer +
          (right.length ? " · Fastest: " + ps[right[0]].name : ""),
        right,
        0,
      );
    }
    case 6:
      for (let i = 0; i < n; i++)
        r.chains[(i - u.step + 1 + n) % n].push(
          a[i] ?? (u.step % 2 ? [] : "Pass"),
        );
      if (u.step === u.steps) {
        finish(r, "The big reveal");
        u.chains = r.chains;
        return;
      }
      u.step++;
      r.private.forEach(
        (p, i) => (p.task = r.chains[(i - u.step + 1 + n) % n].at(-1)),
      );
      phase(r, u.step % 2 ? "draw" : "guess");
      return;
    case 8:
      u.sheet = ps.map((p, i) => a[i] || ["", "", "", ""]);
      u.valid = u.sheet.map((row) => row.map(Boolean));
      phase(r, "review");
      return;
    case 10:
      return mafia(r);
  }
}
function act(r, id, op, v) {
  const u = r.u,
    ps = u.players,
    g = u.game,
    n = ps.length,
    host = id === -1,
    p = r.private[id],
    s = u.phase;
  const target = Number.isInteger(v) && !!ps[v] && !ps[v].out;
  if (host) {
    if (
      s === "lobby" &&
      ["addBot", "fillBots", "clearBots", "logout"].includes(op)
    ) {
      check(r.admin, "Sign in as admin first.");
      if (op === "logout" || op === "clearBots") {
        for (let i = ps.length - 1; i >= 0; i--) {
          if (!ps[i].bot) continue;
          ps.splice(i, 1);
          r.tokens.splice(i, 1);
        }
        if (op === "logout") r.admin = false;
      } else {
        const count = op === "addBot" ? 1 : games[g][1] - n;
        check(count > 0 && n + count <= games[g][4], "Check the room size.");
        for (let i = 0; i < count; i++) {
          ps.push({ name: bots.nextName(ps), bot: true, score: 0 });
          r.tokens.push(token());
        }
      }
      return reset(r);
    }
    if (op === "lobby") return reset(r);
    if (op === "game" && s === "lobby") return reset(r, v);
    if (op === "remove" && s === "lobby" && target) {
      check(!ps[v].bot || r.admin);
      ps.splice(v, 1);
      r.tokens.splice(v, 1);
      return reset(r);
    }
    if (op === "start" && ["lobby", "result"].includes(s)) return start(r);
    if (op === "reset" && s === "lobby") {
      ps.forEach((p) => (p.score = 0));
      r.round = u.round = 0;
      return;
    }
    if (op === "close") {
      rooms.delete(r.code);
      return;
    }
    if (op === "listen" && s === "listen") {
      phase(r, "quiz", 25);
      return;
    }
    if (op === "next" && s === "clue") {
      if (++u.pass > 3) phase(r, "vote");
      else u.stage++;
      return;
    }
    if (op === "next" && s === "defend")
      return finish(r, u.message, [u.pick], 1, r.votes);
    if (
      op === "next" &&
      [
        "vote",
        "draw",
        "guess",
        "words",
        "quiz",
        "night",
        "day",
        "act",
      ].includes(s)
    )
      return resolve(r);
    if (s === "review") {
      if (op === "toggle" && Number.isInteger(v) && v >= 0 && v < n * 4) {
        const i = Math.floor(v / 4),
          j = v % 4;
        if (u.sheet[i][j]) u.valid[i][j] = !u.valid[i][j];
        return;
      }
      if (op === "score") {
        const norm = (x) => x.toLowerCase().replace(/\s/g, "");
        u.sheet.forEach((row, i) =>
          row.forEach((word, j) => {
            if (u.valid[i][j])
              ps[i].score += u.sheet.some(
                (other, k) =>
                  k !== i && u.valid[k][j] && norm(other[j]) === norm(word),
              )
                ? 1
                : 2;
          }),
        );
        return finish(r, "Two points for unique answers, one for repeats.");
      }
    }
    if (g === 2 && s === "play" && u.singer != null) {
      if (op === "yes")
        return finish(
          r,
          ps[u.singer].name + " hit the right note!",
          [u.singer],
          2,
        );
      if (op === "no") {
        u.missed.push(u.singer);
        u.singer = null;
        u.stage++;
        if (u.missed.length === n) finish(r, "No songs left.");
        return;
      }
    }
    if (g === 9 && s === "play" && op === "call") {
      u.called.push(r.pile.pop());
      u.stage++;
      const winners = [];
      r.private.forEach((p, i) => {
        p.lines = lines.filter((line) =>
          line.every((k) => u.called.includes(p.board[k])),
        ).length;
        if (p.lines >= 5) winners.push(i);
      });
      if (winners.length) finish(r, "BINGO! Five lines complete.", winners, 5);
      return;
    }
    throw Error("That control is unavailable.");
  }
  check(p && s !== "result" && s !== "lobby" && !ps[id].out);
  if (g === 0 && op === "pick" && id === u.police && target && v !== id) {
    const caught = v === r.thief;
    return finish(
      r,
      ps[r.thief].name +
        " was the Kallan. " +
        (caught ? "Caught!" : "Escaped!"),
      [caught ? id : r.thief],
      2,
    );
  }
  if (g === 1 && id === u.actor && op === "pick" && target && v !== id)
    return finish(r, "Correct! " + p.secret, [id, v]);
  if (g === 2 && op === "buzz" && u.singer === null && !u.missed.includes(id)) {
    u.singer = id;
    u.stage++;
    return;
  }
  if (g === 7 && id === u.turn) {
    const hand = p.hand;
    if (op === "draw") {
      if (!r.pile.length) r.pile = deck();
      hand.push(r.pile.pop());
    } else {
      check(["play", "onnu"].includes(op) && Number.isInteger(v) && hand[v]);
      const [color, number] = hand[v].split(" ");
      check(u.top.startsWith(color) || u.top.endsWith(number));
      u.top = hand.splice(v, 1)[0];
      if (hand.length === 1 && op !== "onnu") {
        if (!r.pile.length) r.pile = deck();
        hand.push(r.pile.pop());
        u.event = ps[id].name + " forgot ONNU! One extra card.";
      } else u.event = "";
    }
    u.counts[id] = hand.length;
    u.turn = (id + 1) % n;
    u.stage++;
    if (!hand.length) finish(r, ps[id].name + " cleared their hand!", [id], 5);
    return;
  }
  check(op === "answer" && !u.done.includes(id));
  if (s === "quiz") check(Number.isInteger(v) && u.options[v] != null);
  else if (s === "vote" || s === "day") check(target && v !== id);
  else if (s === "night")
    check(
      target && p.secret !== "Villager" && (v !== id || p.secret === "Healer"),
    );
  else if (s === "words") {
    check(
      Array.isArray(v) &&
        v.length === 4 &&
        v.every((x) => typeof x === "string" && x.length <= 40),
    );
    v = v.map((x) => x.trim());
    check(
      v.every((x) => !x || x.toUpperCase().startsWith(u.prompt)),
      "Use words starting with " + u.prompt,
    );
  } else if (s === "draw") {
    check(
      Array.isArray(v) &&
        v.length <= 150 &&
        v.every(
          (line) =>
            Array.isArray(line) &&
            line.length <= 4000 &&
            line.length % 2 === 0 &&
            line.every((x) => Number.isInteger(x) && x >= 0 && x <= 600),
        ),
    );
  } else if (s === "guess")
    check(typeof v === "string" && v.trim() && v.length <= 70);
  else throw Error("Wait for the next turn.");
  r.answers[id] = v;
  u.done.push(id);
  const needed = ps.filter(
    (x, i) => !x.out && (s !== "night" || r.private[i].secret !== "Villager"),
  ).length;
  if (u.done.length === needed) resolve(r);
}
function origin(req) {
  if (process.env.SHARE_ORIGIN) return new URL(process.env.SHARE_ORIGIN).origin;
  const url = new URL("http://" + req.headers.host);
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    const nets = Object.entries(require("node:os").networkInterfaces()).sort(
      ([a], [b]) =>
        Number(/wi-fi|wlan/i.test(b)) - Number(/wi-fi|wlan/i.test(a)),
    );
    const ip = nets
      .flatMap(([, rows]) => rows)
      .find((x) => x.family === "IPv4" && !x.internal);
    if (ip) url.hostname = ip.address;
  } else if (
    req.headers["x-forwarded-proto"] === "https" ||
    req.socket.encrypted
  )
    url.protocol = "https:";
  return url.origin;
}
async function party(req, b, authorizeHost) {
  const { op, code, key, value, stage, version } = b;
  if (op === "create") {
    authorizeHost?.();
    check(
      Number.isInteger(value) && games[value] && rooms.size < 250,
      "Cannot open room.",
    );
    let code;
    do code = String(randomInt(100000, 1000000));
    while (rooms.has(code));
    const r = {
      code,
      host: token(),
      tokens: [],
      version: 1,
      round: 0,
      bag: [],
      u: { game: value, players: [], stage: 0 },
      last: Date.now(),
    };
    reset(r);
    rooms.set(code, r);
    return { code, key: r.host };
  }
  const r = rooms.get(code);
  check(r, "Room not found or closed.");
  if (op === "join") {
    const u = r.u;
    check(u.phase === "lobby", "Wait for the host to return to the lobby.");
    check(u.players.length < games[u.game][4], "Room is full.");
    check(
      typeof value === "string" && value.trim() && value.length <= 22,
      "Enter a name.",
    );
    check(
      !u.players.some(
        (x) => x.name.toLowerCase() === value.trim().toLowerCase(),
      ),
      "Name taken. Try another.",
    );
    const key = token();
    r.tokens.push(key);
    u.players.push({ name: value.trim(), score: 0 });
    r.private.push({});
    r.version++;
    return { code, key };
  }
  const host = r.host === key,
    id = host ? -1 : r.tokens.indexOf(key);
  if(host) authorizeHost?.();
  check(host || id >= 0, "You have left this room.");
  r.last = Date.now();
  if (op === "qr") {
    check(host);
    const url = origin(req) + "/room.html?join=" + code;
    return { url, qr: await QR.toDataURL(url, { width: 400, margin: 4 }) };
  }
  if (r.u.end && Date.now() >= r.u.end) {
    if (r.u.phase === "defend") act(r, -1, "next");
    else resolve(r);
    r.version++;
  }
  if (op === "login") {
    check(host && r.u.phase === "lobby", "Only the TV host can sign in.");
    bots.login(req.socket?.remoteAddress, value);
    r.admin = true;
    r.version++;
  } else if (op !== "poll") {
    check(stage === r.u.stage, "Turn changed. Try again.");
    act(r, id, op, value);
    r.version++;
  }
  if (r.admin) bots.tick(r, act);
  if (op === "poll" && version === r.version) return { same: true };
  const { sound, done, ...u } = r.u;
  return {
    ...u,
    id,
    admin: host ? !!r.admin : undefined,
    version: r.version,
    now: Date.now(),
    count: u.phase === "night" ? undefined : done.length,
    sent: done.includes(id),
    me: r.private[id],
    sound: host ? sound : undefined,
  };
}
setInterval(() => {
  for (const [code, r] of rooms)
    if (Date.now() - r.last > 6 * 3600000) rooms.delete(code);
}, 60000).unref();
module.exports = party;
