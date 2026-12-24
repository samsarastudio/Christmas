const test = require("node:test");
const assert = require("node:assert/strict");
const { chooseLocalCue, localCue } = require("./public/local-cue");
test("local cues avoid long intros and a mid-song break", () => {
  const levels = new Array(720).fill(1);
  levels.fill(0, 0, 240);
  levels.fill(0, 280, 400);
  const start = chooseLocalCue(levels) * 4;
  assert(start >= 240);
  assert(levels.slice(start, start + 40).every((n) => n === 1));
  assert.equal(chooseLocalCue(levels) * 4, start);
});
test("a short file stays in bounds, including a ten-second excerpt", () => {
  for (const n of [0, 20, 40, 41, 48, 120, 900]) {
    const cue = chooseLocalCue(new Array(n).fill(1));
    assert(cue >= 0 && cue <= Math.max(0, n / 4 - 10));
    if (n >= 48) assert(cue > 0);
  }
});
test("a clean ten seconds beats a quiet middle", () => {
  const levels = new Array(500).fill(0);
  levels.fill(0.04, 425, 465);
  assert.equal(chooseLocalCue(levels), 425 / 4);
});
test("replay reuses the same analysis", async (t) => {
  let count = 0;
  const old = globalThis.OfflineAudioContext;
  t.after(() => {
    if (old) globalThis.OfflineAudioContext = old;
    else delete globalThis.OfflineAudioContext;
  });
  globalThis.OfflineAudioContext = class {
    decodeAudioData() {
      count++;
      return {
        sampleRate: 4,
        length: 300,
        numberOfChannels: 1,
        getChannelData: () => new Float32Array(300).fill(1, 150),
      };
    }
  };
  const file = { arrayBuffer: async () => new ArrayBuffer(0) };
  const first = await localCue(file);
  assert(first >= 37.5);
  assert.equal(await localCue(file), first);
  assert.equal(count, 1);
});
test("TV seeks before starting the phone timer and replays from the same point", async (t) => {
  const browser = await require("playwright").chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(
    '<div id="deck"><span id="trackStatus"></span><button>Play</button><button data-retry>Retry</button></div>',
  );
  await page.addScriptTag({ path: "public/local-cue.js" });
  await page.addScriptTag({ path: "public/music.js" });
  await page.evaluate(async () => {
    window.tv = true;
    window.state = {
      game: 11,
      localCount: 4,
      phase: "loading",
      round: 1,
      sound: { local: "A" },
      replay: 0,
    };
    window.events = [];
    window.send = (op) => {
      if (op === "playing") events.push("timer");
    };
    const Original = Audio;
    window.Audio = class extends Original {
      constructor() {
        super();
        this.addEventListener("seeked", () => events.push("seek"));
        this.addEventListener("playing", () => events.push(this.currentTime));
      }
    };
    // A silent 50-second WAV fixture tests browser seeking without music.
    const bytes = new Uint8Array(44 + 8000 * 50).fill(128);
    const view = new DataView(bytes.buffer);
    const put = (offset, s) => bytes.set(new TextEncoder().encode(s), offset);
    put(0, "RIFF");
    view.setUint32(4, bytes.length - 8, true);
    put(8, "WAVEfmt ");
    for (const [k, v] of [
      [16, 16],
      [24, 8000],
      [28, 8000],
      [40, bytes.length - 44],
    ])
      view.setUint32(k, v, true);
    for (const [k, v] of [
      [20, 1],
      [22, 1],
      [32, 1],
      [34, 8],
    ])
      view.setUint16(k, v, true);
    put(36, "data");
    await musicDeck.select(
      ["A", "B", "C", "D"].map(
        (n) => new File([bytes], n + ".wav", { type: "audio/wav" }),
      ),
    );
    musicDeck.update(state);
  });
  await page.waitForFunction(() => events.includes("timer"), null, {
    timeout: 5000,
  });
  await page.evaluate(() => {
    state.phase = "quiz";
    state.replay++;
    musicDeck.update(state);
  });
  await page.waitForFunction(() => events.length >= 5, null, { timeout: 5000 });
  const events = await page.evaluate(() => window.events);
  assert.equal(events[0], "seek");
  assert.equal(events[2], "timer");
  assert.equal(events[3], "seek");
  assert(Math.abs(events[1] - 18) < 0.3);
  assert(Math.abs(events[4] - events[1]) < 0.3);
  assert.equal(events.length, 5);
});
