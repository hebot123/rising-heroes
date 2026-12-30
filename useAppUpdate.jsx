import React, { useEffect, useRef, useState } from "react";

// Vite fingerprints both scripts and styles. Comparing both catches CSS-only
// releases too, without a second release number to maintain.
function version(doc) {
  const entry = doc.querySelector('script[type="module"][src]');
  if (!entry) throw Error("Missing app entry");
  return [
    entry.getAttribute("src"),
    ...Array.from(doc.querySelectorAll('link[rel="stylesheet"]'), (link) =>
      link.getAttribute("href"),
    ),
  ].join("|");
}

function freshURL() {
  const url = new URL(import.meta.env.BASE_URL, location.origin);
  url.searchParams.set("update", Date.now());
  return url;
}

export function useAppUpdate(busy) {
  const enabled = import.meta.env.MODE === "pages";
  const [available, setAvailable] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef(null);

  const [checking, setChecking] = useState(false);
  async function check(manual = false, apply = false) {
    if (document.hidden || pending.current) return;
    setChecking(true);
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    if (manual) setMessage("Checking…");
    try {
      const response = await fetch(freshURL(), {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok || response.redirected) throw Error("Unavailable");
      const html = new DOMParser().parseFromString(
        await response.text(),
        "text/html",
      );
      const changed = version(document) !== version(html);
      if (changed && apply) {
        location.replace(freshURL().href);
        return;
      }
      if (changed && manual) window.scrollTo(0, 0);
      setAvailable(changed);
      setMessage(manual && !changed ? "App is up to date." : "");
    } catch {
      if (manual) setMessage("Couldn’t check. Try again when online.");
    } finally {
      clearTimeout(timeout);
      pending.current = null;
      setChecking(false);
    }
  }

  useEffect(() => {
    if (!enabled) return;
    if (new URLSearchParams(location.search).has("update"))
      history.replaceState(history.state, "", import.meta.env.BASE_URL);
    const refresh = () => check();
    refresh();
    const timer = setInterval(refresh, 15 * 60 * 1000);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      pending.current?.abort();
      clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  if (!enabled) return {};
  return {
    banner: available && (
      <section className="row app-update" role="status">
        <div className="grow">
          <strong>A Rising Heroes update is ready!</strong>
          <div>Finish your activity first. Updating reopens Base Camp.</div>
        </div>
        <button
          className="primary"
          disabled={busy || checking}
          onClick={() => check(true, true)}
        >
          Update now
        </button>
        {message && <small>{message}</small>}
      </section>
    ),
    button: !available && (
      <div>
        <button disabled={checking} onClick={() => check(true)}>
          Check for updates
        </button>
        <small role="status">{message}</small>
      </div>
    ),
  };
}
