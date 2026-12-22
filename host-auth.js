const { randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");
const fs = require("node:fs");
const path = (process.env.DATA_DIR || "data") + "/host-hash";
const derive = (password, salt) => scryptSync(password, salt, 64);
function readCredential() {
  if (process.env.HOST_PASSWORD) {
    const salt = randomBytes(16).toString("hex");
    return [salt, derive(process.env.HOST_PASSWORD, salt)];
  }
  if (!fs.existsSync(path)) return [];
  const [salt, hash] = fs.readFileSync(path, "utf8").trim().split(":");
  return [salt, Buffer.from(hash, "hex")];
}
const [salt, hash] = readCredential();
const sessions = new Map(),
  attempts = new Map();
const lifetime = 8 * 60 * 60;
const sessionId = (req) =>
  req.headers.cookie?.match(/(?:^|;\s*)merryHost=([a-f0-9]{64})(?:;|$)/)?.[1];
function authenticated(req) {
  const key = sessionId(req);
  return !!key && sessions.get(key) > Date.now();
}
function requireHost(req) {
  if (!authenticated(req))
    throw Object.assign(Error("Host login required."), { status: 401 });
}
function hostSession(req, res, b) {
  const key = sessionId(req);
  const secure =
    req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
  function cookie(value, age) {
    res.setHeader(
      "Set-Cookie",
      "merryHost=" +
        value +
        "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
        age +
        (secure ? "; Secure" : ""),
    );
  }
  if (b.action === "status") return { signedIn: authenticated(req) };
  if (b.action === "logout") {
    sessions.delete(key);
    cookie("", 0);
    return { signedIn: false };
  }
  if (
    b.action !== "login" ||
    typeof b.password !== "string" ||
    b.password.length > 256
  )
    throw Error("Invalid login request.");
  if (!hash) throw Error("The server needs a host password configured.");
  const ip = req.socket.remoteAddress,
    now = Date.now();
  for (const [id, until] of sessions) if (until <= now) sessions.delete(id);
  for (const [id, bucket] of attempts)
    if (bucket.until <= now) attempts.delete(id);
  const bucket = attempts.get(ip) || { count: 0, until: now + 300000 };
  if (bucket.count >= 6)
    throw Error("Too many tries. Please wait five minutes.");
  if (!timingSafeEqual(hash, derive(b.password, salt))) {
    bucket.count++;
    attempts.set(ip, bucket);
    throw Error("Incorrect host password.");
  }
  attempts.delete(ip);
  sessions.delete(key);
  const session = randomBytes(32).toString("hex");
  sessions.set(session, now + lifetime * 1000);
  cookie(session, lifetime);
  return { signedIn: true };
}
module.exports = { requireHost, hostSession };
