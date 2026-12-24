const fs = require("node:fs");
const path = require("node:path");
const games = require("./public/catalog");
const file = path.join(process.env.DATA_DIR || "data", "game-visibility.json");
function validate(ids) {
  if (
    !Array.isArray(ids) ||
    ids.length > games.length ||
    new Set(ids).size !== ids.length ||
    !ids.every((i) => Number.isInteger(i) && i >= 0 && i < games.length)
  )
    throw Error("Invalid game selection.");
  return ids.slice().sort((a, b) => a - b);
}
let visible = fs.existsSync(file)
  ? validate(JSON.parse(fs.readFileSync(file, "utf8")))
  : games.map((_, i) => i);
function save(ids, previous) {
  const next = validate(ids);
  if (JSON.stringify(previous) !== JSON.stringify(visible))
    throw Error("Another host changed the list. Reload to see their changes.");
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(next));
  fs.renameSync(tmp, file);
  visible = next;
}
module.exports = {
  get visible() {
    return visible;
  },
  save,
};
