const find = (selector) => document.querySelector(selector);
const dialog = find("dialog");
const size = find("select");
size.add(new Option("All group sizes", ""));
for (let n = 2; n <= 50; n++) size.add(new Option(n + " players", n));

function showGame(card) {
  const name = card.querySelector("strong").textContent;
  find("#title").textContent = name;

  find("#limits").textContent = card.querySelector("small").textContent;
  find("#rules").textContent = games[card.value][3];
  find("dialog .art").style.backgroundPosition =
    card.querySelector(".art").style.backgroundPosition;
  find("#host").href = "/room.html?host=" + card.value;
  dialog.showModal();
}

const cards = games.map(([name, min, type, rules, max = 20], i) => {
  const card = document.createElement("button");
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
    card.hidden = !!n && (n < min || n > max);
  });
  const count = cards.filter((card) => !card.hidden).length;
  find("h2").textContent = count === 1 ? "1 game" : count + " games";
}
size.onchange = filterGames;
filterGames();
find("#random").onclick = () => {
  const eligible = cards.filter((card) => !card.hidden);
  showGame(eligible[Math.floor(Math.random() * eligible.length)]);
};
find(".close").onclick = () => dialog.close();
lucide.createIcons();
