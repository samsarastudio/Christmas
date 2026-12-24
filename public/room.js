const $ = (s) => document.querySelector(s),
  root = $("#room");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// A new host link may differ from an open player URL only in its fragment.
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#pair=")) location.reload();
});
const args = new URLSearchParams(location.search);
let pair = new URLSearchParams(location.hash.slice(1)).get("pair");
let code = args.get("join") || args.get("tv"),
  tv = args.has("tv"),
  key,
  state,
  invite,
  busy = false,
  stopped = false,
  offset = 0;
const storeKey = () => "party-" + (tv ? "tv" : "phone") + code;
let alertTimer;
function notice(message) {
  $("#notice").textContent = message;
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => ($("#notice").textContent = ""), 4000);
}
async function request(op, value) {
  const response = await fetch("/party", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      op,
      value,
      code,
      key: op === "hostJoin" ? localStorage.getItem(storeKey()) : key,
      pair: op === "hostJoin" ? pair : undefined,
      stage: state?.stage,
      version: state?.version,
    }),
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.json();
  if (body.error) throw Error(body.error);
  return body;
}
function save(result) {
  ({ key, code } = result);
  pair = null;
  localStorage.setItem(storeKey(), key);
  history.replaceState(
    null,
    "",
    "/room.html?" + (tv ? "tv" : "join") + "=" + code,
  );
}
function joinForm() {
  tv = false;
  root.innerHTML =
    '<div class="panel joinBox">' +
    ornament("mobile") +
    (pair
      ? "<h1>Host game night</h1><p>Enter your name to control the TV. The player QR will appear once you connect.</p>"
      : "<h1>Join game night</h1>") +
    '<form id="join">' +
    (pair
      ? ""
      : '<input aria-label="Room code" name="code" placeholder="6-digit room code" inputmode="numeric" pattern="[0-9]{6}" required maxlength="6">') +
    '<input aria-label="Your name" name="nickname" placeholder="Your name" maxlength="22" required><button type="submit" class="go" ' +
    (pair ? 'id="hostJoin">Connect as host' : " >Join room") +
    "</button></form></div>";
  if (!pair) $("#join").elements.code.value = code || "";
}
function errorPage(message) {
  tvScreen.stop();
  stopped = true;
  root.innerHTML =
    '<div class="panel"><h2>' +
    esc(message) +
    '</h2><a class="games-link" href="/room.html">Join another room</a> · <a class="games-link" href="/games.html">All games</a></div>';
}
async function init() {
  try {
    if (args.has("host")) {
      tv = true;
      const game = Number(args.get("host"));
      history.replaceState(null, "", "/room.html");
      save(await request("display", game));
    } else if (!pair || tv) key = localStorage.getItem(storeKey());
    if (!key) {
      if (tv) return errorPage("Open this room on the original TV.");
      return joinForm();
    }
    if (tv) invite = await request("qr");
    await send("poll");
  } catch (e) {
    errorPage(e.message);
  }
}
async function send(op, value) {
  if (stopped) return;
  if (busy) {
    if (op !== "poll" && busy === "poll") {
      const stage = state?.stage;
      setTimeout(() => {
        if (state?.stage === stage || op === "lobby") send(op, value);
      }, 60);
    }
    return;
  }
  busy = op;
  try {
    const next = await request(op, value);
    if (op === "login") $("#admin").close();
    if (op === "join" || op === "hostJoin") {
      save(next);
      root.innerHTML = "Joining…";
      return;
    }
    if (op === "close") {
      stopped = true;
      location.replace("/games.html");
      return;
    }
    if (next.same || stopped) return;
    if (tv && next.inviteVersion !== invite.inviteVersion) {
      invite = await request("qr");
      if (invite.inviteVersion !== next.inviteVersion) return;
    }
    const changed = next.stage !== state?.stage;
    const updateOnly =
      !changed &&
      next.phase !== "lobby" &&
      next.phase !== "review" &&
      next.sent === state?.sent &&
      next.controller === state.controller &&
      next.end === state.end &&
      next.replay === state.replay;
    state = next;
    tvScreen.update(next);
    musicDeck.update(next);
    offset = next.now - Date.now();
    if (updateOnly) {
      if ($("#progress")) $("#progress").textContent = progress();
      return;
    }
    render();
    if (changed) window.scrollTo(0, 0);
  } catch (e) {
    if (op === "login") {
      $("#loginError").textContent = e.message;
      $("#pin").focus();
    } else if (/closed|left this room/.test(e.message)) errorPage(e.message);
    else notice(e.message);
  } finally {
    busy = false;
  }
}
function btn(label, op, v = "", css = "", disabled = false) {
  return (
    '<button type="button" class="' +
    css +
    '" data-op="' +
    op +
    '" data-v="' +
    v +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    esc(label) +
    "</button>"
  );
}
const go = (label, op, v) => btn(label, op, v, "go");
const name = (i) => esc(state.players[i]?.name);
const hero = (x) => '<div class="hero">' + esc(x) + "</div>";
const hint = (x) => "<p>" + esc(x) + "</p>";
const privateCard = (x) => '<div class="secret">' + esc(x) + "</div>";
const options = (arr, op) =>
  '<div class="options">' +
  arr
    .map((x, i) =>
      op ? btn(x, op, i) : '<div class="choice">' + esc(x) + "</div>",
    )
    .join("") +
  "</div>";
