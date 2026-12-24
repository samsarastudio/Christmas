const { randomInt, randomBytes } = require("node:crypto");
const QR = require("qrcode");
const bots = require("./bots");
const games = require("./public/catalog");
const rooms = new Map();
const settings = require("./game-settings");
function checkVisible(id) {
  check(
    settings.visible.includes(id),
    "This game is hidden. Choose another game.",
  );
}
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
const decks = require("./scenarios");
const cloud = require("./songs.json");
const songs = [
  "Kilukil Pambaram",
  "Chandana Kaatte",
  "Sreeraagamo",
  "Malare",
  "Illuminati",
  "Darshana",
].map((name, tune) => ({ name, tune }));
const classics = songs.slice(0, 3),
  recent = songs.slice(3);
function songRound(r) {
  const u = r.u;
  if (!r.bag.length) {
    if (r.tracks) r.bag = mix(r.tracks);
    else if (!r.offline) {
      const hot = mix(cloud.slice(0, 40)),
        rest = mix(cloud.slice(40));
      r.bag = [];
      while (hot.length || rest.length)
        r.bag.push(...hot.splice(0, 2), ...rest.splice(0, 3));
      r.bag.reverse();
    } else {
      const a = mix(classics),
        b = mix(recent);
      r.bag = a.flatMap((track, i) => [track, b[i]]);
      if (randomInt(2)) r.bag.reverse();
    }
  }
  const song = r.bag.pop();
  const pool = r.tracks || (r.offline ? songs : cloud);
  r.answer = song.name;
  u.sound = song.id
    ? { id: song.id }
    : song.tune != null
      ? { tune: song.tune }
      : { local: song.name };
  r.choices = mix([
    r.answer,
    ...mix(pool.filter((x) => x.name !== r.answer))
      .slice(0, 3)
      .map((x) => x.name),
  ]);
  u.prompt = "Which Malayalam song is this?";
  delete u.options;
  u.replay = 0;
  phase(r, "listen");
}
function take(r, excluded = []) {
  const game = r.u.game;
  const recent = (r.recent[game] ??= []);
  let bag = r.decks[game];
  if (!bag?.length) bag = r.decks[game] = mix(decks[game]);
  // Vary the incident, category pair and letter within a short session.
  const fresh = (item) => {
    if (excluded.includes(item) || recent.includes(item)) return false;
    if (game === 0 || game === 10)
      return !recent.some(
        (x) => x.question === item.question || x.where === item.where,
      );
    if (game === 8)
      return !recent.some(
        (x) =>
          x.letter === item.letter || x.fields.join() === item.fields.join(),
      );
    return true;
  };
  let i = bag.findLastIndex(fresh);
  // Near the end of a deck retain the full cycle, even if a theme recurs.
  if (i < 0) i = bag.findLastIndex((item) => !excluded.includes(item));
  const [item] = bag.splice(i, 1);
  recent.push(item);
  if (recent.length > 4) recent.shift();
  return item;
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
  r.silentTurns = 0;
  r.silentPhases = 0;
  r.played++;
  const u = r.u,
    ids = mix(range(n)),
    priv = r.private;
  u.round = ++r.round;
  r.before = players.map((p) => p.score);
  phase(r, "play");
  switch (g) {
    case 0:
      u.story = take(r).text;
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
      u.situation = u.prompt.length > 3;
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
    case 11:
      return songRound(r);
    case 4: {
      const question = take(r);
      r.answer = question[1];
      u.prompt = question[0];
      u.options = mix(question.slice(1));
      phase(r, "quiz", 25);
      break;
    }
    case 5:
      u.prompt = take(r);
      phase(r, "vote", 20);
      break;
    case 6:
      const chosen = [];
      for (let i = 0; i < n; i++) chosen.push(take(r, chosen));
      r.chains = chosen.map((x) => [x]);
      priv.forEach((p, i) => (p.task = r.chains[i][0]));
      u.step = 1;
      u.steps = n >= 5 ? 4 : 2;
      phase(r, "draw");
      break;
    case 7:
      u.bonus = take(r);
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
      const { letter, fields } = take(r);
      u.prompt = letter;
      u.fields = fields;
      phase(r, "words", 60);
      break;
    case 9:
      u.bonus = take(r);
      u.bonusCells = [...new Set(u.bonus.targets.flatMap((j) => lines[j]))];
      u.called = [];
      r.pile = mix(range(25).map((i) => i + 1));
      priv.forEach((p) => {
        p.board = mix(r.pile);
        p.lines = 0;
        p.targets = 0;
      });
      break;
    case 10:
      u.story = take(r).text;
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
      if (g === 11 && u.sound.id)
        u.link = cloud.find((x) => x.id === u.sound.id).url;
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
    if (op === "auto" && s === "lobby") {
      r.auto = !r.auto;
      return;
    }
    if (op === "hold" && s === "result" && u.end) {
      u.end = 0;
      return;
    }
    if (op === "replay" && g === 11 && s === "quiz") {
      u.replay = (u.replay || 0) + 1;
      return;
    }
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
    if (op === "game" && s === "lobby") {
      checkVisible(v);
      return reset(r, v);
    }
    if (op === "remove" && s === "lobby" && target) {
      check(!ps[v].bot || r.admin);
      ps.splice(v, 1);
      r.tokens.splice(v, 1);
      return reset(r);
    }
    if (op === "start" && ["lobby", "result"].includes(s)) {
      if (s === "lobby" || r.played >= 5) {
        checkVisible(g);
        check(n >= games[g][1], "Wait for more players.");
        r.played = 0;
        return phase(r, "rules");
      }
      return start(r);
    }
    if (op === "begin" && s === "rules") {
      checkVisible(g);
      return start(r);
    }
    if (op === "reset" && s === "lobby") {
      ps.forEach((p) => (p.score = 0));
      r.round = u.round = 0;
      return;
    }
    if (op === "close") {
      rooms.delete(r.code);
      return;
    }
    if (op === "unavailable" && g === 11 && s === "loading" && u.sound.id) {
      r.failures = (r.failures || 0) + 1;
      if (r.failures >= 2) {
        r.offline = true;
        r.bag = [];
      }
      songRound(r);
      phase(r, "loading", 45);
      return;
    }
    if (op === "playlist" && g === 11 && s === "lobby") {
      const offline = v === "offline";
      if (offline) v = [];
      check(
        Array.isArray(v) &&
          v.length <= 100 &&
          (!v.length || v.length >= 4) &&
          v.every(
            (name) =>
              typeof name === "string" && name.trim() && name.length <= 100,
          ) &&
          new Set(v.map((x) => x.trim().toLowerCase())).size === v.length,
        "Choose 4–100 songs with different titles.",
      );
      r.offline = offline;
      r.failures = 0;
      r.tracks = v.length ? v.map((name) => ({ name: name.trim() })) : null;
      r.bag = [];
      return;
    }
    if (
      op === "skipSong" &&
      g === 11 &&
      ["listen", "loading", "quiz"].includes(s)
    ) {
      songRound(r);
      return;
    }
    if (op === "listen" && s === "listen") {
      phase(r, "loading", 45);
      return;
    }
    if (op === "playing" && s === "loading") {
      r.failures = 0;
      u.options = r.choices;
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
        const complete = lines.map((line) =>
          line.every((k) => u.called.includes(p.board[k])),
        );
        p.lines = complete.filter(Boolean).length;
        p.targets = u.bonus.targets.filter((j) => complete[j]).length;
        if (p.lines >= 5) winners.push(i);
      });
      if (winners.length) {
        const details = [];
        r.private.forEach((p, i) => {
          if (p.targets === 3) {
            ps[i].score += 2;
            details.push(ps[i].name + " · All three bonus lines +2");
          }
        });
        finish(r, "BINGO! Five lines complete.", winners, 5, details);
      }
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
    r.silentTurns = 0;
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
    if (!hand.length) {
      const [color, num] = u.top.split(" ");
      const extra =
        color === u.bonus.color || u.bonus.digits.includes(Number(num));
      finish(
        r,
        ps[id].name +
          " cleared their hand!" +
          (extra ? " Bonus finish +2" : ""),
        [id],
        extra ? 7 : 5,
      );
    }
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
// All displays and phones share a single server deadline per turn.
function armClock(r) {
  const u = r.u;
  if (r.clockStage === u.stage) return;
  r.clockStage = u.stage;
  const durations = {
    clue: Math.max(25, u.players.length * 7),
    vote: 25,
    draw: 60,
    guess: 30,
    night: 35,
    day: 65,
    review: 35,
    listen: 8,
    result: !u.blocked && r.played < 5 ? (u.game === 6 ? 30 : 12) : 0,
  };
  const seconds =
    u.phase === "play"
      ? { 0: 45, 2: u.singer == null ? 25 : 40, 7: 20, 9: 4 }[u.game]
      : durations[u.phase];
  if (seconds != null)
    u.end = r.auto && seconds ? Date.now() + seconds * 1000 : 0;
}
function advance(r) {
  const u = r.u;
  switch (u.phase) {
    case "result":
      return start(r);
    case "review":
      return act(r, -1, "score");
    case "loading":
      finish(
        r,
        "Clip unavailable. Retry on the TV or choose local songs in the lobby.",
      );
      u.blocked = true;
      return;
    case "listen":
      return act(r, -1, "listen");
    case "play":
      if (u.game === 0)
        return finish(
          r,
          "Time’s up! " + u.players[r.thief].name + " escaped as the Kallan.",
          [r.thief],
          2,
        );
      if (u.game === 2) {
        if (u.singer != null) return act(r, -1, "no");
        return finish(r, "No one buzzed in.");
      }
      if (u.game === 9) return act(r, -1, "call");
      if (u.game === 7) {
        if (++r.silentTurns >= u.players.length)
          return finish(r, "Everyone missed a turn. Round ended.");
        const missed = r.silentTurns;
        act(r, u.turn, "draw");
        r.silentTurns = missed;
        return;
      }
      break;
    case "night":
    case "day":
      if (!u.done.length && ++r.silentPhases >= 2)
        return finish(r, "No moves for a full day and night.");
      break;
  }
  return act(r, -1, "next");
}
const hostActions = new Set([
  "game",
  "start",
  "begin",
  "lobby",
  "next",
  "score",
  "toggle",
  "yes",
  "no",
  "call",
  "listen",
  "replay",
  "skipSong",
  "remove",
  "reset",
  "close",
  "auto",
  "hold",
  "addBot",
  "clearBots",
  "fillBots",
  "logout",
]);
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
  if (op === "create" || op === "display") {
    const display = op === "display";
    if (!display) authorizeHost?.();
    else {
      const pending = [...rooms.values()].filter((room) => room.pending);
      check(
        pending.length < 60 &&
          pending.filter((room) => room.pending === req.socket?.remoteAddress)
            .length < 10,
        "Too many waiting TVs. Reuse an open room.",
      );
    }
    checkVisible(value);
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
      display,
      pairing: display ? token() : null,
      inviteVersion: 0,
      pending: display ? req.socket?.remoteAddress : null,
      created: Date.now(),
      screen: 0,
      tokens: [],
      version: 1,
      auto: true,
      played: 0,
      round: 0,
      bag: [],
      decks: {},
      recent: {},
      u: { game: value, players: [], stage: 0 },
      last: Date.now(),
    };
    reset(r);
    rooms.set(code, r);
    return { code, key: r.host };
  }
  const r = rooms.get(code);
  check(r, "Room not found or closed.");
  if (op === "join" || op === "hostJoin") {
    const claiming = op === "hostJoin";
    if (claiming) {
      check(
        r.display && !!r.pairing && b.pair === r.pairing && !r.controller,
        "Host QR expired. Scan the current QR on the TV.",
      );
    } else
      check(
        !r.display || !!r.controller,
        "Wait for the host to connect, then scan the player QR.",
      );
    const u = r.u;
    check(u.phase === "lobby", "Wait for the host to return to the lobby.");
    const existing = claiming ? r.tokens.indexOf(b.key) : -1;
    check(
      existing >= 0 || u.players.length < games[u.game][4],
      "Room is full.",
    );
    check(
      typeof value === "string" && value.trim() && value.length <= 22,
      "Enter a name.",
    );
    check(
      !u.players.some(
        (x, i) =>
          i !== existing && x.name.toLowerCase() === value.trim().toLowerCase(),
      ),
      "Name taken. Try another.",
    );
    const key = existing >= 0 ? b.key : token();
    if (claiming) {
      r.pairing = null;
      r.inviteVersion++;
      r.saver = false;
      r.controller = key;
      r.pending = null;
      r.screen++;
    }
    if (existing >= 0) u.players[existing].name = value.trim();
    else {
      r.tokens.push(key);
      u.players.push({ name: value.trim(), score: 0 });
      r.private.push({});
    }
    r.version++;
    return { code, key };
  }
  const host = r.host === key,
    id = host ? -1 : r.tokens.indexOf(key);
  if (host && !r.display) authorizeHost?.();
  if (host && r.display)
    check(
      ["poll", "qr", "playing", "unavailable", "playlist", "wake"].includes(op),
      "Use the host phone for this action.",
    );
  check(host || id >= 0, "You have left this room.");
  r.last = Date.now();
  if (op === "qr") {
    check(host);
    const url =
      origin(req) +
      "/room.html?join=" +
      code +
      (r.pairing ? "#pair=" + r.pairing : "");
    return {
      url,
      inviteVersion: r.inviteVersion,
      qr: await QR.toDataURL(url, { width: 480, margin: 4 }),
    };
  }
  const expired = r.u.end && Date.now() >= r.u.end;
  if (expired && op !== "lobby") {
    advance(r);
    r.version++;
    armClock(r);
  }
  const remote = !!r.controller && r.controller === key;
  if (r.display) check(op !== "control", "Use the host QR on the TV.");
  if (
    !host &&
    !r.display &&
    (op === "control" ||
      (remote &&
        (hostActions.has(op) || ["login", "wake", "saver"].includes(op))))
  ) {
    check(typeof authorizeHost === "function", "Host login required.");
    authorizeHost();
  }
  if (op === "wake" || op === "saver") {
    check(
      remote || (host && op === "wake"),
      "Only the host can control the screen.",
    );
    check(op === "wake" || r.u.phase === "lobby", "Return to the lobby first.");
    r.screen++;
    r.saver = op === "saver";
    r.version++;
  } else if (op === "control") {
    check(!host && r.u.phase === "lobby");
    r.controller = key;
    r.pending = null;
    r.version++;
  } else if (op === "release") {
    check(host || remote);
    if (r.display) {
      check(r.u.phase === "lobby", "Return to the lobby to change host.");
      r.pairing = token();
      r.inviteVersion++;
      r.admin = false;
      r.pending = req.socket?.remoteAddress || "local";
      r.created = Date.now();
    }
    r.controller = null;
    r.version++;
  } else if (op === "login") {
    check(
      (host || remote) && r.u.phase === "lobby",
      "Only a host can sign in.",
    );
    bots.login(req.socket?.remoteAddress, value);
    r.admin = true;
    r.version++;
  } else if (op !== "poll" && (!expired || op === "lobby")) {
    check(op === "lobby" || stage === r.u.stage, "Turn changed. Try again.");
    if (remote && op === "remove")
      check(id !== value, "Release controls before leaving.");
    act(r, remote && hostActions.has(op) ? -1 : id, op, value);
    if (op === "answer") r.silentPhases = 0;
    if (r.controller && !r.tokens.includes(r.controller)) r.controller = null;
    r.version++;
  }
  if (
    (remote || op === "control" || host) &&
    !["poll", "wake", "saver"].includes(op)
  ) {
    r.saver = false;
    r.screen++;
  }
  if (r.admin) bots.tick(r, act);
  armClock(r);
  if (r.visible !== settings.visible) {
    r.visible = settings.visible;
    r.version++;
  }
  if (op === "poll" && version === r.version) return { same: true };
  const { sound, done, ...u } = r.u;
  return {
    ...u,
    id,
    admin: host || r.controller === key ? !!r.admin : undefined,
    controlling: (host && !r.display) || r.controller === key,
    displayOnly: host && r.display,
    inviteVersion: r.inviteVersion,
    needsHost: !!r.pairing,
    screen: r.screen,
    saver: !!r.saver,
    controller: r.tokens.indexOf(r.controller),
    auto: r.auto,
    played: r.played,
    version: r.version,
    now: Date.now(),
    count: u.phase === "night" ? undefined : done.length,
    sent: done.includes(id),
    me: r.private[id],
    sound: host ? sound : undefined,
    offline: !!r.offline,
    cloudCount: cloud.length,
    visible: r.visible,
    scenarioCount: decks[u.game]?.length,
    localCount: r.tracks?.length || 0,
  };
}
setInterval(() => {
  for (const [code, r] of rooms)
    if (
      (r.pending && Date.now() - r.created > 30 * 60000) ||
      Date.now() - r.last > 6 * 3600000
    )
      rooms.delete(code);
}, 60000).unref();
module.exports = party;
