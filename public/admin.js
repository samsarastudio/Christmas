const $ = (s) => document.querySelector(s);
const editor = $("#editor");
let previous = [],
  busy = false;
const checks = games.map(([title, min, type, , max], id) => {
  const label = document.createElement("label");
  label.innerHTML =
    '<span class="art"></span><span><strong></strong><small></small></span><input type="checkbox" role="switch">';
  label.querySelector(".art").style.backgroundPosition =
    (id % 3) * 50 + "% " + (Math.floor(id / 3) * 100) / 3 + "%";
  label.querySelector("strong").textContent = title;
  label.querySelector("small").textContent =
    type + " · " + min + "–" + max + " players";
  const input = label.querySelector("input");
  input.setAttribute("aria-label", title);
  $("#choices").append(label);
  return input;
});
function selected() {
  return checks.flatMap((c, i) => (c.checked ? [i] : []));
}
function refresh(message) {
  const ids = selected();
  const changed = JSON.stringify(ids) !== JSON.stringify(previous);
  $("#count").textContent = ids.length + " of " + checks.length + " visible";
  $("#notice").textContent =
    message ||
    (changed
      ? ids.length
        ? "Unsaved changes"
        : "Saving will hide every game."
      : "No pending changes");
  $("#save").disabled = $("#reset").disabled = !changed || busy;
  $("#all").disabled = busy || ids.length === checks.length;
  $("#none").disabled = busy || !ids.length;
  checks.forEach((c) => (c.disabled = busy));
}
function select(ids, message) {
  checks.forEach((c, i) => (c.checked = ids.includes(i)));
  refresh(message);
}
async function settings(action, visible) {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, visible, previous }),
  });
  const data = await res.json();
  if (res.status === 401) lock();
  if (!res.ok) throw Error(data.error);
  return data.visible;
}
function lock() {
  editor.hidden = $("#logout").hidden = true;
  $("#access").hidden = false;
  $("#intro").textContent =
    "Use your Secret Santa host login to manage the games everyone sees.";
}
async function openEditor() {
  $("#login").disabled = true;
  $("#error").textContent = "";
  try {
    if (!(await hostLogin())) return;
    previous = await settings("visibleGames");
    select(previous);
    $("#access").hidden = true;
    $("#intro").textContent =
      "Choose which games appear on the games page and in room menus. Games already in progress can finish.";
    editor.hidden = $("#logout").hidden = false;
  } catch (e) {
    $("#error").textContent = e.message;
  } finally {
    $("#login").disabled = false;
  }
}
$("#login").onclick = openEditor;
$("#logout").onclick = async () => {
  try {
    await hostSession("logout");
    lock();
  } catch (e) {
    refresh(e.message);
  }
};
$("#all").onclick = () => select(games.map((_, i) => i));
$("#none").onclick = () => select([]);
$("#reset").onclick = () => select(previous);
editor.onchange = () => refresh();
editor.onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  busy = true;
  refresh("Saving…");
  let message;
  try {
    previous = await settings("saveGames", selected());
    message = "Saved. The game list is updated.";
  } catch (e) {
    message = e.message;
    $("#error").textContent = message;
  } finally {
    busy = false;
    refresh(message);
  }
};
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    lock();
    openEditor();
  }
});
openEditor();
