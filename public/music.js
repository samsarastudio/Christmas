const musicDeck = (() => {
  const box = document.getElementById("deck");
  const info = document.getElementById("trackStatus");
  const local = new Map(),
    clips = new Map();
  let preparing = false;
  let widget,
    frame,
    api,
    source,
    serial = 0,
    current,
    lastCue,
    stopTimer,
    bootTimer;
  function message(line) {
    info.textContent = line;
  }
  function download(id) {
    if (!clips.has(id))
      clips.set(
        id,
        fetch("/tunes/" + id + ".mp3")
          .then((res) => {
            if (!res.ok) throw Error("Missing clip");
            return res.blob();
          })
          .catch(() => {
            clips.delete(id);
            return null;
          }),
      );
    return clips.get(id);
  }
  function clear() {
    serial++;
    preparing = false;
    clearTimeout(stopTimer);
    clearTimeout(bootTimer);
    frame?.remove();
    frame = widget = null;
    if (source) {
      source.pause();
      URL.revokeObjectURL(source.src);
      source = null;
    }
  }
  function ended(id) {
    if (id !== serial) return;
    clear();
    message("Clip complete · Choose on your phone");
  }
  function fail(id) {
    if (id !== serial) return;
    clear();
    message(
      "Clip unavailable. Retry, skip, or use local songs in the TV lobby.",
    );
  }
  function started(id) {
    if (id !== serial) return;
    clearTimeout(bootTimer);
    message("Now playing · 10 seconds");
    if (state.phase === "loading") send("playing");
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => ended(id), 10000);
  }
  function loadWidget() {
    if (window.SC?.Widget) return Promise.resolve();
    if (!api)
      api = new Promise((resolve, reject) => {
        const js = document.createElement("script");
        js.src = "https://w.soundcloud.com/player/api.js";
        js.onload = resolve;
        js.onerror = () => {
          api = null;
          reject();
        };
        document.head.append(js);
      });
    return api;
  }
  async function stream(id) {
    let began = false;
    function unavailable() {
      if (id !== serial || began) return;
      clear();
      message("Trying another clip…");
      if (state.phase === "loading") send("unavailable");
      else message("Replay unavailable.");
    }
    bootTimer = setTimeout(unavailable, 12000);
    message("Loading SoundCloud · Tap Play if needed");
    try {
      await loadWidget();
      if (id !== serial) return;
      frame = document.createElement("iframe");
      frame.hidden = true;
      frame.title = "SoundCloud quiz audio";
      frame.allow = "autoplay";
      frame.src =
        "https://w.soundcloud.com/player/?url=" +
        encodeURIComponent("https://api.soundcloud.com/tracks/" + current.id);
      box.append(frame);
      const w = (widget = SC.Widget(frame));
      w.bind("ready", () => {
        if (id === serial) w.play();
      });
      w.bind("error", unavailable);
      w.bind("finish", () => (began ? ended(id) : unavailable()));
      w.bind("playProgress", (e) => {
        if (id !== serial || began || e.currentPosition < 140) return;
        began = true;
        started(id);
        message("SoundCloud · Now playing · 10 seconds");
      });
    } catch {
      unavailable();
    }
  }
  async function retry() {
    if (!current) return;
    clear();
    const id = serial;
    if (current.id) return stream(id);
    message("Loading song…");
    bootTimer = setTimeout(() => {
      if (id === serial)
        message("Tap Play on the TV if needed, or try another song.");
    }, 5500);
    {
      const file = current.local
        ? local.get(current.local)
        : await download(current.tune);
      if (id !== serial) return;
      if (!file) {
        fail(id);
        return;
      }
      const custom = !!current.local;
      preparing = true;
      if (custom) {
        clearTimeout(bootTimer);
        message("Finding a clear section…");
      }
      const cue = custom ? await localCue(file) : 0;
      if (id !== serial) return;
      const song = (source = new Audio());
      let began = false;
      function play() {
        if (id !== serial) return;
        preparing = false;
        song.play().catch(() => {
          if (id === serial) message("Tap Play on this TV to allow audio.");
        });
      }
      song.onerror = () => fail(id);
      song.onloadedmetadata = () => {
        if (id !== serial) return;
        const last = Number.isFinite(song.duration)
          ? Math.max(0, song.duration - 10)
          : 0;
        const start = Math.min(cue ?? last * 0.45, last);
        if (start > 0) {
          song.onseeked = () => {
            song.onseeked = null;
            play();
          };
          song.currentTime = start;
        } else play();
      };
      song.onplaying = () => {
        if (!began) {
          began = true;
          started(id);
        }
      };
      song.onended = () => ended(id);
      song.preload = "auto";
      song.src = URL.createObjectURL(file);
    }
  }
  box.querySelector("button").onclick = () => {
    if (preparing) return;
    if (widget) widget.play();
    else if (source) source.play().catch(() => retry());
    else retry();
  };
  box.querySelector("[data-retry]").onclick = retry;
  function update(s) {
    if (tv && s.game === 11 && !s.localCount)
      for (let i = 0; i < 6; i++) download(i);
    const active = tv && s.game === 11 && ["loading", "quiz"].includes(s.phase);
    box.hidden = !active;
    if (!active) {
      if (current) clear();
      lastCue = current = null;
      return;
    }
    const cue = JSON.stringify([s.round, s.sound, s.replay]);
    if (lastCue === cue) return;
    lastCue = cue;
    current = s.sound;
    retry();
  }
  async function select(files) {
    const tracks = Array.from(files, (f) => [
      f.name.replace(/\.[^.]+$/, "").trim(),
      f,
    ]);
    const titles = tracks.map(([name]) => name);
    if (
      titles.length < 4 ||
      titles.length > 100 ||
      titles.some((n) => !n || n.length > 100) ||
      new Set(titles.map((n) => n.toLowerCase())).size !== titles.length
    ) {
      notice("Select 4–100 audio files with unique song titles.");
      return;
    }
    local.clear();
    for (const [title, file] of tracks) local.set(title, file);
    await send("playlist", titles);
  }
  return { update, select };
})();
