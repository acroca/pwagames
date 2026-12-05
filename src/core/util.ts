/** Formats a duration as m:ss (or h:mm:ss). */
export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/**
 * Formats a finished time. Under a minute it shows tenths of a second, as in `6.3s`, since whole
 * seconds are too coarse to tell quick solves apart. It rounds down, like `formatTime`.
 */
export function formatResult(ms: number): string {
  return ms < 60_000 ? `${(Math.floor(ms / 100) / 10).toFixed(1)}s` : formatTime(ms);
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Shorthand for creating an element with a class and optional text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * `dy` that centres a line of SVG text on its `y`. Digits are about 0.7em tall, so half of that below the baseline.
 * `dominant-baseline: central` would say the same, but iOS Safari ignores it at the sub-pixel font sizes our boards
 * use (they are drawn in cell units), which left the text sitting above the centre.
 */
export const TEXT_DY = '0.35em';
