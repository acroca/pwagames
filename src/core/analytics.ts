// Cookieless usage counts via Umami (script tag in index.html, which only reports from the
// live domain). Everything here is fire-and-forget: if the script is blocked or the device
// is offline, nothing is sent and the app carries on.

import { isInstalled } from './install';
import { load, save } from './storage';

type Umami = { track?: (event: string, data?: Record<string, string>) => void; identify?: (id: string) => void };

const ID_KEY = 'analytics-id';

/**
 * Give the installed app a random ID, kept in local storage, so Umami counts its visits as
 * one returning user instead of a new one each time. Browser tabs stay unidentified.
 * Call before the Umami script runs, so that even the first page view carries the ID.
 */
export function identifyInstall() {
  if (!isInstalled()) return;
  try {
    let id = load<string>(ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      save(ID_KEY, id);
      // Without working storage every launch would look like a new user; stay anonymous.
      if (load<string>(ID_KEY) !== id) return;
    }
    const umami = (window as { umami?: Umami }).umami;
    if (umami?.identify) umami.identify(id);
    else document.querySelector('script[data-website-id]')?.setAttribute('data-distinct-id', id);
  } catch {
    // Analytics must never affect the game.
  }
}

function track(event: string, data: Record<string, string>) {
  const send = () => {
    try {
      (window as { umami?: Umami }).umami?.track?.(event, data);
    } catch {
      // Analytics must never affect the game.
    }
  };
  if ((window as { umami?: Umami }).umami?.track) send();
  // Opened via a deep link before the deferred script arrived: send once it loads.
  else document.querySelector('script[data-website-id]')?.addEventListener('load', send, { once: true });
}

/** Count one "game opened" event. */
export function trackGame(id: string) {
  track('game-open', { game: id });
}

/** Count one "new puzzle started" event (not restarts or resumed puzzles). Every one is counted. */
export function trackPlay(id: string) {
  track('play', { game: id });
}

/** Count one opening of the daily challenge, every time it is opened, with its game and day number. */
export function trackDailyOpen(id: string, day: number) {
  track('daily-open', { game: id, day: String(day) });
}

/** Count the daily challenge solved, once, when the last move solves it, with its game and day number. */
export function trackDailySolve(id: string, day: number) {
  track('daily-solve', { game: id, day: String(day) });
}
