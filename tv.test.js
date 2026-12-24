const test = require("node:test"),
  assert = require("node:assert/strict");
process.env.DATA_DIR = require("fs").mkdtempSync(
  require("path").join(require("os").tmpdir(), "tv-room-"),
);
delete process.env.HOST_PASSWORD;
const { server } = require("./server");
test("TV without credentials, phone host QR, screensaver, full screen and wake", async (t) => {
  server.listen(0, "127.0.0.1");
  await require("events").once(server, "listening");
  t.after(() => server.close());
  const url = (process.env.SHARE_ORIGIN =
    "http://127.0.0.1:" + server.address().port);
  const b = await require("playwright").chromium.launch({
    channel: process.env.TEST_YT ? "chrome" : undefined,
  });
  t.after(() => b.close());
  const tv = await b.newPage({ viewport: { width: 1366, height: 768 } }),
    phone = await b.newPage({ viewport: { width: 390, height: 780 } }),
    guest = await b.newPage();
  const errors = [];
  for (const p of [tv, phone, guest]) {
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(8000);
  }
  await tv.goto(url + "/games.html");
  await tv.click('#cards button[value="9"]');
  await tv.click("#host");
  const { data, width, height } = require("pngjs").PNG.sync.read(
    await tv.locator("#room img").screenshot(),
  );
  const link = require("jsqr")(new Uint8ClampedArray(data), width, height).data;
  const code = new URL(link).searchParams.get("join");
  assert(code);
  const pair = new URLSearchParams(new URL(link).hash.slice(1)).get("pair");
  assert(pair);
  assert.equal(await tv.locator(".code").count(), 0);
  assert.equal(await tv.locator("#hostLogin").count(), 0);
  const post = (data) =>
    tv.request.post(url + "/party", { data: { code, ...data } });
  assert.equal((await post({ op: "hostJoin", value: "Guest" })).status(), 400);
  assert.equal(
    (await post({ op: "join", value: "Early guest" })).status(),
    400,
  );
  const key = await tv.evaluate(() =>
    localStorage.getItem(
      "party-tv" + new URL(location.href).searchParams.get("tv"),
    ),
  );
  assert.equal((await post({ key, op: "start", stage: 1 })).status(), 400);
  assert.match(
    await tv.locator('link[href^="/room.css"]').getAttribute("href"),
    /room.css\?v=[0-9a-f]{16}/,
  );
  async function checkCoverage(selector = "#saver") {
    await tv.waitForSelector(selector);
    assert(
      await tv.locator(selector).evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.x <= 0.5 &&
          rect.y <= 0.5 &&
          rect.right >= innerWidth - 0.5 &&
          rect.bottom >= innerHeight - 0.5
        );
      }),
    );
    assert(await tv.isHidden("#room"));
    assert(await tv.isHidden("header"));
  }
  if (process.env.TEST_YT) {
    await tv.click("#showSaver");
    await tv
      .waitForSelector(".youtube:not([hidden]) iframe", { timeout: 17500 })
      .then(() => true)
      .catch(() => false)
      .then(async (playing) => {
        if (playing) {
          await checkCoverage(".youtube iframe");
          console.log("YouTube playing at full size");
        } else console.log("Using fireplace fallback");
      });
    await tv.mouse.click(560, 360);
  }
  await tv.selectOption("#saverSource", "scene");
  await tv.clock.install();
  await tv.click("#showSaver");
  await tv.waitForFunction(() => !!document.fullscreenElement);
  await checkCoverage();
  await tv.mouse.click(300, 200);
  await tv.clock.fastForward(61000);
  await tv.waitForSelector("#saver");
  await phone.goto(link);
  await phone.fill("[name=nickname]", "Anu");
  await phone.click("#hostJoin");
  assert.equal(await phone.locator("#hostLogin").count(), 0);
  await phone.waitForSelector("#switch");
  await tv.waitForSelector("#saver", { state: "hidden" });
  await tv.waitForSelector("text=Anu controls the TV");
  const image = require("pngjs").PNG.sync.read(
    await tv.locator("#room .split img").screenshot(),
  );
  const playerLink = require("jsqr")(
    new Uint8ClampedArray(image.data),
    image.width,
    image.height,
  ).data;
  assert.equal(playerLink, url + "/room.html?join=" + code);
  assert.equal(
    (await post({ op: "hostJoin", value: "Second host", pair })).status(),
    400,
  );
  await guest.goto(playerLink);
  assert.equal(await guest.locator("#hostJoin").count(), 0);
  await guest.fill("[name=nickname]", "Biju");
  await guest.click("#join .go");
  await guest.waitForSelector(".personRow");
  await phone.waitForSelector("[data-op=start]:enabled");
  const guestKey = await guest.evaluate(() =>
    localStorage.getItem(
      "party-phone" + new URL(location.href).searchParams.get("join"),
    ),
  );
  assert.equal((await post({ op: "control", key: guestKey })).status(), 400);
  await phone.reload();
  await phone.waitForSelector("[data-op=start]:enabled");
  await tv.click("#fullscreen");
  await tv.waitForFunction(() => !document.fullscreenElement);
  await phone.click("[data-op=saver]");
  await checkCoverage();
  await tv.waitForSelector("#saverFull");
  assert.equal(await tv.evaluate(() => document.activeElement.id), "saverFull");
  await tv.evaluate(() => {
    document.documentElement.requestFullscreen = () =>
      Promise.reject(new Error("TV denied fullscreen"));
  });
  await tv.click("#saverFull");
  await tv.waitForSelector("#saverHelp:not(:empty)");
  assert(await tv.isVisible("#saver"));
  await tv.evaluate(() => delete document.documentElement.requestFullscreen);
  await tv.keyboard.press("ArrowRight");
  assert.equal(await tv.evaluate(() => document.activeElement.id), "saverWake");
  await tv.keyboard.press("ArrowLeft");
  await tv.keyboard.press("Enter");
  await tv.waitForFunction(() => !!document.fullscreenElement);
  await checkCoverage();
  assert(await tv.isHidden("#saverTools"));
  await tv.mouse.click(480, 280);
  await tv.waitForSelector("#saver", { state: "hidden" });
  await phone.click("[data-op=saver]");
  await tv.waitForSelector("#saver");
  await phone.click("[data-op=wake]");
  await tv.waitForSelector("#saver", { state: "hidden" });
  await phone.click("[data-op=saver]");
  await tv.waitForSelector("#saver");
  await phone.click("[data-op=start]");
  await tv.waitForSelector(".ruleSteps");
  assert(await tv.isHidden("#saver"));
  await phone.click("[data-op=begin]");
  await guest.waitForSelector(".board");
  assert(await tv.isHidden("#showSaver"));
  await tv.click("#fullscreen");
  await tv.waitForFunction(() => !document.fullscreenElement);
  await tv.reload();
  await tv.waitForSelector(".hero");
  assert.equal(await tv.locator("#hostLogin").count(), 0);
  assert.deepEqual(errors, []);
});