function people(op, self = false) {
  return state.players
    .map((p, i) =>
      !p.out && (self || i !== state.id) ? btn(p.name, op, i) : "",
    )
    .join("");
}
function roster(lobby = false) {
  return state.players
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => b.score - a.score)
    .map(
      (p) =>
        '<div class="personRow"><b>' +
        esc(p.name) +
        (p.i === state.id ? " (you)" : "") +
        (p.out ? " · Out" : "") +
        "</b> " +
        (p.gain ? "+" + p.gain + " · " : "") +
        p.score +
        " pts " +
        (state.controlling && lobby && state.id !== p.i
          ? btn("Remove", "remove", p.i)
          : "") +
        "</div>",
    )
    .join("");
}
function progress() {
  return state.count == null
    ? ""
    : state.count +
        " / " +
        state.players.filter((p) => !p.out).length +
        " submitted";
}
function adminControls() {
  if (state.admin === undefined) return "";
  if (!state.admin) return btn("Admin login", "admin");
  const count = state.players.filter((p) => p.bot).length;
  const n = state.players.length,
    [, min, , , max] = games[state.game];
  return (
    '<div class="botTools"><b>Admin mode · ' +
    count +
    " AI</b>" +
    btn("Add AI player", "addBot", "", "", n >= max) +
    (n < min ? btn("Fill to minimum (" + min + ")", "fillBots") : "") +
    (count ? btn("Remove all AI", "clearBots") : "") +
    btn("Sign out", "logout") +
    "</div>"
  );
}
const ornament = (kind) =>
  '<span aria-hidden="true" class="ornament ' + kind + '"></span>';
