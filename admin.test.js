const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
process.env.DATA_DIR = fs.mkdtempSync(
  path.join(os.tmpdir(), "merry-settings-"),
);
process.env.HOST_PASSWORD = require("node:crypto").randomUUID();
const { server } = require("./server");
test("Shared host login, persistent visibility and live room menus", async (t) => {
  server.listen(0, "127.0.0.1");
  await require("events").once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port;
  process.env.SHARE_ORIGIN = url;
  const browser = await require("playwright").chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 1280, height: 850 },
  });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(9000);
  const post = (route, data) => p.request.post(url + route, { data });
  assert.equal(
    (await post("/api", { action: "saveGames", visible: [] })).status(),
    401,
  );
  await p.goto(url + "/games.html");
  await p.click('a[href="/admin.html"]');
  await p.fill("#hostLogin input", process.env.HOST_PASSWORD);
  await p.click("#hostLogin .primary");
  await p.waitForSelector("#choices input");
  assert.equal((await post("/api", { action: "groups" })).status(), 200);
  assert.equal(await p.locator("#choices :checked").count(), 12);
  const tv = await p.context().newPage();
  tv.setDefaultTimeout(9000);
  await tv.goto(url + "/room.html?host=0");
  await tv.waitForSelector(".hostPair img");
  const controller = await browser.newPage();
  await controller.goto(await tv.evaluate(() => invite.url));
  await controller.fill("[name=nickname]", "Host");
  await controller.click("#hostJoin");
  await controller.waitForSelector("#switch");
  await p.click("#none");
  await p.click("#reset");
  assert.equal(await p.locator("#choices :checked").count(), 12);
  await p.click("#none");
  await p.getByRole("switch", { name: "BINGO!" }).check();
  if (process.env.ADMIN_CAPTURE)
    await p.screenshot({
      path: process.env.ADMIN_CAPTURE + ".png",
      fullPage: true,
    });
  await p.setViewportSize({ width: 360, height: 760 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  if (process.env.ADMIN_CAPTURE)
    await p.screenshot({ path: process.env.ADMIN_CAPTURE + "-phone.png" });
  await p.click("#save");
  await p.waitForSelector("text=Saved.");
  await controller.waitForSelector("#switch option[value='1']", {
    state: "detached",
  });
  assert.equal(
    await controller.locator("#switch option[value='9']").count(),
    1,
  );
  await controller.selectOption("#switch", "9");
  await tv.waitForSelector('h1:text("BINGO!")');
  assert.equal(
    (await post("/party", { op: "create", value: 0 })).status(),
    400,
  );
  assert.equal(
    (
      await post("/api", { action: "saveGames", previous: [9], visible: [13] })
    ).status(),
    400,
  );
  const disk = require("node:child_process").execFileSync(
    process.execPath,
    [
      "-e",
      "process.stdout.write(JSON.stringify(require('./game-settings').visible))",
    ],
    { encoding: "utf8" },
  );
  assert.equal(disk, "[9]");
  const guest = await browser.newPage();
  guest.setDefaultTimeout(9000);
  await guest.goto(url + "/games.html");
  await guest.waitForSelector("#cards button:visible");
  assert.equal(await guest.locator("#cards button:visible").count(), 1);
  await guest.click("#random");
  assert.equal(await guest.innerText("#title"), "BINGO!");
  await p.reload();
  await p.waitForSelector("#choices input:checked");
  assert.equal(await p.locator("#choices input:checked").count(), 1);
  await p.click("#none");
  await p.click("#save");
  await p.waitForSelector("text=Saved.");
  await guest.reload();
  await guest.waitForSelector("#empty");
  assert(await guest.isDisabled("#random"));
  await p.click("#all");
  await p.click("#save");
  await p.waitForSelector("text=Saved.");
  await p.click("#logout");
  await p.waitForSelector("#login");
  assert.equal(
    (await post("/api", { action: "saveGames", visible: [] })).status(),
    401,
  );
  assert.deepEqual(errors, []);
});
