const http = require("node:http"),
  fs = require("node:fs"),
  { randomBytes, randomInt, createHash } = require("node:crypto");
const dir = process.env.DATA_DIR || "data";
fs.mkdirSync(dir, { recursive: true });
function check(ok, msg = "Invalid request") {
  if (!ok) throw Error(msg);
}
function field(s, n, min = 0) {
  check(
    typeof s === "string" && s.trim().length >= min && s.length <= n,
    "Check the length of your entry.",
  );
  return s.trim();
}
function draw(players, avoid) {
  const choices = players.map((_, i) => {
    const a = players
      .map((_, j) => j)
      .filter(
        (j) =>
          i !== j &&
          !avoid.includes([Math.min(i, j), Math.max(i, j)].join("-")),
      );
    for (let k = a.length - 1; k > 0; k--) {
      const l = randomInt(k + 1);
      [a[k], a[l]] = [a[l], a[k]];
    }
    return a;
  });
  const owners = [];
  function assign(i, seen) {
    for (const j of choices[i]) {
      if (seen.has(j)) continue;
      seen.add(j);
      if (owners[j] === undefined || assign(owners[j], seen)) {
        owners[j] = i;
        return true;
      }
    }
    return false;
  }
  players.forEach((_, i) =>
    check(
      assign(i, new Set()),
      "No draw fits these exclusions. Remove a pair and try again.",
    ),
  );
  return players.map((_, i) => owners.indexOf(i));
}
function setPhoto(group, member, value) {
  check(
    typeof value === "string" &&
      value.length <= 85000 &&
      (!value ||
        /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(value)),
    "Choose a smaller photo.",
  );
  member.photo = value;
  group.photoVersion = (group.photoVersion || 0) + 1;
}
const { requireHost, hostSession } = require("./host-auth");
const settings = require("./game-settings");
function api(b, req) {
  let { action, code, token } = b,
    e;
  if (action === "visibleGames") return { visible: settings.visible };
  if (action === "saveGames") {
    requireHost(req);
    settings.save(b.visible, b.previous);
    return { visible: settings.visible };
  }
  if (action === "groups") {
    requireHost(req);
    return {
      groups: fs
        .readdirSync(dir)
        .filter((file) => /^[A-F0-9]{8}\.json$/.test(file))
        .map((file) => {
          const group = JSON.parse(fs.readFileSync(dir + "/" + file));
          return {
            title: group.title,
            code: group.code,
            token: group.players[0].token,
          };
        }),
    };
  }
  if (action === "create") {
    requireHost(req);
    do {
      code = randomBytes(4).toString("hex").toUpperCase();
    } while (fs.existsSync(dir + "/" + code + ".json"));
    e = { code, title: field(b.title, 64, 1), players: [], rounds: [] };
  } else {
    check(
      /^[A-F0-9]{8}$/.test(code) && fs.existsSync(dir + "/" + code + ".json"),
      "Group not found. Ask the host for your personal link.",
    );
    e = JSON.parse(fs.readFileSync(dir + "/" + code + ".json"));
  }
  const p = e.players;
  if (!e.rounds) {
    e.rounds = e.match
      ? [
          {
            date: e.date,
            budget: e.budget,
            match: e.match,
            notes: p.map((x) => x.notes),
          },
        ]
      : [];
  }
  // Old unclaimed invitations keep working as permanent personal links.
  for (const member of p) {
    if (!member.token && member.claim) {
      member.token = member.claim;
      delete member.claim;
    }
  }
  if (token === p[0]?.token && p.length) requireHost(req);
  const locked = e.rounds.length > 0;
  if (locked && ["draw", "add"].includes(action))
    throw Error("The draw is final. Membership and matches are locked.");
  let i = token ? p.findIndex((x) => x.token === token) : -1;
  check(action === "create" || i >= 0, "Ask the host for your personal link.");
  if (["create", "add"].includes(action)) {
    const adding = action === "add";
    check(adding ? i === 0 : i < 0, "Only the host can add friends.");
    check(p.length < 60, "Group full.");
    const name = field(b.name, 32, 1);
    check(
      !p.some((x) => x.name.toLowerCase() === name.toLowerCase()),
      "Name taken. Add a last initial.",
    );
    const key = randomBytes(24).toString("hex");
    p.push({
      name,
      wish: field(b.wish ?? "", 500),
      token: key,
      openedAt: null,
    });
    if (!adding) i = p.length - 1;
  }
  if (action === "add" && b.photo) setPhoto(e, p.at(-1), b.photo);
  const me = p[i];
  if (action === "draw") {
    check(
      i === 0 && b.count === p.length && b.version === e.rounds.length,
      "Group changed. Reopen the group before drawing.",
    );
    check(
      /^\d{4}-\d\d-\d\d$/.test(b.date) && Number.isFinite(Date.parse(b.date)),
    );
    check(p.length >= 3, "Add at least three group members.");
    check(Array.isArray(b.avoid));
    const match = draw(p, b.avoid);
    e.rounds.push({
      date: b.date,
      budget: field(b.budget, 30, 1),
      match,
      notes: p.map(() => []),
      reveals: p.map(() => null),
    });
  }
  const round =
    action === "draw" ? e.rounds.length - 1 : (b.round ?? e.rounds.length - 1);
  check(Number.isInteger(round));
  const r = e.rounds[round],
    playing = me && r?.match[i] != null;
  if (me && action === "create" && b.photo) setPhoto(e, me, b.photo);
  const now = Date.now();
  if (action === "visit") me.openedAt ??= now;
  else if (action === "reveal") {
    check(playing, "No match to reveal.");
    r.reveals ??= [];
    r.reveals[i] ??= now;
  } else if (action === "photo" && me) setPhoto(e, me, b.photo);
  else if (action === "wish" && me) me.wish = field(b.wish, 500);
  else if (action === "messaging") {
    check(i === 0, "Only the host can change messaging.");
    check(typeof b.enabled === "boolean");
    e.messaging = b.enabled;
  } else if (action === "send" && playing) {
    check(e.messaging !== false, "The host has paused messaging.");
    const out = b.side === "out",
      thread = r.notes[out ? i : r.match.indexOf(i)];
    check(thread.length < 200, "This conversation is full.");
    thread.push({ out, text: field(b.text, 300, 1) });
  } else check(["get", "resume", "create", "add", "draw"].includes(action));
  if (action !== "get") {
    // Keep anonymous conversations out of the host's activity timeline.
    if (action !== "send") me.lastActiveAt = now;
    const path = dir + "/" + code + ".json";
    fs.writeFileSync(path + ".tmp", JSON.stringify(e), { mode: 0o600 });
    fs.renameSync(path + ".tmp", path);
  }
  const result = {
    title: e.title,
    code,
    i,
    count: p.length,
    locked: e.rounds.length > 0,
    messaging: e.messaging !== false,
  };
  if (me) {
    Object.assign(result, {
      token: me.token,

      photoVersion: e.photoVersion || 0,
      photos:
        b.photoVersion === (e.photoVersion || 0)
          ? undefined
          : p.map((x) => x.photo || ""),
      wish: me.wish,
      names: p.map((x) => x.name),
      round,
      rounds: e.rounds.map((x) => ({
        date: x.date,
        budget: x.budget,
        members: x.match.flatMap((v, j) => (v == null ? [] : [j])),
      })),
    });
    if (i === 0) {
      result.links = p.map((x) => x.token);
      const latest = e.rounds.at(-1);
      result.progress = p.map((member, index) => ({
        openedAt: member.openedAt,
        lastActiveAt: member.lastActiveAt,
        revealedAt: latest?.reveals?.[index],
      }));
    }
    if (playing) {
      const x = p[r.match[i]];
      Object.assign(result, {
        recipient: x.name,
        list: x.wish,
        out: r.notes[i],
        in: r.notes[r.match.indexOf(i)],
      });
    }
  }
  return result;
}
const party = require("./party");
// Keep the room markup and its assets in sync even when a CDN overrides no-cache.
const versions = new Map();
function versionAsset(match, attr, file) {
  const path = "public/" + file;
  const { mtimeMs, size } = fs.statSync(path);
  let entry = versions.get(file);
  if (!entry || entry.mtimeMs !== mtimeMs || entry.size !== size) {
    const id = createHash("sha256")
      .update(fs.readFileSync(path))
      .digest("hex")
      .slice(0, 16);
    entry = { mtimeMs, size, id };
    versions.set(file, entry);
  }
  return attr + '="/' + file + "?v=" + entry.id + '"';
}
const server = http.createServer(async (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    (req.url.split("?")[0] === "/room.html"
      ? "script-src 'self' https://w.soundcloud.com https://www.youtube.com; frame-src https://w.soundcloud.com https://www.youtube.com; media-src 'self' blob:; "
      : "") +
      "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
  );
  if (["/api", "/party", "/host"].includes(req.url) && req.method === "POST") {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      check(req.headers["content-type"] === "application/json");
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length < 120000);
      }
      const body = JSON.parse(raw);
      const result =
        req.url === "/host"
          ? hostSession(req, res, body)
          : req.url === "/party"
            ? await party(req, body, () => requireHost(req))
            : api(body, req);
      if (process.env.SHARE_ORIGIN)
        result.shareOrigin = process.env.SHARE_ORIGIN;
      res.end(JSON.stringify(result));
    } catch (err) {
      res.statusCode = err.status || 400;
      res.end(
        JSON.stringify({
          error: err.code ? "Cannot access exchange data." : err.message,
        }),
      );
    }
    return;
  }
  const path = req.url.split("?")[0],
    file = path === "/" ? "index.html" : path.slice(1);
  const type = {
    html: "text/html; charset=utf-8",
    css: "text/css",
    js: "text/javascript",
    png: "image/png",
    mp3: "audio/mpeg",
    woff2: "font/woff2",
  }[file.split(".").pop()];
  if (
    !type ||
    (!/^[-\w.]+$/.test(file) && !/^tunes\/[0-5]\.mp3$/.test(file)) ||
    !fs.existsSync("public/" + file)
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  if (["html", "js", "css"].includes(file.split(".").pop()))
    res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Content-Type", type);
  if (["room.html", "games.html", "admin.html"].includes(file)) {
    const html = fs.readFileSync("public/" + file, "utf8");
    return res.end(
      html.replace(/(href|src)="\/([\w.-]+\.(?:css|js))"/g, versionAsset),
    );
  }
  fs.createReadStream("public/" + file).pipe(res);
});
if (require.main === module) server.listen(process.env.PORT || 3186);
module.exports = { server, draw };
