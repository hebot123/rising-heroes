// Single-browser edition for static hosting. No ledger requests leave this device.
import { DateTime } from "luxon";
import { act, create, requireThat, tick } from "./ledger.js";
import { practiceRequest } from "./practice.js";

const storageKey = "sophieville.family.v1";
let access = null;
async function verifier(password, salt) {
  requireThat(
    typeof password === "string" &&
      password.length >= 8 &&
      password.length <= 128,
    "Use 8–128 characters for the parent password.",
  );
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: encoder.encode(salt),
      iterations: 600000,
    },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function readBackup(text, now) {
  try {
    const { version, town } = JSON.parse(text);
    const next = DateTime.fromISO(town.next, { zone: town.zone });
    if (
      version !== 1 ||
      !next.isValid ||
      next.toISODate() !== town.next ||
      next.year < 2000 ||
      !Number.isSafeInteger(town.rev) ||
      !Number.isSafeInteger(town.wallet) ||
      town.wallet < 0 ||
      ![
        "tasks",
        "jobs",
        "deposits",
        "wishes",
        "buys",
        "events",
        "badges",
        "notices",
      ].every((k) => Array.isArray(town[k])) ||
      town.events.reduce((balance, e) => balance + e.delta, 0) !== town.wallet
    )
      throw Error();
    tick(town, now);
    return town;
  } catch {
    throw Error("Choose a valid Sophieville backup file.");
  }
}
export function downloadBackup(town) {
  const backup = JSON.stringify({
    version: 1,
    saved: new Date().toISOString(),
    town,
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([backup], { type: "application/json" }),
  );
  a.download =
    "sophieville-" + DateTime.now().toFormat("yyyy-MM-dd-HHmmss") + ".json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export async function deviceRequest(action) {
  requireThat(
    navigator.locks,
    "Open this page in an up-to-date browser with site storage enabled.",
  );
  return navigator.locks.request(storageKey, async () => {
    const now = Date.now(),
      { type } = action;
    const raw = localStorage.getItem(storageKey);
    let family = raw ? JSON.parse(raw) : null;
    if (type === "setup" || type === "restore") {
      requireThat(!family, "A family already lives here. Refresh to see it.");
      const salt = crypto.randomUUID();
      const digest = await verifier(action.parent, salt);
      const town =
        type === "restore"
          ? readBackup(action.backup, now)
          : create(action, now);
      family = { salt, digest, town, locked: false };
      access = null;
    } else if (!family) {
      return practiceRequest(action);
    } else if (type === "logout") {
      access = null;
      family.locked = true;
    } else if (type === "login" || type === "unlock") {
      requireThat(
        (await verifier(action.pass, family.salt)) === family.digest,
        "Check your password.",
      );
      if (type === "login") family.locked = false;
      else access = { token: crypto.randomUUID(), expires: now + 600000 };
    } else if (type === "lock") access = null;
    if (family.locked) {
      access = null;
      localStorage.setItem(storageKey, JSON.stringify(family));
      return { locked: true };
    }
    const s = family.town;
    const parent =
      !!access &&
      access.expires > now &&
      (type === "unlock" || access.token === action.admin);
    const before = s.notices.length;
    tick(s, now);
    if (before !== s.notices.length) s.rev++;
    if (
      !["state", "setup", "restore", "unlock", "lock", "login"].includes(type)
    ) {
      requireThat(
        action.rev === s.rev && !action.fromPractice,
        "Your town changed. Refresh before trying again.",
      );
      act(s, action, now, parent);
      s.rev++;
    }
    const data = JSON.stringify(family);
    if (data !== raw) localStorage.setItem(storageKey, data);
    return {
      s,
      now,
      localOnly: true,
      parent,
      admin: parent ? access.token : null,
      demo: false,
    };
  });
}