function pairing() {
  const s = state;
  if (s.controller >= 0)
    return (
      '<div class="pair">' +
      ornament("mobile") +
      "<b>" +
      name(s.controller) +
      " controls the TV</b>" +
      (s.controlling ? btn("Change host", "release") : "") +
      "</div>"
    );
  return hint("Waiting for the next host to scan the TV.");
}
function musicSettings() {
  const source = state.localCount
    ? state.localCount + " local songs"
    : state.offline
      ? "6 offline instrumental clips"
      : state.cloudCount + " SoundCloud songs · Malayalam film mix";
  return (
    '<div class="musicSettings"><b>♫ ' +
    source +
    "</b>" +
    (tv
      ? "<p>" +
        (state.localCount
          ? "Clips favour the middle and avoid quiet gaps. Reselect files after a refresh."
          : "Some tracks are remixes or covers. You can also choose 4–100 files named after the songs. Files stay on this TV.") +
        '</p><label class="filePick">Choose local songs<input id="songFiles" type="file" accept="audio/*" multiple></label>' +
        (!state.offline ? btn("Use offline tunes", "offline") : "") +
        (state.localCount || state.offline
          ? btn("Use SoundCloud", "builtIn")
          : "")
      : "") +
    "</div>"
  );
}
function lobby() {
  if (tv && state.needsHost)
    return (
      '<div class="panel hostPair"><h2>Scan to host</h2><p>Host only · Scan with your phone and enter your name.</p><img alt="Host pairing QR" src="' +
      invite.qr +
      '"><p>The player QR will appear after you connect.</p></div>'
    );
  const { players, game } = state,
    [title, min, type, rules, max] = games[game];
  const available = state.visible.includes(game);
  const ready = available && players.length >= min;
  const paired = tv && state.controller >= 0;
  const list =
    '<div class="panel"><h2>' +
    players.length +
    " joined</h2>" +
    '<div class="roster">' +
    roster(true) +
    "</div>" +
    hint(
      !available
        ? "This game is hidden. The host can choose another game."
        : ready
          ? "Ready to play"
          : min - players.length + " more needed",
    ) +
    pairing() +
    (!tv && state.controlling
      ? btn("Show game on TV", "wake") + btn("Screensaver", "saver")
      : "") +
    (state.controlling
      ? (paired
          ? '<details id="tvControls"><summary>TV controls</summary>'
          : "") +
        btn("Start game →", "start", "", "go", !ready) +
        btn(
          state.auto ? "Auto play · On" : "Auto play · Off",
          "auto",
          "",
          state.auto ? "enabled" : "",
        ) +
        hint(
          state.auto
            ? "Timed turns · 5 rounds · automatic scoring"
            : "Host advances rounds. Timed quizzes still count down.",
        ) +
        adminControls() +
        '<p><select aria-label="Choose game" id="switch">' +
        (!available
          ? '<option disabled selected value="">Choose a visible game</option>'
          : "") +
        games
          .map(([name, , , , limit], i) =>
            !state.visible.includes(i)
              ? ""
              : '<option value="' +
                i +
                '" ' +
                (game === i ? "selected " : "") +
                (players.length > limit ? "disabled" : "") +
                ">" +
                esc(name) +
                "</option>",
          )
          .join("") +
        "</select></p>" +
        hint("Changing games resets the scores.") +
        btn("Reset scores", "reset") +
        btn("Close room", "close") +
        (paired ? "</details>" : "")
      : hint("Waiting for the host to start.")) +
    (game === 11 ? musicSettings() : "") +
    "</div>";
  if (!tv) return list + hint(rules);
  return (
    '<div class="split"><div class="panel"><h2>Scan to join</h2><img alt="Scan to join this game" src="' +
    invite.qr +
    '"><div class="code">' +
    esc(code) +
    '</div><a href="' +
    esc(invite.url) +
    '" target="_blank" rel="noopener" class="games-link">' +
    esc(invite.url) +
    "</a></div>" +
    list +
    "</div>" +
    hint(rules)
  );
}
let drawings = [],
  strokes = [];
function picture(data) {
  return (
    '<canvas width="600" height="400" data-image="' +
    (drawings.push(data) - 1) +
    '"></canvas>'
  );
}
function paint(canvas, paths) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 600, 400);
  ctx.strokeStyle = "#154030";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const line of paths) {
    ctx.beginPath();
    for (let i = 0; i < line.length; i += 2) ctx.lineTo(line[i], line[i + 1]);
    ctx.stroke();
  }
}
function pad(canvas) {
  strokes = [];
  let active = null;
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    const coord = (n, max) => Math.round(Math.max(0, Math.min(n, 1)) * max);
    if (
      active &&
      active.length < 1600 &&
      JSON.stringify(strokes).length < 85000
    ) {
      active.push(
        coord((e.clientX - rect.left) / rect.width, 600),
        coord((e.clientY - rect.top) / rect.height, 400),
      );
      paint(canvas, strokes);
    }
  }
  canvas.onpointerdown = (e) => {
    if (strokes.length >= 150) return;
    canvas.setPointerCapture(e.pointerId);
    active = [];
    strokes.push(active);
    point(e);
  };
  canvas.onpointermove = point;
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      () => (active = null);
}
function result() {
  const s = state;
  return (
    '<div class="panel results">' +
    ornament("trophy") +
    "<h2>" +
    esc(s.message) +
    "</h2>" +
    (s.link
      ? '<a target="_blank" rel="noopener" href="' +
        esc(s.link) +
        '">Listen on SoundCloud ↗</a>'
      : "") +
    (s.winners.length
      ? "<h3>" + s.winners.map(name).join(", ") + "</h3>"
      : "") +
    s.details.map(hint).join("") +
    (s.chains || [])
      .map(
        (chain) =>
          '<div class="chain">' +
          chain
            .map((x) => (typeof x === "string" ? esc(x) : picture(x)))
            .join(" → ") +
          "</div>",
      )
      .join("") +
    (s.auto && s.played >= 5 ? hint("Five rounds complete") : "") +
    (s.controlling
      ? go(s.played >= 5 && s.auto ? "Play again" : "Next round", "start") +
        (s.end ? btn("Stay on results", "hold") : "") +
        btn("Back to lobby", "lobby")
      : "") +
    roster() +
    "</div>"
  );
}
function card(x, i) {
  const [color, num] = x.split(" ");
  const hit = state.top.split(" ");
  const enabled =
    i != null &&
    state.turn === state.id &&
    (color === hit[0] || num === hit[1]);
  return (
    '<button class="card ' +
    color +
    '" ' +
    (enabled
      ? 'data-op="play" data-v="' + i + '"'
      : i == null
        ? 'tabindex="-1"'
        : "disabled") +
    ">" +
    num +
    "<small>" +
    color +
    "</small></button>"
  );
}

