// The URL hash of an open lightbox (`#album-pout-foto-3`, `#plakat`): the browser's back button closes it and a
// link can open it. Next.js has no hook for the hash (`usePathname` and `useSearchParams` leave it out, and
// `router.push("#…")` scrolls to the element), and its docs point to the native History API, which the router keeps
// in sync. `useLocationHash()` reads it; these helpers change it with `pushState` / `replaceState`, which fire no
// `hashchange`, so they announce the change with their own event.

import { isModifiedClick } from "./links";

/** Fired after the helpers below change the hash. */
export const HASH_EVENT = "locationhashchange";

// Whether the current history entry was added by `pushHash()`, so closing goes back instead of adding an entry.
let pushed = false;

function announce() {
  window.dispatchEvent(new Event(HASH_EVENT));
}

/** Adds a history entry with `hash` (`"#plakat"`), e.g. when a lightbox opens. */
export function pushHash(hash: string) {
  window.history.pushState(null, "", hash);
  pushed = true;
  announce();
}

/** Replaces the current entry's hash, e.g. when the lightbox moves to another photo. */
export function replaceHash(hash: string) {
  window.history.replaceState(null, "", hash);
  announce();
}

/** Removes the hash: back to the entry before `pushHash()`, or (opened from a link) in place. */
export function clearHash() {
  if (!window.location.hash) return;
  if (pushed) {
    pushed = false;
    window.history.back();
    return;
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  announce();
}

/** The browser moved through the history itself (back, forward): the entry is no longer ours. */
export function forgetPushedHash() {
  pushed = false;
}

/**
 * Click handler of a link that opens a lightbox at `hash` (`"#foto-3"`, `"#video-2"`). A modified click (new tab)
 * and a visit without JS follow the link's own `href` instead.
 */
export const openHash =
  (hash: string) => (e: Parameters<typeof isModifiedClick>[0] & { preventDefault: () => void }) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    pushHash(hash);
  };
