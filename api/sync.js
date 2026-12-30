import { weeklyView, updateWeekly } from "../weekly.js";
import { DateTime } from "luxon";
import { guild } from "../guild.js";
import { get, put } from "@vercel/blob";
import {
  randomBytes,
  createHash,
  createHmac,
  timingSafeEqual,
  scryptSync,
} from "node:crypto";
import { tick, DAY } from "../ledger.js";

// The deployment code is reserved for the legacy home account.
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
    return fail(403, "Open Rising Heroes on GitHub Pages.");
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
    if (type === "enroll")
      return fail(
        400,
        "Refresh the app to create your own sync account first.",
      );
    const register = type === "registerSync",
      boot = type === "enableSync" || register,
      login = type === "joinSync" || type === "login",
      unlock = type === "unlock";
    if (!type || !/^[a-f0-9-]{36}$/.test(a.id))
      return fail(400, "Invalid action.");
    if (
      boot &&
      !register &&
      (!activationHash || !equal(hash(String(a.code).trim()), activationHash))
    )
      return fail(403, "Check your activation code.");
    if ((login || unlock || boot) && !rateLimit(req, now))
      return fail(429, "Wait a minute before trying again.");
    if (!(boot || login || a.session)) return fail(401, "Sign in again.");
    const file = await get(path, {
      access: "private",
      useCache: false,
      headers: { "Accept-Encoding": "identity" },
    });
    if (boot && !register && file)
      return fail(409, "Sync is already active. Choose Join synced town.");
    if (!boot && !file)
      return fail(404, "Enable sync on the first device first.");
    let root = file ? await new Response(file.stream).json() : null;
    let familyId = String(a.familyId || "home").trim() || "home";
    let record;
    if (boot) {
      const s = a.town;
      if (
        !s ||
        !Array.isArray(s.events) ||
        !Array.isArray(s.notices) ||
        !Array.isArray(s.badges) ||
        !s.badges.every((b) => typeof b === "string") ||
        !Array.isArray(s.jobs) ||
        s.jobs.some((j) => !j) ||
        (s.showcase && !Array.isArray(s.showcase)) ||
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
      if (register && a.townName !== undefined) s.townName = a.townName;
      delete s.sharedProfile;
      delete s.fight;
      if (JSON.stringify(s).length > 200000)
        return fail(400, "Family ledger too large for the shared circle.");
      const salt = random();
      record = {
        s,
        salt,
        secret: random(),
        digest: scryptSync(a.pass, salt, 32).toString("hex"),
      };
      if (register) {
        try {
          root ??= {};
          familyId = guild(root).register(record);
        } catch (e) {
          return fail(400, e.message);
        }
      } else {
        root = record;
        familyId = "home";
      }
    } else {
      try {
        const circle = guild(root);
        if (login) familyId = circle.resolve(familyId);
        record = circle.get(familyId);
        if (!record.s) throw Error("No founding account");
      } catch {
        return fail(
          403,
          "Check your town name or Family ID and parent password.",
        );
      }
    }
    const group = guild(root);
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
        return fail(
          403,
          login
            ? "Check your town name or Family ID and parent password."
            : "Check your parent password.",
        );
    }
    const session =
      boot || login ? issue(secret, "device", now + 90 * DAY) : a.session;
    const scope = "admin-" + hash(session);
    const admin = unlock
      ? issue(secret, scope, now + 600000)
      : type !== "lock" && valid(secret, a.admin, scope, now)
        ? a.admin
        : null;
    const founder = root.s ? "home" : Object.keys(root.guild.families)[0];
    const challengeZone = group.get(founder).s.zone;
    if (type === "weekly") {
      const writeGallery = !["read", "recap"].includes(a.operation);
      const parent = writeGallery && a.operation !== "vote";
      if (parent) {
        if (!rateLimit(req, now))
          return fail(429, "Wait a minute before trying again.");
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
      const weeklyPath = path.replace(".json", "-weekly.json");
      const galleryFile = await get(weeklyPath, {
        access: "private",
        useCache: false,
        headers: { "Accept-Encoding": "identity" },
      });
      const store = galleryFile
        ? await new Response(galleryFile.stream).json()
        : { zone: challengeZone, rounds: [] };
      if (writeGallery) {
        try {
          await updateWeekly(
            store,
            a,
            familyId,
            founder === familyId,
            parent,
            now,
          );
        } catch (e) {
          return fail(400, e.message);
        }
        await put(weeklyPath, JSON.stringify(store), {
          access: "private",
          addRandomSuffix: false,
          contentType: "application/octet-stream",
          ...(galleryFile
            ? { ifMatch: galleryFile.blob.etag.replace(/^W\//, "") }
            : { allowOverwrite: false }),
        });
      }
      const gallery = weeklyView(store, familyId, founder === familyId, now);
      if (a.operation === "recap") {
        const winners =
          gallery.previous?.entries
            .filter((e) => e.winner)
            .map((e) => ({ number: e.number, mine: e.mine })) || [];
        return res.json({ recap: winners });
      }
      if (
        !writeGallery &&
        a.version === store.version &&
        a.start === gallery.start
      )
        return res.json({ unchanged: true, now });
      return res.json({ gallery });
    }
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
        group.run(familyId, a, now, !!admin);
      } catch (e) {
        return fail(400, e.message);
      }
    }
    if (write || advanced) s.rev++;
    const shared = group.view(familyId, !!admin);
    const circleDate = DateTime.fromMillis(now, { zone: challengeZone });
    if (circleDate.weekday === 7) shared.sunday = circleDate.toISODate();
    if (boot || write || advanced) {
      await put(path, JSON.stringify(root), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/octet-stream",
        ...(file
          ? { ifMatch: file.blob.etag.replace(/^W\//, "") }
          : { allowOverwrite: false }),
      });
    }
    const visible = { ...s };
    if (s.fight)
      visible.fight = {
        ...s.fight,
        cards: s.fight.cards.map(({ q, options, model }) => ({
          q,
          options,
          model,
        })),
      };
    return res.json({
      s: visible,
      guild: shared,
      familyId,
      now,
      session,
      admin,
      parent: !!admin,
      demo: false,
      cloud: true,
    });
  } catch (e) {
    if (
      /Precondition failed|ETag mismatch/i.test(e.message) ||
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
