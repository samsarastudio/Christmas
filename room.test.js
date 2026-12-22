const test = require("node:test");
const assert = require("node:assert/strict");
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
    p.setDefaultTimeout(5500);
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
  await tv.fill("#hostLogin input", process.env.HOST_PASSWORD);
  await tv.click("#hostLogin .primary");
  await tv.click("[data-op=admin]");
  await tv.fill("#pin", "9999");
  await tv.click("#login .primary");
  await tv.waitForSelector("text=Incorrect admin PIN.");
  await tv.fill("#pin", process.env.ADMIN_PIN);
  await tv.click("#login .primary");
  await tv.click("[data-op=fillBots]");
  await tv.waitForSelector("text=2 joined");
  await tv.click("[data-op=clearBots]");
  await tv.waitForSelector("text=0 joined");
  await tv.click("[data-op=logout]");
  await tv.waitForSelector("[data-op=admin]");
  const image = await tv.locator("#room img").screenshot();
  const { data, width, height } = require("pngjs").PNG.sync.read(image);
  const join = require("jsqr")(new Uint8ClampedArray(data), width, height).data;
  assert(join.startsWith(url + "/room.html?join="));
  if (process.env.CAPTURE)
    await tv.screenshot({ path: process.env.CAPTURE, fullPage: true });
  const phones = await Promise.all(
    ["Ani", "Binu"].map(async (name) => {
      const phone = await browser.newPage({
        viewport: { width: 360, height: 720 },
        isMobile: true,
        hasTouch: true,
      });
      watch(phone);
      await phone.goto(join);
      await phone.fill("[name=nickname]", name);
      await phone.click("#join button");
      await phone.waitForSelector(".personRow");
      await phone.reload();
      await phone.waitForSelector(".personRow");
      assert(
        await phone.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      return phone;
    }),
  );
  await tv.click("[data-op=start]");
  await tv.click("[data-op=listen]");
  await Promise.all(phones.map((p) => p.click(".options button:first-child")));
  await tv.waitForSelector("text=Next round");
  tv.on("dialog", (d) => d.accept());
  await tv.click("[data-op=lobby]");
  await tv.selectOption("#switch", "9");
  await tv.waitForSelector('h1:text("BINGO!")');
  await tv.click("[data-op=start]");
  await tv.click("[data-op=call]");
  for (const p of phones) await p.waitForSelector(".board .mark");
  assert.deepEqual(errors, []);
});
