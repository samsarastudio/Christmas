process.env.DATA_DIR = require("node:fs").mkdtempSync(
  require("node:path").join(require("node:os").tmpdir(), "merry-decks-"),
);
const test = require("node:test"),
  assert = require("node:assert/strict");
process.env.ADMIN_PIN = "0034";
const party = require("./party"),
  games = require("./public/catalog");
async function lobby(game) {
  const req = { socket: { remoteAddress: "test" } };
  const host = await party(req, { op: "create", value: game });
  let s;
  async function send(op = "poll", value, creds = host) {
    const result = await party(req, { ...creds, op, value, stage: s?.stage });
    if (creds === host) s = result;
    return result;
  }
  await send();
  return {
    send,
    get s() {
      return s;
    },
    join: (value) => party(req, { op: "join", value, code: host.code }),
  };
}
test("Admin access is room and host scoped. Removing AI preserves human identities.", async () => {
  const room = await lobby(0),
    { send } = room;
  await assert.rejects(send("addBot"));
  await assert.rejects(send("login", "34"));
  await send("login", process.env.ADMIN_PIN);
  await send("addBot");
  const phone = await room.join("Akhil");
  await assert.rejects(send("login", process.env.ADMIN_PIN, phone));
  await assert.rejects(send("fillBots", 0, phone));
  await send("fillBots");
  assert.equal(room.s.players.length, 4);
  assert.equal((await send("poll", 0, phone)).admin, undefined);
  assert.equal((await send("poll", 0, phone)).id, 1);
  await send("clearBots");
  assert.equal((await send("poll", 0, phone)).id, 0);
  assert.equal(room.s.players[0].name, "Akhil");
  await send("addBot");
  await send("logout");
  assert.equal(room.s.players.length, 1);
  await assert.rejects(send("addBot"));
});
games.forEach(([name, min], game) =>
  test("AI round " + name, async (t) => {
    let now = Date.now();
    t.mock.method(Date, "now", () => now);
    const room = await lobby(game),
      { send } = room;
    await send("login", process.env.ADMIN_PIN);
    await send("fillBots");
    assert.equal(room.s.players.length, min);
    await send("start");
    await send("begin");
    for (let i = 0; i < 2000 && room.s.phase !== "result"; i++) {
      now += 6000;
      const s = room.s;
      if (s.phase === "listen") await send("listen");
      else if (s.phase === "loading") await send("playing");
      else if (s.phase === "review") await send("score");
      else if (s.phase === "clue") await send("next");
      else if (game === 9) await send("call");
      else if (game === 2 && s.singer != null) await send("yes");
      else await send();
    }
    assert.equal(room.s.phase, "result");
    if (game === 6) assert(room.s.chains.every((c) => c[1].length && c[2]));
    if (game === 8) assert(room.s.players.every((p) => p.score > 0));
  }),
);
