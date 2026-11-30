// Anonymous, cookieless usage counts via Umami (script tag in index.html, which only
// reports from the live domain). Everything here is fire-and-forget: if the script is
// blocked or the device is offline, nothing is sent and the app carries on.

type Umami = { track?: (event: string, data?: Record<string, string>) => void };

function track(event: string, game: string) {
  const send = () => {
    try {
      (window as { umami?: Umami }).umami?.track?.(event, { game });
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
  track('game-open', id);
}

/** Count one "new puzzle started" event (not restarts or resumed puzzles). Every one is counted. */
export function trackPlay(id: string) {
  track('play', id);
}
