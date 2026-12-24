process.env.DATA_DIR = require("node:fs").mkdtempSync(
  require("node:path").join(require("node:os").tmpdir(), "merry-decks-"),
);
const test = require("node:test"),
  assert = require("node:assert/strict");
const party = require("./party"),
  games = require("./public/catalog");
async function setup(game) {
  const make = (data, auth) => party({}, data, auth);
  const host = await make({ op: "create", value: game });
  const players = [];
  for (let i = 0; i < games[game][1]; i++)
    players.push(await make({ op: "join", code: host.code, value: "P" + i }));
  let s = await make({ ...host, op: "poll" });
  async function send(op = "poll", value, who = host, auth) {
    const result = await make({ ...who, op, value, stage: s.stage }, auth);
    s = await make({ ...host, op: "poll" });
    return result;
  }
  return {
    send,
    players,
    get s() {
      return s;
    },
  };
}
games.forEach(([title], game) =>
  test("Timers finish " + title + " without input", async (t) => {
    let now = Date.now();
    t.mock.method(Date, "now", () => now);
    const r = await setup(game);
    await r.send("start");
    await r.send("begin");
    for (let i = 0; i < 30 && r.s.phase !== "result"; i++) {
      assert(r.s.end > now, "missing deadline in " + r.s.phase);
      if (r.s.phase === "loading") await r.send("playing");
      else {
        now = r.s.end;
        await r.send();
      }
    }
    assert.equal(r.s.phase, "result");
    now = r.s.end;
    await r.send();
    assert.equal(r.s.round, 2);
  }),
);
test("Single controller, guest isolation and manual mode", async () => {
  const r = await setup(9),
    [a, b] = r.players;
  await assert.rejects(r.send("control", null, a));
  await r.send("control", null, a, () => {});
  await assert.rejects(r.send("start", 0, b));
  await assert.rejects(
    r.send("start", 0, a, () => {
      throw Error("expired");
    }),
  );
  await r.send("auto", 0, a, () => {});
  await r.send("start", 0, a, () => {});
  await r.send("begin", 0, a, () => {});
  assert.equal(r.s.end, 0);
  await r.send("call", 0, a, () => {});
  assert.equal(r.s.called.length, 1);
  await r.send("release");
  await assert.rejects(r.send("call", 0, a, () => {}));
});
test("Stop after five rounds and avoid duplicate timed calls", async (t) => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const r = await setup(9);
  await r.send("start");
  await r.send("begin");
  now = r.s.end;
  await r.send("call");
  assert.equal(r.s.called.length, 1);
  for (let n = 0; n < 140 && r.s.end; n++) {
    now = r.s.end;
    await r.send();
  }
  assert.equal(r.s.phase, "result");
  assert.equal(r.s.round, 5);
  assert.equal(r.s.end, 0);
});
test("SoundCloud deck contains 100 distinct songs and falls back after two failures", async () => {
  const songs = require("./songs.json");
  assert.equal(new Set(songs.map((x) => x.id)).size, 100);
  assert.equal(new Set(songs.map((x) => x.name)).size, 100);
  const r = await setup(11);
  await r.send("start");
  await r.send("begin");
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    assert(r.s.sound.id);
    seen.add(r.s.sound.id);
    await r.send("skipSong");
  }
  assert.equal(seen.size, 100);
  await r.send("listen");
  await assert.rejects(r.send("unavailable", null, r.players[0]));
  await r.send("unavailable");
  assert(r.s.sound.id);
  await r.send("unavailable");
  assert(r.s.offline);
  assert(Number.isInteger(r.s.sound.tune));
  assert(!r.s.options);
  await r.send("playing");
  assert.equal(r.s.options.length, 4);
});