function play() {
  const s = state,
    { me, id, game: g, phase: f, sent } = s;
  const fields = s.fields;
  const wait = hint("Locked in. Watch the TV.");
  const next = s.controlling ? btn("Finish now", "next") : "";
  const meter = '<p id="progress">' + progress() + "</p>";
  const answer = (body) => (sent ? wait : body);
  switch (g) {
    case 0:
      return (
        "<h2>" +
        name(s.police) +
        " is Police</h2>" +
        hint("Who is the Kallan?") +
        (tv
          ? ""
          : privateCard(me.secret) +
            (id === s.police ? people("pick") : hint("Keep your role hidden.")))
      );
    case 1:
      return (
        "<h2>" +
        name(s.actor) +
        " is acting</h2>" +
        (id === s.actor
          ? privateCard(me.secret) +
            hint("Tap the first person to guess correctly.") +
            people("pick")
          : hint(
              s.players[s.actor].bot
                ? "Simulating a charades turn…"
                : "Call out the movie title!",
            )) +
        next
      );
    case 2:
      return (
        (s.situation ? "<h2>" + esc(s.prompt) + "</h2>" : hero(s.prompt)) +
        (s.singer == null
          ? hint(
              s.situation
                ? "Sing two lines from a song that fits."
                : "Sing two lines starting with this sound.",
            ) +
            (tv
              ? ""
              : s.missed.includes(id)
                ? hint("Wait for the next round.")
                : go("Buzz in", "buzz"))
          : "<h2>" +
            name(s.singer) +
            (s.players[s.singer].bot
              ? " · Simulated song</h2>"
              : " sings!</h2>") +
            (s.controlling ? go("Good song", "yes") + btn("Miss", "no") : ""))
      );
    case 3:
      return (
        (tv ? "" : privateCard(me.secret)) +
        (f === "clue"
          ? "<h2>Clue " +
            s.pass +
            " of 3</h2>" +
            hint("Go around the room. Give a hint without saying your word.") +
            (s.controlling
              ? go(s.pass === 3 ? "Open voting" : "Next clue", "next")
              : "")
          : "<h2>Who has a different word?</h2>" +
            (tv ? meter + next : answer(people("answer"))))
      );
    case 11:
      if (f === "loading")
        return (
          "<h2>Listen to the TV</h2>" +
          hint("Your choices will appear when playback starts.") +
          (s.offline ? hint("Playing the offline instrumental mix") : "") +
          (s.controlling ? btn("Skip song", "skipSong") : "")
        );
    // Both quizzes use the same private answer controls.
    case 4:
      return (
        "<h2>" +
        esc(s.prompt) +
        "</h2>" +
        (f === "listen"
          ? s.controlling
            ? go("Play song & start", "listen")
            : hint("Listen to the TV.")
          : (g === 11 && s.controlling
              ? btn("Replay clip", "replay") + btn("Skip song", "skipSong")
              : "") +
            (tv
              ? options(s.options) + meter + next
              : answer(options(s.options, "answer"))))
      );
    case 5:
      return (
        "<h2>" +
        esc(s.prompt) +
        "</h2>" +
        (f === "defend"
          ? hint(s.message) + next
          : tv
            ? meter + next
            : answer(people("answer")))
      );
    case 6:
      return (
        "<h2>" +
        (f === "draw" ? "Draw" : "Guess") +
        " · " +
        s.step +
        " / " +
        s.steps +
        "</h2>" +
        (tv
          ? meter + next
          : answer(
              f === "draw"
                ? privateCard(me.task) +
                    '<canvas id="pad" width="600" height="400"></canvas>' +
                    btn("Undo", "undo") +
                    go("Pass drawing", "sketch")
                : picture(me.task) +
                    '<form id="guess"><input aria-label="Your guess" maxlength="70" required placeholder="What do you see?"><button class="go">Pass guess</button></form>',
            ))
      );
    case 7:
      return (
        "<h2>" +
        name(s.turn) +
        " to play</h2>" +
        hint(
          "Finish on " +
            s.bonus.color +
            " or a " +
            s.bonus.digits.join(" or ") +
            " for +2 points.",
        ) +
        card(s.top) +
        hint(s.event || "Match the colour or number.") +
        (tv
          ? s.players
              .map((p, i) => hint(p.name + " · " + s.counts[i] + " cards"))
              .join("")
          : "<hr>" +
            me.hand.map(card).join("") +
            (s.turn === id
              ? "<p>" +
                (me.hand.length === 2
                  ? '<label><input type="checkbox" id="onnu"> Call ONNU! before playing</label>'
                  : "") +
                "</p>" +
                go("Draw & pass", "draw")
              : ""))
      );
    case 8:
      if (f === "review")
        return (
          hero(s.prompt) +
          hint(
            fields.join(" · ") + ". Host taps answers to reject or restore.",
          ) +
          s.sheet
            .map(
              (row, i) =>
                "<h3>" +
                name(i) +
                "</h3>" +
                row
                  .map((x, j) =>
                    btn(
                      x || "—",
                      "toggle",
                      4 * i + j,
                      s.valid[i][j] ? "" : "invalid",
                      !s.controlling || !x,
                    ),
                  )
                  .join(""),
            )
            .join("") +
          (s.controlling ? go("Score answers", "score") : "")
        );
      return (
        hero(s.prompt) +
        (tv
          ? hint(fields.join(" · ")) + meter + next
          : answer(
              '<form id="words">' +
                fields
                  .map(
                    (x) =>
                      '<input maxlength="40" placeholder="' +
                      x +
                      '" aria-label="' +
                      x +
                      '">',
                  )
                  .join("") +
                '<button class="go">Submit words</button></form>',
            ))
      );
    case 9:
      return (
        hero(s.called.at(-1) || "BINGO!") +
        hint("Bonus +2 · " + s.bonus.label) +
        (tv
          ? (s.controlling ? go("Call number", "call") : "") +
            hint(s.called.join(" · "))
          : hint(me.lines + " / 5 lines · " + me.targets + " / 3 bonus lines") +
            '<div class="board">' +
            me.board
              .map(
                (x, i) =>
                  '<b class="' +
                  (s.called.includes(x) ? "mark" : "") +
                  (s.bonusCells.includes(i) ? " targetCell" : "") +
                  '">' +
                  x +
                  "</b>",
              )
              .join("") +
            "</div>")
      );
    case 10: {
      const night = f === "night";
      return (
        "<h2>" +
        (night ? "Night " : "Day ") +
        s.night +
        "</h2>" +
        hint(s.event || "") +
        (tv
          ? hint(
              night
                ? "Check your phones in silence."
                : "Discuss, then vote on your phones.",
            ) +
            roster() +
            next
          : s.players[id].out
            ? hint("You’re out. Watch the game.")
            : privateCard(me.secret) +
              hint(me.intel || "") +
              answer(
                night && me.secret === "Villager"
                  ? hint("Wait for morning.")
                  : hint(
                      night
                        ? {
                            Mafia: "Choose a victim",
                            Healer: "Protect someone",
                            Detective: "Investigate someone",
                          }[me.secret]
                        : "Vote someone out",
                    ) + people("answer", night && me.secret === "Healer"),
              ))
      );
    }
  }
}
function remoteActions(s) {
  if (!s.controlling || tv) return "";
  if (s.game === 9) return btn("Call number", "call");
  if (
    ["vote", "quiz", "draw", "guess", "night", "day", "words"].includes(s.phase)
  )
    return btn("Finish now", "next");
  return "";
}
function render() {
  const s = state,
    g = s.game;
  const expanded = $("#tvControls")?.open;
  drawings = [];
  root.classList.toggle("phone", !tv);
  root.classList.toggle("hosting", tv && s.phase === "lobby");
  const lobbyOpen = s.phase === "lobby";
  const body = lobbyOpen
    ? lobby()
    : s.phase === "rules"
      ? rulesPage(s)
      : s.phase === "result"
        ? result()
        : '<div class="panel">' +
          (s.story ? '<div class="story">' + esc(s.story) + "</div>" : "") +
          play() +
          "</div>" +
          (s.controlling
            ? '<div class="controls">' +
              remoteActions(s) +
              btn("End round", "lobby") +
              "</div>"
            : "");
  root.innerHTML =
    '<div class="art"></div><h1>' +
    esc(games[g][0]) +
    '</h1><div class="tag">' +
    (tv
      ? s.needsHost
        ? "Waiting for host"
        : "Room " + esc(code)
      : name(s.id) + " · " + s.players[s.id].score + " pts") +
    (lobbyOpen || s.phase === "rules" ? "" : " · Round " + s.round) +
    "</div>" +
    (s.end
      ? '<div class="clock">' +
        ornament("alarm") +
        '<span id="timer"></span></div>'
      : "") +
    body;
  $(".art").style.backgroundPosition =
    (g % 3) * 50 + "% " + (Math.floor(g / 3) * 100) / 3 + "%";
  root
    .querySelectorAll("[data-image]")
    .forEach((c) => paint(c, drawings[c.dataset.image]));

  if (expanded && $("#tvControls")) $("#tvControls").open = true;
  if ($("#pad")) pad($("#pad"));
  tick();
}
function tick() {
  const timer = $("#timer");
  if (!timer) return;
  const sec = Math.max(0, Math.ceil((state.end - Date.now() - offset) / 1000));
  const label =
    state.phase === "result"
      ? "Next round"
      : state.phase === "listen"
        ? "Song starts"
        : state.phase === "loading"
          ? "Playback timeout"
          : state.phase === "review"
            ? "Scoring"
            : state.game === 9
              ? "Next number"
              : state.game === 7
                ? "Draw & pass"
                : state.phase === "clue"
                  ? "Next step"
                  : "Time left";
  timer.textContent = label + " · " + sec + "s";
  timer.parentElement.classList.toggle("urgent", sec <= 5);
}
root.onchange = (e) => {
  if (e.target.id === "songFiles" && e.target.files.length)
    musicDeck.select(e.target.files);
  if (e.target.id === "switch") send("game", Number(e.target.value));
};
root.onclick = async (e) => {
  const b = e.target.closest("[data-op]");
  if (!b || (busy && busy !== "poll")) return;
  let { op, v } = b.dataset;
  if (
    op === "release" &&
    !confirm(
      "Hand over the host controls? A new host QR will appear on the TV.",
    )
  )
    return;
  if (op === "admin") {
    $("#loginError").textContent = "";
    $("#admin").showModal();
    return;
  }
  if (
    op === "logout" &&
    state.players.some((p) => p.bot) &&
    !confirm("Sign out and remove all AI players?")
  )
    return;
  if (
    ["close", "remove", "reset", "lobby"].includes(op) &&
    !confirm(b.textContent + "?")
  )
    return;
  if (op === "undo") {
    strokes.pop();
    return paint($("#pad"), strokes);
  }
  if (op === "sketch") return send("answer", strokes);
  if (op === "play" && $("#onnu")?.checked) op = "onnu";
  if (op === "offline") return send("playlist", "offline");
  if (op === "builtIn") return send("playlist", []);
  send(op, Number(v));
};
$("#login").onsubmit = (e) => {
  e.preventDefault();
  send("login", $("#pin").value);
  $("#pin").value = "";
};
$("#cancel").onclick = () => $("#admin").close();
$("#admin").onclose = () => $("#login").reset();
root.onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    values = Array.from(form.querySelectorAll("input"), (x) => x.value.trim());
  if (form.id === "join") {
    if (!pair) code = form.elements.code.value;
    await send(pair ? "hostJoin" : "join", form.elements.nickname.value.trim());
    return;
  }
  send("answer", form.id === "guess" ? values[0] : values);
};
setInterval(tick, 200);
setInterval(() => {
  if (key && !busy && !stopped && (!tv || invite)) send("poll");
}, 650);
init();
