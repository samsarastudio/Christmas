const test = require("node:test");
const assert = require("node:assert/strict");
process.env.DATA_DIR = require("node:fs").mkdtempSync(
  require("node:path").join(require("node:os").tmpdir(), "merry-room-"),
);
process.env.ADMIN_PIN = "0019";
process.env.HOST_PASSWORD = "demo-host-only";
const { server } = require("./server");
test("TV QR, two phones, sound quiz, reload and room reuse", async (t) => {
  server.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port;
  process.env.SHARE_ORIGIN = url;
  const browser = await require("playwright").chromium.launch();
  t.after(() => browser.close());
  const tv = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  const watch = (p) => {
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
  };
  watch(tv);
  await tv.goto(url + "/games.html");
  assert.equal(
    (
      await tv.request.post(url + "/party", {
        data: { op: "create", value: 0 },
      })
    ).status(),
    401,
  );
  await tv.click("#cards button:last-child");
  await tv.click("#host");
  async function scan(selector, name) {
    const src = await tv.locator(selector).getAttribute("src");
    const image = Buffer.from(src.split(",")[1], "base64");
    const { data, width, height } = require("pngjs").PNG.sync.read(image);
    const link = require("jsqr")(
      new Uint8ClampedArray(data),
      width,
      height,
    ).data;
    const phone = await browser.newPage({
      viewport: { width: 360, height: 720 },
      isMobile: true,
      hasTouch: true,
    });
    watch(phone);
    await phone.goto(link);
    await phone.fill("[name=nickname]", name);
    await phone.click("#join .go");
    await phone.waitForSelector(".personRow");
    await phone.reload({ waitUntil: "domcontentloaded" });
    await phone.waitForSelector(".personRow");
    assert(await phone.evaluate(() => document.body.scrollWidth <= innerWidth));
    return phone;
  }
  const controller = await scan(".hostPair img", "Ani");
  controller.on("dialog", (d) => d.accept());
  await controller.click("[data-op=admin]");
  await controller.fill("#pin", "9999");
  await controller.click("#login .primary");
  await controller.waitForSelector("text=Incorrect admin PIN.");
  await controller.fill("#pin", process.env.ADMIN_PIN);
  await controller.click("#login .primary");
  await controller.click("[data-op=fillBots]");
  await controller.waitForSelector("text=2 joined");
  await controller.click("[data-op=clearBots]");
  await controller.waitForSelector("text=1 joined");
  await controller.click("[data-op=logout]");
  await controller.waitForSelector("[data-op=admin]");

  const guest = await scan(".split img", "Binu");
  const phones = [controller, guest];
  await controller.waitForSelector("[data-op=start]:enabled");
  if (process.env.TEST_SOUNDCLOUD) {
    await tv.waitForSelector("text=100 SoundCloud songs");
    await controller.click("[data-op=start]");
    await controller.click("[data-op=begin]");
    await controller.click("[data-op=listen]");
    await tv.waitForSelector("text=SoundCloud · Now playing", {
      timeout: 26000,
    });
    await tv.waitForSelector("text=Clip complete", { timeout: 12500 });
    await Promise.all(
      phones.map((p) => p.click(".options button:first-child")),
    );
    await tv.waitForSelector("a[href^='https://soundcloud.com/']");
    await controller.click("[data-op=lobby]");
  }
  await tv.click("[data-op=offline]");
  await tv.waitForSelector("text=6 offline instrumental clips");
  await controller.click("[data-op=start]");
  await phones[0].waitForSelector(".ruleSteps");
  await controller.click("[data-op=begin]");
  await controller.click("[data-op=listen]");
  await tv.waitForSelector("text=Now playing");
  await Promise.all(phones.map((p) => p.click(".options button:first-child")));
  await controller.waitForSelector("text=Next round");
  await controller.click("[data-op=lobby]");
  await tv.waitForSelector("#songFiles", { state: "attached" });
  // Self-contained test tones exercise real HTML audio playback, without network streaming.
  const pcm = Buffer.alloc(44 + 8000 * 12, 128);
  pcm.write("RIFF");
  pcm.writeUInt32LE(pcm.length - 8, 4);
  pcm.write("WAVEfmt ", 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(8000, 24);
  pcm.writeUInt32LE(8000, 28);
  pcm.writeUInt16LE(1, 32);
  pcm.writeUInt16LE(8, 34);
  pcm.write("data", 36);
  pcm.writeUInt32LE(pcm.length - 44, 40);
  for (let k = 44; k < pcm.length; k++)
    pcm[k] = 128 + Math.round(Math.sin(k * 0.3) * 32);
  await tv.setInputFiles(
    "#songFiles",
    ["One", "Two", "Three", "Four"].map((n) => ({
      name: n + ".wav",
      mimeType: "audio/wav",
      buffer: pcm,
    })),
  );
  await tv.waitForSelector("text=4 local songs");
  await controller.click("[data-op=start]");
  await controller.click("[data-op=begin]");
  await controller.click("[data-op=listen]");
  await tv.waitForSelector("text=Now playing");
  for (const p of phones) {
    await p.waitForSelector(".options button");
    assert.equal(await p.locator(".options button").count(), 4);
  }
  await tv.waitForSelector("text=Clip complete", { timeout: 12500 });
  await controller.click("[data-op=replay]");
  await tv.waitForSelector("text=Now playing");
  await Promise.all(phones.map((p) => p.click(".options button:first-child")));
  await controller.waitForSelector("text=Next round");

  await controller.click("[data-op=lobby]");
  await controller.selectOption("#switch", "9");
  await tv.waitForSelector('h1:text("BINGO!")');
  await controller.click("[data-op=start]");
  await controller.click("[data-op=begin]");
  for (const p of phones)
    await p.waitForSelector(".board .mark", { timeout: 8500 });
  await tv.locator(".panel p").filter({ hasText: /[0-9]/ }).first().waitFor();
  await controller.click("[data-op=lobby]");
  await controller.waitForSelector("[data-op=start]");
  assert.equal(await guest.locator("[data-op=start]").count(), 0);
  await controller.selectOption("#switch", "2");
  await controller.waitForSelector('h1:text("Paattupetti")');
  await controller.click("[data-op=start]");
  await guest.waitForSelector(".ruleSteps");
  await controller.click("[data-op=begin]");
  await guest.click("[data-op=buzz]");
  await controller.click("[data-op=yes]");
  await tv.waitForSelector("text=hit the right note");
  await controller.click("[data-op=hold]");
  await tv.waitForSelector("#timer", { state: "detached" });

  await controller.click("[data-op=lobby]");
  await controller.waitForSelector("[data-op=release]");
  if (process.env.CAPTURE) {
    await controller.screenshot({
      path: process.env.CAPTURE + "-phone.png",
      fullPage: true,
    });

    await tv.screenshot({
      path: process.env.CAPTURE + "-tv.png",
      fullPage: true,
    });
  }
  await controller.click("[data-op=release]");
  await tv.waitForSelector(".hostPair img");
  await guest.goto(await tv.evaluate(() => invite.url));
  await guest.fill("[name=nickname]", "Binu");
  await guest.click("#hostJoin");
  await guest.waitForSelector("#switch");
  await guest.waitForSelector("text=2 joined");
  assert.deepEqual(errors, []);
});
