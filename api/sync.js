import { get, put } from "@vercel/blob";
import {
  randomBytes,
  createHash,
  createHmac,
  timingSafeEqual,
  scryptSync,
} from "node:crypto";
import { act, tick, DAY } from "../ledger.js";

// Only the deployment's one-time activation code can initialize a family.
// The digest is a build setting. The code never ships with the app.
const activationHash = process.env.SYNC_SETUP_SHA256;
const path = "family-v1.json";
const origin = "https://hebot123.github.io";
const sign = (key, message) =>
  createHmac("sha256", key).update(message).digest("hex");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const equal = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
const random = () => randomBytes(32).toString("hex");
function issue(key, role, expires) {
  const message = role + "." + expires + "." + random();
  return message + "." + sign(key, message);
}
function valid(key, token, role, now) {
  if (typeof token !== "string") return false;
  const [scope, end, nonce, mac, ...extra] = token.split(".");
  return (
    !extra.length &&
    scope === role &&
    Number(end) > now &&
    equal(mac, sign(key, [scope, end, nonce].join(".")))
  );
}
const attempts = new Map();
function rateLimit(req, now) {
  const ip = req.headers["x-real-ip"] || req.socket?.remoteAddress;
  const recent = (attempts.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 8) return false;
  attempts.set(ip, [...recent, now]);
  return true;
}
export default async function sync(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "7200");
  const fail = (status, error) => res.status(status).json({ error });
  if (req.headers.origin !== origin)
    return fail(403, "Open Sophieville on GitHub Pages.");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return fail(405, "Use the app.");
  try {
    const a = req.body,
      now = Date.now(),
      type = a?.type;
    const boot = type === "enableSync",
      login = type === "joinSync" || type === "login",
      unlock = type === "unlock";
    if (!type || !/^[a-f0-9-]{36}$/.test(a.id))
      return fail(400, "Invalid action.");
    if (
      boot &&
      (!activationHash || !equal(hash(String(a.code).trim()), activationHash))
    )
      return fail(403, "Check your activation code.");
    if ((login || unlock || boot) && !rateLimit(req, now))
      return fail(429, "Wait a minute before trying again.");
    if (!(boot || login || a.session)) return fail(401, "Sign in again.");
    const file = await get(path, { access: "private", useCache: false });
    if (boot && file)
      return fail(409, "Sync is already active. Choose Join synced town.");
    if (!boot && !file)
      return fail(404, "Enable sync on the first device first.");
    let record;
    if (boot) {
      const s = a.town;
      if (
        !s ||
        !Number.isSafeInteger(s.wallet) ||
        s.wallet < 0 ||
        !Number.isSafeInteger(s.rev) ||
        s.events.reduce((v, e) => v + e.delta, 0) !== s.wallet ||
        !/^20\d\d-\d\d-\d\d$/.test(s.next) ||
        !Number.isFinite(Date.parse(s.next)) ||
        typeof a.pass !== "string" ||
        a.pass.length < 8 ||
        a.pass.length > 128
      )
        return fail(400, "Check the ledger and password.");
      const salt = random();
      record = {
        s,
        salt,
        secret: random(),
        digest: scryptSync(a.pass, salt, 32).toString("hex"),
      };
    } else record = await new Response(file.stream).json();
    const { s, secret } = record;
    if (!boot && !login && !valid(secret, a.session, "device", now))
      return fail(401, "Please sign in again.");
    if (login || unlock) {
      if (
        typeof a.pass !== "string" ||
        a.pass.length > 128 ||
        !equal(
          scryptSync(a.pass, record.salt, 32).toString("hex"),
          record.digest,
        )
      )
        return fail(403, "Check your parent password.");
    }
    const session =
      boot || login ? issue(secret, "device", now + 90 * DAY) : a.session;
    const scope = "admin-" + hash(session);
    const admin = unlock
      ? issue(secret, scope, now + 600000)
      : type !== "lock" && valid(secret, a.admin, scope, now)
        ? a.admin
        : null;
    const before = s.notices.length;
    tick(s, now);
    const advanced = s.notices.length !== before;
    const write =
      !boot && !login && !unlock && type !== "state" && type !== "lock";
    if (write) {
      if (a.rev !== s.rev || a.fromPractice)
        return fail(
          409,
          "Another device made a change. Sync now and check before trying again.",
        );
      try {
        act(s, a, now, !!admin);
      } catch (e) {
        return fail(400, e.message);
      }
    }
    if (write || advanced) s.rev++;
    if (boot || write || advanced) {
      await put(path, JSON.stringify(record), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
        ...(file ? { ifMatch: file.blob.etag } : { allowOverwrite: false }),
      });
    }
    return res.json({
      s,
      now,
      session,
      admin,
      parent: !!admin,
      demo: false,
      cloud: true,
    });
  } catch (e) {
    if (
      e.name === "BlobPreconditionFailedError" ||
      e.name === "BlobAlreadyExistsError"
    )
      return fail(
        409,
        "Another device updated the ledger. Sync now and try again.",
      );
    console.error("Sync error", e.name);
    return fail(
      503,
      "Sync unavailable. Check your connection and sync again before retrying.",
    );
  }
}
