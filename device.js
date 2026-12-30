// Private sync is opt-in. Keep the original browser ledger intact when connecting.
const syncKey = "rising-heroes.sync.v1";
function migrate(key, old) {
  if (localStorage.getItem(key) === null && localStorage.getItem(old) !== null)
    localStorage.setItem(key, localStorage.getItem(old));
}
migrate(syncKey, "sophieville.sync.v1");
const endpoint = "https://sophieville-sync.vercel.app/api/sync";
export const syncActive = () => !!localStorage.getItem(syncKey);
async function syncRequest(action, link) {
  if (action.type === "logout") {
    localStorage.setItem(syncKey, JSON.stringify({ familyId: link.familyId }));
    return { locked: true };
  }
  if (link && !link.session && action.type !== "login") return { locked: true };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...action,
        familyId: link?.familyId || action.familyId,
        session: link?.session,
      }),
    });
    if (response.status === 401) {
      localStorage.setItem(
        syncKey,
        JSON.stringify({ familyId: link.familyId }),
      );
      return { locked: true };
    }
    const result = await response.json();
    if (!response.ok)
      throw Error(result.error || "Sync unavailable. Refresh and try again.");
    if (action.type === "weekly") return result;
    const { session, ...payload } = result;
    requireThat(
      session && payload.cloud && payload.s,
      "Sync unavailable. Try again.",
    );
    if (session !== link?.session)
      localStorage.setItem(
        syncKey,
        JSON.stringify({ session, familyId: payload.familyId }),
      );
    return payload;
  } catch (e) {
    if (e.name === "AbortError" || e.name === "TypeError")
      throw Error(
        "Couldn’t confirm sync. Reconnect and sync before trying again.",
      );
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
import { DateTime } from "luxon";
import { act, create, requireThat, tick } from "./ledger.js";
import { practiceRequest } from "./practice.js";

const storageKey = "rising-heroes.family.v1";
migrate(storageKey, "sophieville.family.v1");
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
    throw Error("Choose a valid Rising Heroes backup file.");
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
    "rising-heroes-" + DateTime.now().toFormat("yyyy-MM-dd-HHmmss") + ".json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export async function weeklyRequest(data) {
  const link = JSON.parse(localStorage.getItem(syncKey));
  const message = "Sign in to your synced town again.";
  requireThat(link?.session, message);
  const result = await syncRequest(
    { ...data, type: "weekly", id: crypto.randomUUID() },
    link,
  );
  requireThat(result.gallery || result.unchanged || result.recap, message);
  return result;
}
export async function deviceRequest(action) {
  requireThat(
    navigator.locks,
    "Open this page in an up-to-date browser with site storage enabled.",
  );
  return navigator.locks.request(storageKey, async () => {
    const now = Date.now(),
      { type } = action;
    const link = JSON.parse(localStorage.getItem(syncKey));
    if (link) {
      requireThat(
        action.cloud || ["state", "login", "logout"].includes(type),
        "Sync is active. Refresh before making changes.",
      );
      return syncRequest(action, link);
    }
    requireThat(!action.cloud, "Refresh before making changes.");
    const raw = localStorage.getItem(storageKey);
    let family = raw ? JSON.parse(raw) : null;
    if (type === "joinSync" || type === "registerSync") {
      if (family) {
        requireThat(
          !family.locked &&
            access &&
            action.admin === access.token &&
            access.expires > now,
          "Unlock Parent HQ again.",
        );
      }
      if (type === "registerSync") {
        requireThat(
          family && family.town.rev === action.rev,
          "Refresh your family ledger first.",
        );
        requireThat(
          (await verifier(action.pass, family.salt)) === family.digest,
          "Check your parent password.",
        );
        action.town = family.town;
      }
      const result = await syncRequest(action, null);
      access = null;
      return result;
    }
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
