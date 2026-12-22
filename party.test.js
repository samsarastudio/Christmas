const test = require("node:test"),
  assert = require("node:assert/strict");
const party = require("./party"),
  games = require("./public/catalog");
async function create(game, n) {
  const req = { headers: { host: "localhost:3186" } };
  const call = (b) => party(req, b);
  const host = await call({ op: "create", value: game });
  const phones = await Promise.all(
    Array.from({ length: n }, (_, i) =>
      call({ op: "join", code: host.code, value: "Friend " + i }),
    ),
  );
  let s;
  async function move(id = -1, op = "poll", value) {
    const res = await call({
      ...(id < 0 ? host : phones[id]),
      op,
      value,
      stage: s?.stage,
    });
    s = await call({ ...host, op: "poll" });
    return res;
  }
  await move();
  await assert.rejects(move(0, "start"));
  await move(-1, "start");
  assert.equal(s.phase, "rules");
  assert.equal(s.end, 0);
  await assert.rejects(move(0, "begin"));
  await move(-1, "begin");
  assert(!s.me);
  return {
    move,
    get state() {
      return s;
    },
    all: () => Promise.all(phones.map((p, i) => move(i))),
  };
}
games.forEach(([title, min], g) =>
  test(title, async () => {
    const n = g === 10 ? 7 : Math.max(min, 5);
    const room = await create(g, n),
      { move } = room;
    const phones = await room.all(),
      s = room.state;
    switch (g) {
      case 0:
        await assert.rejects(move((s.police + 1) % n, "pick", s.police));
        await move(
          s.police,
          "pick",
          phones.findIndex((p) => p.me.secret === "Kallan"),
        );
        break;
      case 1:
        assert.equal(phones.filter((p) => p.me.secret).length, 1);
        await move(s.actor, "pick", (s.actor + 1) % n);
        break;
      case 2:
        await move(2, "buzz");
        await assert.rejects(move(1, "buzz"));
        await move(-1, "no");
        await move(1, "buzz");
        await move(-1, "yes");
        break;
      case 3:
      case 5:
        if (g === 3) for (let i = 0; i < 3; i++) await move(-1, "next");
        for (let i = 0; i < n; i++) await move(i, "answer", i ? 0 : 1);
        if (g === 5) await move(-1, "next");
        break;
      case 4:
      case 11:
        if (g === 11) {
          assert(!phones[0].sound);
          await move(-1, "listen");
          await move(-1, "playing");
        }
        for (let i = 0; i < n; i++) await move(i, "answer", i % 4);
        break;
      case 6:
        for (let i = 0; i < s.steps; i++)
          for (let j = 0; j < n; j++)
            await move(j, "answer", i % 2 ? "Boat" : [[1, 2, 3, 4]]);
        assert.equal(room.state.chains[0].length, 5);
        break;
      case 7:
        for (let i = 0; i < 1000 && room.state.phase !== "result"; i++) {
          const turn = room.state.turn,
            { me, top } = await move(turn);
          const k = me.hand.findIndex((x) =>
            x.split(" ").some((v, i) => v === top.split(" ")[i]),
          );
          await move(
            turn,
            k < 0 ? "draw" : me.hand.length === 2 ? "onnu" : "play",
            k,
          );
        }
        break;
      case 8:
        for (let i = 0; i < n; i++)
          await move(i, "answer", [s.prompt + "name", "", "", ""]);
        await move(-1, "toggle", 0);
        await move(-1, "score");
        assert.equal(room.state.players[1].score, 1);
        break;
      case 9:
        for (let i = 0; i < 25 && room.state.phase !== "result"; i++)
          await move(-1, "call");
        break;
      case 10: {
        const id = (x) => phones.findIndex((p) => p.me.secret === x);
        await move(id("Mafia"), "answer", id("Villager"));
        await move(id("Healer"), "answer", id("Villager"));
        await move(id("Detective"), "answer", id("Mafia"));
        assert.equal(room.state.phase, "day");
        for (let i = 0; i < n; i++)
          await move(
            i,
            "answer",
            i === id("Mafia") ? id("Healer") : id("Mafia"),
          );
        assert.match(room.state.message, /Village wins/);
      }
    }
    assert.equal(room.state.phase, "result");
    await move(-1, "start");
    assert.equal(room.state.round, 2);
    await move(-1, "lobby");
    await move(-1, "game", (g + 1) % 12);
    assert.equal(room.state.game, (g + 1) % 12);
    await move(-1, "remove", 0);
    assert.equal(room.state.players.length, n - 1);
  }),
);
