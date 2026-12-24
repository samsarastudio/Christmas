const test = require("node:test"),
  assert = require("node:assert/strict");
process.env.DATA_DIR = require("fs").mkdtempSync(
  require("path").join(require("os").tmpdir(), "tv-room-"),
);
process.env.HOST_PASSWORD = require("crypto").randomUUID();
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
  assert.equal(await tv.locator("#hostLogin").count(), 0);
  const post = (data) =>
    tv.request.post(url + "/party", { data: { code, ...data } });
  assert.equal((await post({ op: "hostJoin", value: "Guest" })).status(), 401);
  const key = await tv.evaluate(() =>
    localStorage.getItem(
      "party-tv" + new URL(location.href).searchParams.get("tv"),
    ),
  );
  assert.equal((await post({ key, op: "start", stage: 1 })).status(), 400);
  await tv.click("#fullscreen");
  await tv.waitForFunction(() => !!document.fullscreenElement);
  if (process.env.TEST_YT) {
    await tv.click("#showSaver");
    await tv
      .waitForSelector(".youtube:not([hidden]) iframe", { timeout: 17500 })
      .then(() => console.log("YouTube playing"))
      .catch(() => console.log("Using fireplace fallback"));
    await tv.mouse.click(560, 360);
  }
  await tv.selectOption("#saverSource", "scene");
  await tv.clock.install();
  await tv.click("#showSaver");
  await tv.waitForSelector("#saver");
  await tv.mouse.click(300, 200);
  await tv.clock.fastForward(61000);
  await tv.waitForSelector("#saver");
  await phone.goto(link);
  await phone.fill("[name=nickname]", "Anu");
  await phone.click("#hostJoin");
  await phone.fill("#hostLogin input", process.env.HOST_PASSWORD);
  await phone.click("#hostLogin .primary");
  await phone.waitForSelector("#switch");
  await tv.waitForSelector("#saver", { state: "hidden" });
  await tv.waitForSelector("text=Anu controls the TV");
  await guest.goto(link);
  await guest.fill("[name=nickname]", "Biju");
  await guest.click("#join .go");
  await guest.waitForSelector(".personRow");
  await phone.waitForSelector("[data-op=start]:enabled");
  await phone.click("[data-op=saver]");
  await tv.waitForSelector("#saver");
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
