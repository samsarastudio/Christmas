const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  content = $("article");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const btn = (key, label, cls = "link") =>
  '<button type="button" class="' +
  cls +
  '" data-go="' +
  key +
  '">' +
  label +
  "</button>";
const submit = (label) => '<button class="primary">' + label + "</button>";
const saved = () => JSON.parse(localStorage.merryPost || "{}");
let e,
  code,
  view,
  openGift = false,
  seq = 0;
function show(key, title, html, tag = "MerryPost") {
  view = key;
  content.innerHTML =
    '<div class="kicker">' + tag + "</div><h2>" + esc(title) + "</h2>" + html;
  $("#error").textContent = "";
  lucide.createIcons();
  modal.showModal();
  modal.scrollTop = 0;
}
function fail(err) {
  $("#error").textContent = err.message;
}
async function request(action, data = {}, id = code, token = e?.token) {
  const n = ++seq;
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      code: id,
      token,
      photoVersion:
        e && e.code === id && e.token === token ? e.photoVersion : undefined,
      ...data,
    }),
  });
  const result = await r.json();
  if (n !== seq) return false;
  if (r.status === 401) {
    if (view === "loading") {
      if (await hostLogin()) return request(action, data, id, token);
      modal.close();
    } else {
      e = null;
      show(
        "expired",
        "Host session ended",
        btn("dashboard", "Host login", "primary"),
      );
    }
    return false;
  }
  if (result.error) throw Error(result.error);
  if (result.token && !result.photos) result.photos = e.photos;
  e = result;
  code = e.code;
  if (
    e.token &&
    e.i !== 0 &&
    (!saved()[code] || saved()[code].token === e.token)
  )
    localStorage.merryPost = JSON.stringify({
      ...saved(),
      [code]: { title: e.title + " · " + e.names[e.i], token: e.token },
    });
  return true;
}
const wish = () =>
  '<label>Wishlist (optional)<textarea rows="3" name="wish" maxlength="500" placeholder="Favorite snacks, hobbies, gift ideas…">' +
  esc(e?.wish || "") +
  "</textarea></label>";
function avatar(i) {
  return e.photos[i]
    ? '<img class="avatar" alt="" src="' + esc(e.photos[i]) + '">'
    : '<span class="avatar">' +
        esc(Array.from(e.names[i])[0].toUpperCase()) +
        "</span>";
}
function picker(label = "Your photo", current = "") {
  return (
    '<label class="picker">' +
    (current || '<span class="avatar">' + icon("camera") + "</span>") +
    "<span>" +
    label +
    '<small>Optional · Visible to group members</small></span><input aria-label="' +
    label +
    '" type="file" accept="image/jpeg,image/png,image/webp"></label>'
  );
}
async function thumbnail(file) {
  if (
    file.size > 15000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("Choose a JPG, PNG or WebP under 15 MB.");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 240;
  const side = Math.min(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff8e9";
  ctx.fillRect(0, 0, 240, 240);
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    240,
    240,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}
document.addEventListener("change", async (ev) => {
  const input = ev.target;
  if (input.type !== "file" || !input.files[0]) return;
  const file = input.files[0];
  try {
    input.preview = thumbnail(file);
    const url = await input.preview;
    if (input.files[0] !== file) return;
    input.closest("label").querySelector(".avatar").outerHTML =
      '<img class="avatar" alt="Photo preview" src="' + url + '">';
    $("#error").textContent = "";
  } catch (err) {
    input.value = "";
    fail(err);
  }
});
const nameField =
  '<label>Your name<input name="name" required maxlength="32" autocomplete="given-name" placeholder="What friends call you"></label>';
let hosted = [];
async function dashboard() {
  if (!(await hostLogin())) return;
  const response = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "groups" }),
  });
  const data = await response.json();
  if (data.error) throw Error(data.error);
  hosted = data.groups;
  show(
    "dashboard",
    "Host dashboard",
    btn("new", icon("plus") + " Create group", "primary") +
      (hosted.length
        ? "<h3>Your groups</h3>"
        : "<p>Create your first group to add friends.</p>") +
      hosted
        .map((g, i) =>
          btn("manage-" + i, esc(g.title) + icon("arrow-right"), "box"),
        )
        .join("") +
      "<hr>" +
      btn("logout", "Sign out"),
    "MerryPost",
  );
  $("#start .primary").textContent = "Host dashboard";
}
function start(title) {
  e = null;
  code = undefined;
  show(
    "create",
    "Create your group",
    '<form id="create"><label>Group name<input name="title" required maxlength="64" value="' +
      esc(title) +
      '"></label>' +
      nameField +
      picker() +
      "<small>You’ll play too. Add friends next and send each one their own link.</small>" +
      submit("Create group") +
      "</form>",
  );
}
function setup() {
  const now = new Date(),
    year =
      now.getFullYear() + (now.getMonth() === 11 && now.getDate() > 25 ? 1 : 0);
  let pairs = "";
  e.names.forEach((a, i) =>
    e.names
      .slice(i + 1)
      .forEach(
        (b, k) =>
          (pairs +=
            '<label><input type="checkbox" name="avoid" value="' +
            i +
            "-" +
            (i + k + 1) +
            '"> ' +
            esc(a) +
            " &amp; " +
            esc(b) +
            "</label>"),
      ),
  );

  show(
    "setup",
    "Draw Secret Santa",
    '<form id="draw"><div class="box"><b>Everyone plays · ' +
      e.count +
      "</b><br>" +
      e.names.map(esc).join(" · ") +
      '</div><div class="row"><label>Gift budget<input name="budget" required maxlength="30" value="$25"></label><label>Exchange date<input type="date" name="date" required value="' +
      year +
      '-12-25"></label></div><details><summary>Keep pairs apart</summary><small>These people still play but won’t draw each other.</small>' +
      pairs +
      "</details><small>One draw only. Check the full group above before locking the matches.</small>" +
      submit("Draw all " + e.count + " names") +
      btn("home", "Back to group") +
      "</form>",
    esc(e.title),
  );
}
const paused =
  '<p class="paused" role="status">The host has paused messaging. Past notes are still available.</p>';
