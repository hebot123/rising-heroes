import express from "express";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:https";
import * as webpush from "web-push";
import { practice } from "./practice.js";
import { create, act, tick, requireThat, DAY } from "./ledger.js";
const app = express(),
  dir = process.env.DATA_DIR || "data";
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/family.sqlite");
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT NOT NULL)",
);
const get = (k) =>
  JSON.parse(db.prepare("SELECT v FROM kv WHERE k=?").get(k)?.v ?? "null");
const put = (k, v) =>
  db.prepare("INSERT OR REPLACE INTO kv VALUES(?,?)").run(k, JSON.stringify(v));
const token = () => randomBytes(32).toString("hex");
const keys = get("keys") || webpush.generateVAPIDKeys();
put("keys", keys);
const contact = process.env.PUSH_CONTACT;
if (contact) webpush.setVapidDetails(contact, keys.publicKey, keys.privateKey);
const host = process.env.HOST || "127.0.0.1";
const admins = new Map(),
  sessions = new Map(),
  failures = new Map();
function secret(pass) {
  requireThat(
    typeof pass === "string" && pass.length >= 8 && pass.length < 129,
    "Use a password with 8–128 characters.",
  );
  const salt = token();
  return { salt, hash: scryptSync(pass, salt, 32).toString("hex") };
}
function check(key, pass, ip) {
  const now = Date.now(),
    tries = (failures.get(ip) || []).filter((t) => now - t < 60000);
  requireThat(tries.length < 8, "Please wait a minute and try again.");
  tries.push(now);
  failures.set(ip, tries);
  requireThat(
    typeof pass === "string" &&
      timingSafeEqual(
        Buffer.from(key.hash, "hex"),
        scryptSync(pass, key.salt, 32),
      ),
    "Check your password.",
  );
}
function notify(subs) {
  for (const sub of subs)
    webpush
      .sendNotification(
        sub,
        JSON.stringify({
          title: "Rising Heroes",
          body: "Something new is waiting for you!",
        }),
        { TTL: 86400 },
      )
      .catch((e) => {
        if ([404, 410].includes(e.statusCode))
          put(
            "subs",
            (get("subs") || []).filter((x) => x.endpoint !== sub.endpoint),
          );
        else console.error("Push delivery failed", e.statusCode);
      });
}
function advance(s, now) {
  const count = s.notices.length;
  tick(s, now);
  if (s.notices.length !== count) {
    s.rev++;
    return true;
  }
  return false;
}
function background() {
  const s = get("family");
  if (s && advance(s, Date.now())) {
    const saved = db
      .prepare(
        "UPDATE kv SET v=? WHERE k='family' AND json_extract(v,'$.rev')=?",
      )
      .run(JSON.stringify(s), s.rev - 1);
    if (saved.changes && contact) notify(get("subs") || []);
  }
}
setInterval(background, 30000).unref();
app.use((req, res, next) => {
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  );
  res.set("X-Content-Type-Options", "nosniff");
  next();
});
app.post("/api", express.json({ limit: "12kb" }), (req, res) => {
  res.set("Cache-Control", "no-store");
  let push = false;
  try {
    requireThat(
      req.get("X-Sophie") === "1" &&
        req.body &&
        (!req.get("Origin") ||
          new URL(req.get("Origin")).host === req.get("host")),
      "Use the Rising Heroes app.",
    );
    const a = req.body,
      auth = get("auth");
    let now = Date.now();
    const localOnly =
      host === "127.0.0.1" && ["localhost", "127.0.0.1"].includes(req.hostname);
    const sid = req.headers.cookie?.match(
      /(?:^|; *)sv=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    let sess = sessions.get(sid) || get("session:" + sid);
    if (sess?.expires < now) sess = null;
    function start(real) {
      const id = token();
      sess = { id, real, expires: now + 90 * DAY };
      if (real) put("session:" + id, sess);
      else {
        sess.state = practice(now);
        sessions.set(id, sess);
      }
      res.cookie("sv", id, {
        httpOnly: true,
        sameSite: "strict",
        secure: !localOnly,
        maxAge: 90 * DAY,
      });
    }
    if (a.type === "logout") {
      if (sess) {
        if (sess.real) {
          put("session:" + sid, null);
          put(
            "subs",
            (get("subs") || []).filter((s) => s.device !== sid),
          );
        }
        sessions.delete(sid);
      }
      res.clearCookie("sv");
      return res.json({ locked: true, singlePassword: true });
    }
    if (a.type === "setup") {
      requireThat(!auth, "Family already set up.");
      if (!localOnly)
        requireThat(
          process.env.SETUP_CODE && a.code === process.env.SETUP_CODE,
          "Enter the server setup code.",
        );
      const logins = { parent: secret(a.parent) },
        state = create(a, now);
      db.exec("BEGIN IMMEDIATE");
      try {
        requireThat(!get("auth"), "Family already set up.");
        put("family", state);
        put("auth", logins);
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
      start(true);
    } else if (a.type === "login" && auth) {
      check(auth.parent, a.pass, req.ip);
      start(true);
    } else if (!sess) {
      if (auth) return res.json({ locked: true, singlePassword: true });
      requireThat(a.type === "state", "Reload Rising Heroes.");
      start(false);
    }
    const demo = !sess.real;
    if (demo && auth) return res.json({ locked: true, singlePassword: true });
    if (demo) {
      if (a.type === "skip") {
        requireThat(
          [1, 7].includes(a.days) && a.rev === sess.state.rev,
          "Refresh and try again.",
        );
        sess.shift = (sess.shift || 0) + a.days * DAY;
        sess.state.rev++;
      }
      if (a.type === "reset") {
        sess.shift = 0;
        sess.state = practice(now);
      }
      now += sess.shift || 0;
    }
    let admin = a.admin,
      entry = admins.get(admin);
    if (a.type === "unlock" && !demo) {
      check(auth.parent, a.pass, req.ip);
      admin = token();
      entry = { sid: sess.id, expires: now + 10 * 60000 };
      admins.set(admin, entry);
    }
    if (a.type === "lock") {
      admins.delete(admin);
      entry = null;
    }
    const parent = demo || (entry?.sid === sess.id && entry.expires > now);
    if (!demo) background();
    const s = demo ? structuredClone(sess.state) : get("family");
    if (demo) advance(s, now);
    if (a.type === "subscribe") {
      requireThat(!demo && contact, "Push is unavailable here.");
      const sub = a.sub,
        url = new URL(sub.endpoint);
      requireThat(
        url.protocol === "https:" &&
          !url.port &&
          /^(?:[a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(
            url.hostname,
          ) &&
          sub.keys?.auth &&
          sub.keys?.p256dh,
        "Unsupported push provider.",
      );
      put("subs", [
        ...(get("subs") || []).filter((x) => x.endpoint !== sub.endpoint),
        { endpoint: sub.endpoint, keys: sub.keys, device: sess.id },
      ]);
    } else if (
      !["state", "login", "setup", "unlock", "lock"].includes(a.type) &&
      !(demo && ["reset", "skip"].includes(a.type))
    ) {
      requireThat(
        a.rev === s.rev,
        "Your town changed. Refresh and check before trying again.",
      );
      requireThat(
        typeof a.id === "string" && /^[a-f0-9-]{36}$/.test(a.id),
        "Invalid transaction.",
      );
      requireThat(
        !get("request:" + sess.id + ":" + a.id),
        "Already processed.",
      );
      const before = s.notices.length;
      act(s, a, now, parent);
      s.rev++;
      push = s.notices.length > before;
      if (!demo) {
        db.exec("BEGIN IMMEDIATE");
        try {
          requireThat(
            get("family").rev === a.rev,
            "Your town changed. Refresh and try again.",
          );
          put("family", s);
          put("request:" + sess.id + ":" + a.id, true);
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      }
    }
    if (demo) sess.state = s;
    res.json({
      singlePassword: true,
      s,
      now,
      demo,
      localOnly,
      parent,
      admin: parent ? admin : null,
      key: !demo && contact ? keys.publicKey : null,
    });
    if (!demo && contact && push) notify(get("subs") || []);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});
app.use(express.static("dist", { maxAge: 0 }));
const server =
  process.env.TLS_CERT || process.env.TLS_KEY
    ? createServer(
        {
          cert: readFileSync(process.env.TLS_CERT),
          key: readFileSync(process.env.TLS_KEY),
        },
        app,
      )
    : app;
server.listen(Number(process.env.PORT || 4173), host, () =>
  console.log(
    "Rising Heroes running on " + host + ":" + (process.env.PORT || 4173),
  ),
);
