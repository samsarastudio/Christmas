const tvScreen = (() => {
  const saver = document.querySelector("#saver"),
    full = document.querySelector("#fullscreen"),
    show = document.querySelector("#showSaver"),
    source = document.querySelector("#saverSource"),
    file = document.querySelector("#localVideo"),
    local = saver.querySelector("video"),
    yt = saver.querySelector(".youtube");
  let idle,
    timeout,
    player,
    api,
    epoch = 0,
    previous,
    localUrl;
  function loadAPI() {
    if (window.YT?.Player) return Promise.resolve();
    if (!api)
      api = new Promise((resolve, reject) => {
        window.onYouTubeIframeAPIReady = resolve;
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.onerror = () => {
          api = null;
          reject();
        };
        document.head.append(script);
      });
    return api;
  }
  function fallback() {
    epoch++;
    clearTimeout(timeout);
    local.pause();
    local.hidden = true;
    yt.hidden = true;
    player?.destroy();
    player = null;
    yt.replaceChildren();
  }
  async function youtube() {
    const id = epoch;
    timeout = setTimeout(() => {
      if (id === epoch) fallback();
    }, 15000);
    try {
      await loadAPI();
      if (id !== epoch) return;
      const mount = document.createElement("div");
      yt.append(mount);
      const videoId = "JPLIFfltJcM";
      player = new YT.Player(mount, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          origin: location.origin,
          playsinline: 1,
          controls: 0,
          disablekb: 1,
          loop: 1,
          playlist: videoId,
          rel: 0,
        },
        events: {
          onReady: (e) => {
            if (id === epoch) {
              e.target.mute();
              e.target.playVideo();
            }
          },
          onStateChange: (e) => {
            if (id !== epoch) return;
            if (e.data === YT.PlayerState.PLAYING) {
              clearTimeout(timeout);
              yt.hidden = false;
            }
            if (e.data === YT.PlayerState.BUFFERING) {
              clearTimeout(timeout);
              timeout = setTimeout(() => {
                if (id === epoch) fallback();
              }, 15000);
            }
          },
          onError: () => {
            if (id === epoch) fallback();
          },
        },
      });
    } catch {
      if (id === epoch) fallback();
    }
  }
  function sleep() {
    if (
      !tv ||
      stopped ||
      state?.phase !== "lobby" ||
      !saver.hidden ||
      document.querySelector("dialog[open]")
    )
      return;
    clearTimeout(idle);
    document.documentElement.classList.add("showingSaver");
    saver.hidden = false;
    saver.focus({ preventScroll: true });
    if (source.value === "youtube") youtube();
    if (source.value === "local" && localUrl) {
      local.hidden = false;
      local.muted = true;
      local.play().catch(() => {
        local.hidden = true;
      });
    }
  }
  function arm() {
    clearTimeout(idle);
    if (tv && state?.phase === "lobby" && saver.hidden && !stopped)
      idle = setTimeout(sleep, 60000);
  }
  function hide() {
    if (!saver.hidden) {
      fallback();
      saver.hidden = true;
      document.documentElement.classList.remove("showingSaver");
    }
    arm();
  }
  function wake() {
    hide();
    if (state?.saver) send("wake");
  }
  function stop() {
    clearTimeout(idle);
    saver.hidden = true;
    document.documentElement.classList.remove("showingSaver");
    fallback();
    full.hidden = show.hidden = source.hidden = true;
  }
  function update(s) {
    if (!tv) return;
    full.hidden = false;
    show.hidden = source.hidden = s.phase !== "lobby";
    if (
      s.phase !== "lobby" ||
      s.screen !== previous?.screen ||
      s.players.length !== previous?.players
    ) {
      if (s.saver && s.phase === "lobby" && s.screen !== previous?.screen)
        sleep();
      else hide();
    }
    previous = { screen: s.screen, players: s.players.length };
  }
  const isFull = () =>
    document.fullscreenElement || document.webkitFullscreenElement;
  async function toggleFull() {
    try {
      const root = document.documentElement;
      if (isFull())
        await (document.exitFullscreen || document.webkitExitFullscreen).call(
          document,
        );
      else
        await (root.requestFullscreen || root.webkitRequestFullscreen).call(
          root,
        );
    } catch {
      notice("Full screen unavailable. Try the TV browser menu.");
    }
  }
  full.onclick = toggleFull;
  function syncFull() {
    full.textContent = isFull() ? "Exit full screen" : "Full screen";
  }
  document.addEventListener("fullscreenchange", syncFull);
  document.addEventListener("webkitfullscreenchange", syncFull);
  function showFromTV() {
    if (!isFull()) toggleFull();
    sleep();
  }
  show.onclick = showFromTV;
  saver.onclick = wake;
  document.addEventListener("keydown", (e) => {
    if (!saver.hidden && ["Enter", " ", "Escape"].includes(e.key)) {
      e.preventDefault();
      wake();
    } else arm();
  });
  document.addEventListener("pointerdown", arm);
  source.onchange = () => {
    if (source.value === "local") file.click();
    else localStorage.setItem("merrySaver", source.value);
  };
  file.oncancel = () => {
    if (!localUrl) source.value = "youtube";
  };
  file.onchange = () => {
    const chosen = file.files[0];
    if (!chosen) return;
    if (localUrl) URL.revokeObjectURL(localUrl);
    localUrl = URL.createObjectURL(chosen);
    local.src = localUrl;
    showFromTV();
  };
  if (localStorage.getItem("merrySaver") === "scene") source.value = "scene";
  return { update, stop };
})();