function progressCounts() {
  const count = (key) =>
    e.progress.filter((row) => row[key]).length + "/" + e.count;
  return (
    "Links opened " +
    count("openedAt") +
    " · " +
    (e.locked ? "Revealed " + count("revealedAt") : "Draw pending")
  );
}
function progressSummary() {
  return (
    "<span><b>Group progress</b><small>" +
    progressCounts() +
    "</small></span>" +
    icon("chevron-right")
  );
}
function progressDetails() {
  const when = (time) =>
    new Date(time).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  const status = (time) =>
    time
      ? "<strong>✓ " + when(time) + "</strong>"
      : time === null
        ? "Pending"
        : "Unknown";
  return (
    "<b>" +
    progressCounts() +
    "</b>" +
    e.progress
      .map(
        (row, i) =>
          '<div class="box member-progress"><div class="person">' +
          avatar(i) +
          "<b>" +
          esc(e.names[i]) +
          (i === 0 ? " · Host" : "") +
          "</b></div>" +
          '<div class="row">First link open<span>' +
          status(row.openedAt) +
          "</span></div>" +
          '<div class="row">Match revealed<span>' +
          (e.locked ? status(row.revealedAt) : "Awaiting draw") +
          "</span></div>" +
          '<div class="row">Last activity<span>' +
          (row.lastActiveAt ? when(row.lastActiveAt) : "Unknown") +
          "</span></div></div>",
      )
      .join("")
  );
}
function progressView() {
  if (!e.progress) return;
  show(
    "progress",
    "Group progress",
    btn("home", "← Back to group") +
      "<p><small>Times are local to you. Opening a shared link counts for its owner. Earlier visits may be unknown. Messages and automatic refreshes don’t count as activity.</small></p>" +
      '<div id="progressList">' +
      progressDetails() +
      "</div>",
    esc(e.title),
  );
}
function home() {
  openGift = false;
  const host = e.i === 0;
  let body = host
    ? "<p>Send each friend their own link privately. Anyone with their link can see their match and messages.</p>"
    : "<p>Your personal link opens your wishlist, messages and match. Keep it private.</p>";
  if (host && e.progress)
    body += btn("progress", progressSummary(), "box progress-summary");
  if (host)
    body +=
      '<div class="box row"><b>Anonymous messages</b>' +
      '<button type="button" role="switch" aria-label="Anonymous messages" aria-checked="' +
      e.messaging +
      '" data-go="messaging">' +
      (e.messaging ? "On" : "Off") +
      "</button><small>Applies to everyone. Turning this off keeps past notes readable.</small></div>";
  else if (!e.messaging) body += paused;
  if (e.locked)
    body += "<p>" + icon("lock") + " Draw complete. All matches are final.</p>";
  if (e.rounds.length === 1)
    body += btn(
      "round-0",
      icon("gift") + " View my Secret Santa match",
      "primary",
    );
  else if (e.rounds.length > 1) {
    body +=
      "<h3>Secret Santa</h3>" +
      e.rounds
        .map((r, j) =>
          btn(
            "round-" + j,
            "<span>Draw " +
              (j + 1) +
              " · " +
              esc(r.date) +
              "<small>" +
              r.members.length +
              " friends · " +
              esc(r.budget) +
              "</small></span>" +
              icon("arrow-right"),
            "box",
          ),
        )
        .reverse()
        .join("");
  }
  body +=
    "<h3>Group members (" +
    e.count +
    ')</h3><div class="roster">' +
    e.names
      .map(
        (x, i) =>
          '<div class="row"><span class="person">' +
          avatar(i) +
          esc(x) +
          (i === e.i ? " (you)" : "") +
          "</span>" +
          (host || i === e.i
            ? btn(
                "copy-" + i,
                icon("copy") + (i === e.i ? "My link" : "Copy link"),
              )
            : i === 0
              ? "<small>Host</small>"
              : "") +
          "</div>",
      )
      .join("") +
    "</div>";
  if (host && !e.locked) {
    body +=
      '<form id="add"><input name="name" aria-label="Friend’s name" placeholder="Friend’s name" required maxlength="32"><button class="outline">Add friend</button>' +
      picker("Friend’s photo") +
      "</form>";
    body +=
      e.count >= 3
        ? btn("setup", icon("gift") + "Draw Secret Santa", "primary")
        : "<p>Add " + (3 - e.count) + " more to draw Secret Santa.</p>";
  } else if (!e.locked)
    body +=
      "<p>Waiting for the host to draw names. You can come back with this same link.</p>";
  body +=
    '<hr><div class="row">' +
    btn("photo", "My photo") +
    btn("wish", "My wishlist") +
    "</div><p><small>" +
    (host
      ? "Your host link also requires the host password."
      : "Save your link to return from any device.") +
    "</small></p>" +
    (host
      ? btn("dashboard", "Host dashboard") + " · " + btn("logout", "Sign out")
      : btn("forget", "Forget this profile on this browser"));
  show(
    "home",
    e.title,
    body,
    (host ? "Group host" : "Group member") + " · " + esc(e.names[e.i]),
  );
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const letter =
  '<span class="envelope"><span class="paper">✦</span><span class="fold"></span><span class="lid"></span><span class="wax">♥</span></span>';
function ceremony() {
  openGift = false;
  if (calm()) return roundView();
  show(
    "drawing",
    "Making spirits bright…",
    '<div class="stage">' +
      letter +
      '<div class="orbit">' +
      e.names.map((_, i) => avatar(i)).join("") +
      '</div></div><p class="status" aria-live="polite">Shuffling all ' +
      e.count +
      " names…</p>" +
      btn("skip", "Skip animation"),
    esc(e.title),
  );
  const stage = $(".stage");
  stage.querySelectorAll(".avatar").forEach((node, i) => {
    const start = (i * 360) / e.count,
      radius = stage.clientWidth < 300 ? 94 : 118;
    const pose = (angle, d, scale) =>
      "rotate(" +
      angle +
      "deg) translateX(" +
      d +
      "px) rotate(" +
      -angle +
      "deg) scale(" +
      scale +
      ")";
    node.animate(
      [
        { transform: pose(start, radius, 0) },
        { transform: pose(start + 35, radius, 1), offset: 0.15 },
        { transform: pose(start + 280, radius, 1), offset: 0.75 },
        { transform: pose(start + 380, 0, 0) },
      ],
      {
        duration: 1550,
        delay: (i * 450) / e.count,
        easing: "ease-in-out",
        fill: "both",
      },
    );
  });
  setTimeout(() => {
    if (stage.isConnected)
      $(".status").textContent = "Sealed! Everyone has a match.";
  }, 2020);
  setTimeout(() => {
    if (stage.isConnected && modal.open) roundView();
  }, 2750);
}
function unwrap(b) {
  const finish = async () => {
    try {
      if (
        !(await request("reveal", { round: e.round })) ||
        !b.isConnected ||
        !modal.open
      )
        return;
    } catch (err) {
      b.disabled = false;
      b.classList.remove("opening");
      fail(err);
      return;
    }
    openGift = true;
    roundView();
    if (calm()) return;
    const card = $(".box");
    card.animate(
      [
        { opacity: 0, transform: "translateY(65px) scale(.65) rotate(-6deg)" },
        { opacity: 1, transform: "translateY(-6px) scale(1.03)" },
        { transform: "none" },
      ],
      { duration: 540, easing: "ease-out" },
    );
    for (let i = 0; i < 48; i++) {
      const bit = document.createElement("span");
      bit.className = "spark";
      bit.textContent = ["✦", "❄", "●", "♥"][i % 4];
      card.append(bit);
      const x = (Math.random() - 0.5) * 420;
      const anim = bit.animate(
        [
          { transform: "translate(0,0)", opacity: 0 },
          { opacity: 1, offset: 0.1 },
          {
            transform:
              "translate(" +
              x +
              "px,-" +
              (80 + Math.random() * 160) +
              "px) rotate(160deg)",
            offset: 0.45,
            opacity: 1,
          },
          {
            transform: "translate(" + x * 1.3 + "px,250px) rotate(400deg)",
            opacity: 0,
          },
        ],
        { duration: 1250 + Math.random() * 800, easing: "ease-out" },
      );
      anim.onfinish = () => bit.remove();
    }
  };
  b.disabled = true;
  if (calm()) return finish();
  b.classList.add("opening");
  setTimeout(() => {
    if (b.isConnected && modal.open) finish();
  }, 950);
}
function roundView() {
  const r = e.rounds[e.round];
  let body =
    '<div class="row">' +
    btn("home", "← Back to group") +
    btn("copy-" + e.i, icon("copy") + " My link") +
    "</div>" +
    "<p>" +
    esc(r.date) +
    " · " +
    esc(r.budget) +
    " budget</p>";
  if (!e.recipient) body += "<p>This draw took place before you joined.</p>";
  else {
    body +=
      '<div class="box">' +
      (openGift
        ? '<div class="kicker">You’re giving to</div>' +
          avatar(e.names.indexOf(e.recipient)) +
          "<h2>" +
          esc(e.recipient) +
          '</h2><p class="note">' +
          esc(e.list || "No wishes yet. Ask for a clue!") +
          '</p><div class="row">' +
          (e.messaging || e.out.length
            ? btn(
                "out",
                (e.messaging ? "Message anonymously" : "Read notes") +
                  " (" +
                  e.out.length +
                  ")",
              )
            : "") +
          btn("hide", "Hide") +
          "</div>"
        : btn(
            "reveal",
            letter +
              "<span>For " +
              esc(e.names[e.i]) +
              "</span><strong>Tap the seal to open</strong>",
            "parcel",
          )) +
      "</div>" +
      (e.messaging ? "" : paused) +
      (e.messaging || e.in.length
        ? btn(
            "in",
            icon("mail") + " My Santa’s mailbox (" + e.in.length + ")",
            "outline",
          )
        : "");
  }
  show("round", "Secret Santa", body, esc(e.title));
}
function notes(side) {
  return e[side]
    .map(
      (n) =>
        '<div class="box note"><b>' +
        (n.out === (side === "out")
          ? "You"
          : side === "out"
            ? esc(e.recipient)
            : "Santa") +
        "</b><br>" +
        esc(n.text) +
        "</div>",
    )
    .join("");
}
function thread(side) {
  const out = side === "out";
  show(
    side,
    out ? "To " + e.recipient : "My Santa",
    btn("back", "← Secret Santa") +
      "<p>" +
      (out ? "Your name stays hidden." : "Your Santa can see your name.") +
      "</p>" +
      '<div id="notes">' +
      notes(side) +
      "</div>" +
      '<div id="pauseNotice">' +
      (e.messaging ? "" : paused) +
      "</div>" +
      '<form id="send"' +
      (e.messaging ? "" : " hidden") +
      '><textarea aria-label="Message" required maxlength="300" name="text" placeholder="Write a note…"></textarea>' +
      submit("Send note") +
      "</form>",
  );
  modal.scrollTop = modal.scrollHeight;
}
async function loadEvent(id, t, direct = false) {
  openGift = false;
  show("loading", "Opening your profile…", "");
  if (!t)
    return show(
      "invalid",
      "Personal link needed",
      "<p>Ask your host to send you the link next to your name.</p>",
    );
  try {
    if (
      await request(
        direct ? "visit" : "resume",
        {},
        id,
        t.replace(/^claim-/, ""),
      )
    ) {
      if (direct && e.locked && e.recipient) roundView();
      else home();
    }
  } catch (err) {
    show("invalid", "Can’t open this link", "<p>" + esc(err.message) + "</p>");
  }
}
async function copyLink(i, b) {
  const key = i === e.i ? e.token : e.links?.[i];
  if (!key) return;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const url =
    (local && e.shareOrigin ? e.shareOrigin : location.origin) +
    "/#" +
    code +
    "/" +
    key;
  const label =
    i === e.i ? "Your private link" : "Private link for " + e.names[i];
  let ok = false;
  try {
    await navigator.clipboard.writeText(url);
    ok = true;
  } catch {
    const tmp = document.createElement("textarea");
    tmp.value = url;
    tmp.readOnly = true;
    modal.append(tmp);
    tmp.select();
    tmp.setSelectionRange(0, url.length);
    try {
      ok = document.execCommand("copy");
    } catch {}
    tmp.remove();
  }
  if (!ok) {
    prompt(label, url);
    return;
  }
  const old = b.innerHTML;
  b.textContent = "Copied!";
  b.disabled = true;
  setTimeout(() => {
    b.innerHTML = old;
    b.disabled = false;
  }, 1700);
}
async function go(k, b) {
  if (k.startsWith("manage-")) {
    const group = hosted[Number(k.slice(7))];
    return loadEvent(group.code, group.token);
  }
  if (k.startsWith("open-"))
    return loadEvent(k.slice(5), saved()[k.slice(5)]?.token);
  if (k.startsWith("round-")) {
    openGift = false;
    if (await request("get", { round: Number(k.slice(6)) })) roundView();
    return;
  }
  if (k.startsWith("copy-")) return copyLink(Number(k.slice(5)), b);
  switch (k) {
    case "dashboard":
      return dashboard();
    case "new":
      return start("");
    case "logout":
      await hostSession("logout");
      location.replace("/");
      return;
    case "photo":
      return show(
        "photo",
        "My photo",
        '<form id="photo">' +
          picker("Choose a photo", avatar(e.i)) +
          submit("Save photo") +
          (e.photos[e.i] ? btn("remove", "Remove photo") : "") +
          btn("home", "Cancel") +
          "</form>",
      );
    case "remove":
      if (await request("photo", { photo: "" })) home();
      return;
    case "forget": {
      if (
        !confirm(
          "Remove this profile from My groups? Keep your personal link to come back.",
        )
      )
        return;
      const all = saved();
      if (all[code]?.token === e.token) delete all[code];
      localStorage.merryPost = JSON.stringify(all);
      location.replace("/");
      return;
    }
    case "setup":
      return setup();
    case "back":
      return roundView();
    case "close":
      modal.close();
      break;
    case "help":
      return show(
        k,
        "How it works",
        "<h3>1. Join your group</h3><p>The host signs in, creates the group and sends each friend a personal link. Open yours to add a photo and wishlist.</p><h3>2. Draw for everyone</h3><p>The host draws once for all 3–60 members. Everyone gives and receives one gift.</p><h3>3. Open your envelope</h3><p>Return with your link to reveal your match and read their wishlist.</p>" +
          btn("close", "Got it", "primary"),
      );
    case "mine":
      return show(
        k,
        "My groups",
        "<p>Saved in this browser</p>" +
          (Object.entries(saved())
            .reverse()
            .map(([id, x]) =>
              btn("open-" + id, esc(x.title) + icon("arrow-right"), "box"),
            )
            .join("") || "<p>No groups yet.</p>") +
          "<p>Joining a friend? Open the personal link they sent you.</p>",
      );
    case "messaging":
      b.disabled = true;
      try {
        if (await request("messaging", { enabled: !e.messaging })) {
          b.setAttribute("aria-checked", String(e.messaging));
          b.textContent = e.messaging ? "On" : "Off";
        }
      } finally {
        b.disabled = false;
      }
      return;
    case "progress":
      if (e.i === 0 && (await request("get"))) progressView();
      return;
    case "home":
      return home();
    case "wish":
      return show(
        k,
        "My wishlist",
        '<form id="wish">' +
          wish() +
          submit("Save wishlist") +
          btn("home", "Cancel") +
          "</form>",
      );
    case "skip":
      return roundView();
    case "reveal":
      return unwrap(b);
    case "hide":
      openGift = k === "reveal";
      return roundView();
    case "out":
    case "in":
      return thread(k);
  }
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-go]");
  if (b) go(b.dataset.go, b).catch(fail);
});
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target,
    d = new FormData(f),
    values = Object.fromEntries(d),
    action = f.id;
  const b = f.querySelector("button:not([type])");
  if (b.disabled) return;
  b.disabled = true;
  try {
    const file = f.querySelector("input[type=file]");
    if (file?.files.length) values.photo = await file.preview;
    else if (action === "photo") throw Error("Choose a photo first.");
    if (action === "start") return await dashboard();
    if (action === "draw") {
      if (
        !confirm(
          "Draw names for all " +
            e.count +
            " group members? No one can join afterward, and matches can’t be redrawn.",
        )
      )
        return;
      values.avoid = d.getAll("avoid");
      values.count = e.count;
      values.version = e.rounds.length;
    }
    if (action === "send") {
      values.side = view;
      values.round = e.round;
    }
    if (await request(action, values))
      action === "send"
        ? thread(view)
        : action === "draw"
          ? ceremony()
          : home();
  } catch (err) {
    if (modal.open) fail(err);
    else show("error", "Can’t open the dashboard", esc(err.message));
  } finally {
    b.disabled = false;
  }
});
modal.onclose = () => {
  if (location.hash) history.replaceState(null, "", "/");
  seq++;
  view = null;
};
setInterval(async () => {
  if (
    !modal.open ||
    content.querySelector(".opening") ||
    !["home", "progress", "round", "in", "out"].includes(view) ||
    content.querySelector("details[open],:checked,input:focus,button:disabled")
  )
    return;
  if (
    content.querySelector("#add input[type=file]")?.files.length ||
    content.querySelector("#add input")?.value
  )
    return;
  const wasLocked = e.locked,
    old = JSON.stringify(e),
    v = view;
  try {
    if (
      !(await request(
        "get",
        v === "home" || v === "progress" ? {} : { round: e.round },
      )) ||
      old === JSON.stringify(e) ||
      view !== v
    )
      return;
    if (v === "progress") {
      $("#progressList").innerHTML = progressDetails();
      return;
    }
    if (v === "in" || v === "out") {
      $("#notes").innerHTML = notes(v);
      $("#send").hidden = !e.messaging;
      $("#pauseNotice").innerHTML = e.messaging ? "" : paused;
      $("#error").textContent = "";
      return;
    }
    if (!wasLocked && e.locked) ceremony();
    else if (v === "home") home();
    else roundView();
  } catch (err) {
    fail(err);
  }
}, 5000);
function route() {
  if (!location.hash) return;
  const [id, t] = location.hash.slice(1).split("/");

  loadEvent(id, t, true).catch(fail);
}
window.onhashchange = route;
lucide.createIcons();
hostSession("status")
  .then((active) => {
    if (active) $("#start .primary").textContent = "Host dashboard";
  })
  .catch(() => {});
route();
