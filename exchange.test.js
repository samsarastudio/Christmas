const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
process.env.DATA_DIR = fs.mkdtempSync(
  require("node:path").join(require("node:os").tmpdir(), "merry-"),
);
process.env.HOST_PASSWORD = "demo-host-only";
const { server, draw } = require("./server");
test("matching", () => {
  for (let n = 3; n <= 60; n++) {
    const result = draw(Array(n).fill(0), n === 3 ? [] : ["0-1"]);
    assert.equal(new Set(result).size, n);
    result.forEach((x, i) => assert.notEqual(x, i));
    if (n > 3) {
      assert.notEqual(result[0], 1);
      assert.notEqual(result[1], 0);
    }
  }
  assert.throws(() => draw([0, 1, 2], ["0-1"]));
});
test("personal links stay bound to one profile and draw", async (t) => {
  server.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await require("playwright").chromium.launch();
  t.after(() => browser.close());
  const host = await browser.newPage();
  host.setDefaultTimeout(6000);
  await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.goto(url);
  for (const action of ["groups", "create"]) {
    const blocked = await host.request.post(url + "api", {
      data: { action, title: "No access", name: "No access" },
    });
    assert.equal(blocked.status(), 401);
  }
  await host.click("#start .primary");
  await host.fill("#hostLogin input", "incorrect");
  await host.click("#hostLogin .primary");
  await host.waitForSelector("#hostLogin [role=alert]:not(:empty)");
  await host.fill("#hostLogin input", process.env.HOST_PASSWORD);
  await host.click("#hostLogin .primary");
  await host.click("[data-go=new]");
  await host.fill("#create [name=title]", "Christmas");
  await host.fill("#create [name=name]", "Alex");
  await host.click("#create .primary");
  for (const name of ["Sam", "Lee"]) {
    await host.fill("#add [name=name]", name);
    await host.click("#add button");
    await host.waitForSelector('.person:has-text("' + name + '")');
  }
  async function copy(page, i) {
    const button = page.locator("[data-go=copy-" + i + "]");
    await button.click();
    await page.waitForSelector("[data-go=copy-" + i + ']:has-text("Copied")');
    return page.evaluate(() => navigator.clipboard.readText());
  }
  const links = [];
  for (let i = 0; i < 3; i++) links.push(await copy(host, i));
  assert.equal(new Set(links).size, 3);
  const [code, token] = links[1].split("#")[1].split("/");
  const api = async (data) =>
    host.request.post(url + "api", { data: { code, ...data } });
  assert.equal((await api({ action: "get" })).status(), 400);
  assert.equal(
    (await api({ action: "add", token, name: "Extra" })).status(),
    400,
  );
  async function checkLinkAccess(locked) {
    const keys = links.map((link) => link.split("/").pop());
    for (const [index, key] of keys.entries()) {
      const profile = await (await api({ action: "get", token: key })).json();
      assert.equal(profile.locked, locked);
      assert.equal(profile.i, index);
      assert.equal(profile.token, key);
      if (index === 0) assert.deepEqual(profile.links, keys);
      else {
        assert.equal(profile.links, undefined);
        assert.equal(profile.progress, undefined);
        for (const other of keys.filter((value) => value !== key))
          assert.equal(JSON.stringify(profile).includes(other), false);
      }
    }
  }
  await checkLinkAccess(false);
  const progress = async () =>
    (
      await (
        await api({ action: "get", token: links[0].split("/").pop() })
      ).json()
    ).progress;
  assert.ok((await progress()).every((row) => row.openedAt === null));
  assert.equal((await api({ action: "reveal", token })).status(), 400);
  const friend = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  friend.setDefaultTimeout(9000);
  await friend
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"]);
  await friend.goto(links[1]);
  const guestCreate = await friend.request.post(url + "api", {
    data: { action: "create", name: "Guest", title: "Unauthorized", token },
  });
  assert.equal(guestCreate.status(), 401);
  const guestHost = await friend.request.post(url + "api", {
    data: { action: "get", code, token: links[0].split("/").pop() },
  });
  assert.equal(guestHost.status(), 401);
  await friend.waitForSelector("[data-go=copy-1]");
  assert.equal(await friend.locator("[data-go=progress]").count(), 0);
  const firstVisit = (await progress())[1];
  assert.ok(firstVisit.openedAt);
  await api({ action: "get", token });
  assert.deepEqual((await progress())[1], firstVisit);
  assert.equal(await friend.locator("[data-go^=copy-]").count(), 1);
  assert.equal(await copy(friend, 1), links[1]);
  await friend.click("[data-go=wish]");
  await friend.fill("textarea", "Books");
  await friend.click("#wish .primary");
  await friend.click("[data-go=photo]");
  await friend.setInputFiles("input[type=file]", {
    name: "avatar.png",
    mimeType: "image/png",
    buffer: await host.locator(".brand").screenshot(),
  });
  await friend.click("#photo .primary");
  await friend.waitForSelector(".roster img");
  host.on("dialog", (d) => d.accept());
  await host.click("[data-go=setup]");
  await host.click("#draw .primary");
  await host.waitForSelector(".stage");
  await host.waitForSelector("[data-go=reveal]");
  await host.click("[data-go=home]");
  assert.equal((await progress())[1].revealedAt, null);
  assert.equal(await copy(host, 1), links[1]);
  await friend.click("[data-go=reveal]");
  const match = await friend.textContent(".box h2");
  assert.notEqual(match, "Sam");
  const firstReveal = (await progress())[1].revealedAt;
  assert.ok(firstReveal);
  await host.click("[data-go=progress]");
  await host.waitForSelector(
    '#progressList:has-text("Links opened 1/3 · Revealed 1/3")',
  );
  assert.equal(await host.locator(".member-progress").count(), 3);
  await host.click("[data-go=home]");
  await friend.click("[data-go=out]");
  await friend.fill("textarea", "Any hints?");
  await friend.click("#send .primary");
  await friend.waitForSelector(".note");
  const toggle = host.getByRole("switch", { name: "Anonymous messages" });
  assert.equal(await toggle.getAttribute("aria-checked"), "true");
  assert.equal(
    (await api({ action: "messaging", token, enabled: false })).status(),
    400,
  );
  await friend.fill("#send textarea", "Draft");
  await toggle.click();
  await host.waitForSelector("[role=switch][aria-checked=false]");
  await friend.waitForSelector("#send", { state: "hidden" });
  assert.match(await friend.textContent(".note"), /Any hints/);
  for (const side of ["in", "out"]) {
    const blocked = await api({ action: "send", side, token, text: "Blocked" });
    assert.match((await blocked.json()).error, /paused/);
  }
  await host.click(".close");
  await host.click("#start .primary");
  await host.click("[data-go^=manage-]");
  await host.waitForSelector("[role=switch][aria-checked=false]");
  await toggle.click();
  await friend.waitForSelector("#send textarea");
  assert.equal(await friend.inputValue("#send textarea"), "Draft");
  await friend.click("#send .primary");
  await friend.waitForSelector(".note:nth-child(2)");
  const other = await browser.newPage();
  other.setDefaultTimeout(5000);
  await other.goto(links[1]);
  await other.click("[data-go=reveal]");
  assert.equal(await other.textContent(".box h2"), match);
  await other.click("[data-go=out]");
  assert.match(await other.textContent(".note"), /Any hints/);
  await other.goto(links[2]);
  await other.waitForSelector('[data-go=reveal]:has-text("Lee")');
  const rows = await progress();
  assert.equal(rows[1].openedAt, firstVisit.openedAt);
  assert.equal(rows[1].revealedAt, firstReveal);
  assert.ok(rows[2].openedAt);
  assert.equal(rows[2].revealedAt, null);
  await checkLinkAccess(true);
  await other.click("[data-go=home]");
  assert.equal(await other.locator("[data-go^=copy-]").count(), 1);
  await other.waitForSelector("[data-go=copy-2]");
  const hostToken = links[0].split("/").pop();
  for (const action of ["draw", "add"])
    assert.match(
      (await (await api({ action, token: hostToken })).json()).error,
      /final/,
    );
  await host.click("[data-go=logout]");
  await host.waitForSelector('#start .primary:has-text("Host login")');
  assert.equal((await api({ action: "get", token: hostToken })).status(), 401);
  await host.goto(links[0]);
  await host.fill("#hostLogin input", process.env.HOST_PASSWORD);
  await host.click("#hostLogin .primary");
  await host.waitForSelector("[data-go=reveal]");
});
