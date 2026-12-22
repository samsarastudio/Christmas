const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const failed = [];
  async function page() {
    const p = await browser.newPage();
    await p.route("http://localhost:9017/", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<script src="https://w.soundcloud.com/player/api.js"></script><button>go</button>',
      }),
    );
    await p.goto("http://localhost:9017/");
    await p.click("button");
    return p;
  }
  function check({ url }) {
    return new Promise((done) => {
      const f = document.createElement("iframe");
      f.hidden = true;
      f.allow = "autoplay";
      f.src =
        "https://w.soundcloud.com/player/?url=" +
        encodeURIComponent(url) +
        "&auto_play=false";
      document.body.append(f);
      const w = SC.Widget(f);
      let track;
      const finish = (x) => {
        clearTimeout(timer);
        f.remove();
        done(x);
      };
      const timer = setTimeout(() => finish(null), 23000);
      w.bind("ready", () => {
        w.getCurrentSound((x) => {
          track = [x.title, x.permalink_url, x.id, x.duration];
          w.play();
        });
      });
      w.bind("playProgress", (e) => {
        if (track && e.currentPosition > 10000) {
          w.pause();
          finish(track);
        }
      });
      w.bind("error", () => finish(null));
    });
  }
  const q = require("../songs.json").slice();
  await Promise.all(
    Array.from({ length: 7 }, async () => {
      const tab = await page();
      while (q.length) {
        const song = q.shift(),
          url = "https://api.soundcloud.com/tracks/" + song.id;
        const result = await tab.evaluate(check, { url });
        if (result?.[2] !== song.id) failed.push(song.name);
        console.log(result?.[2] === song.id ? "PASS" : "FAIL", song.name);
      }
    }),
  );
  await browser.close();
  if (failed.length) {
    console.error("Failed tracks", failed);
    process.exitCode = 1;
  }
})();
