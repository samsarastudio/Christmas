const find = (selector) => document.querySelector(selector);
const dialog = find("dialog");
const size = find("select");
size.add(new Option("All group sizes", ""));
for (let n = 2; n <= 50; n++) size.add(new Option(n + " players", n));

let selectedId;
function showGame(card) {
  selectedId = Number(card.value);
  const name = card.querySelector("strong").textContent;
  find("#title").textContent = name;

  find("#limits").textContent = card.querySelector("small").textContent;
  find("#rules").textContent = games[card.value][3];
  find("dialog .art").style.backgroundPosition =
    card.querySelector(".art").style.backgroundPosition;
  find("#host").href = "/room.html?host=" + card.value;
  dialog.showModal();
}

let visible = [];
const cards = games.map(([name, min, type, rules, max = 20], i) => {
  const card = document.createElement("button");
  card.hidden = true;
  card.value = i;
  card.innerHTML = `<span class="art"></span><span class="info"><small>${type} · ${min}–${max} players</small><strong>${name}</strong></span><i data-lucide="chevron-right"></i>`;
  card.querySelector(".art").style.backgroundPosition =
    (i % 3) * 50 + "% " + (Math.floor(i / 3) * 100) / 3 + "%";
  card.onclick = () => showGame(card);
  find("#cards").append(card);
  return card;
});

function filterGames() {
  const n = Number(size.value);
  cards.forEach((card, i) => {
    const [, min, , , max = 20] = games[i];
    card.hidden = !visible.includes(i) || (!!n && (n < min || n > max));
  });
  const count = cards.filter((card) => !card.hidden).length;
  find("#random").disabled = !count;
  find("#empty").hidden = !!count;
  find("#empty").textContent = visible.length
    ? "No games match this group size. Try another size."
    : "No games are showing right now.";
  if (dialog.open && !visible.includes(selectedId)) dialog.close();
  find("h2").textContent = count === 1 ? "1 game" : count + " games";
}
size.onchange = filterGames;
let loading = false;
async function refresh() {
  if (loading || document.hidden) return;
  loading = true;
  try {
    const response = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "visibleGames" }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.visible)) throw Error();
    visible = data.visible;
    filterGames();
  } catch {
    find("#empty").hidden = false;
    find("#empty").textContent = "Could not refresh games. Retrying…";
  } finally {
    loading = false;
  }
}
refresh();
window.addEventListener("pageshow", refresh);
document.addEventListener("visibilitychange", refresh);
setInterval(refresh, 10000);
find("#random").onclick = () => {
  const eligible = cards.filter((card) => !card.hidden);
  showGame(eligible[Math.floor(Math.random() * eligible.length)]);
};
find(".close").onclick = () => dialog.close();
lucide.createIcons();
