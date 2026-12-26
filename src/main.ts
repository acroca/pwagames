import { registerSW } from 'virtual:pwa-register';
// The shared styles come first: each game's own stylesheet, loaded with the game, builds on them.
import './style.css';
import { BEST_KEY, GameScreen, bestTimes, dailyKey, loadSession, sessionKey, type Saved } from './core/shell';
import { dailyGame, dailyNumber } from './core/daily';
import { openGuide } from './core/guide';
import { LANGS, applyStatic, lang, onLangChange, setLang, t } from './core/i18n';
import { load, loadRaw, save } from './core/storage';
import type { GameModule } from './core/types';
import { el, formatTime, variantLabel } from './core/util';
import { GAMES } from './games/registry';
import { initInstall } from './core/install';
import { initShare } from './core/share';
import { initNews } from './core/news';
import { identifyInstall, trackDailyOpen, trackGame } from './core/analytics';
import { blockEdgeSwipe } from './core/edgeswipe';
import { PAGES_DIR } from './pages/dirs';

identifyInstall();
blockEdgeSwipe();

const menuScreen = document.querySelector<HTMLElement>('#menu-screen')!;
const list = document.querySelector<HTMLElement>('#game-list')!;

/** Carry over an in-progress game from the single-game "nonograms" app. */
function migrateLegacyNonogram() {
  if (load(sessionKey('nonogram'))) return;
  const raw = loadRaw('nonograms:v1');
  if (!raw) return;
  try {
    const old = JSON.parse(raw) as { puzzle: { size: number; seed: number }; cells: number[]; solved: boolean };
    const puzzle = { ...old.puzzle, variant: String(old.puzzle.size) };
    const session: Saved = { v: 1, variant: puzzle.variant, puzzle, state: { cells: old.cells }, elapsed: 0, solved: old.solved, lost: false };
    save(sessionKey('nonogram'), session);
  } catch {
    // Unreadable legacy data: start fresh.
  }
}

/** Sudoku's 9×9 levels used to be whole variant ids; they are now a size with a difficulty, as in every game. */
const SUDOKU_IDS: Record<string, string> = { easy: '9e', medium: '9', hard: '9h' };

/** Carries a Sudoku in progress and the best times over to the new ids. */
function migrateSudokuVariants() {
  const key = sessionKey('sudoku');
  const session = load<Saved>(key);
  const variant = session && SUDOKU_IDS[session.variant];
  if (session && variant) save(key, { ...session, variant, puzzle: { ...session.puzzle, variant } });
  const best = bestTimes();
  const old = Object.keys(SUDOKU_IDS).filter((id) => `sudoku:${id}` in best);
  for (const id of old) {
    const to = `sudoku:${SUDOKU_IDS[id]}`;
    best[to] = Math.min(best[`sudoku:${id}`], best[to] ?? Infinity);
    delete best[`sudoku:${id}`];
  }
  if (old.length) save(BEST_KEY, best);
}

const FAVOURITES_KEY = 'favourites';
const idSet = (key: string) => new Set(load<string[]>(key) ?? []);

const HEART =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.6 13.3a4.9 4.9 0 0 1 0-7 5 5 0 0 1 7 0l.4.4.4-.4a5 5 0 0 1 7 0 4.9 4.9 0 0 1 0 7Z"/></svg>';

function toggleFavourite(id: string) {
  const favourites = idSet(FAVOURITES_KEY);
  if (!favourites.delete(id)) favourites.add(id);
  save(FAVOURITES_KEY, [...favourites]);
  renderMenu();
  list.querySelector<HTMLElement>(`[data-fav="${id}"]`)?.focus();
}

/** How many games in progress the menu offers to continue; the rest keep their dot in the grid. */
const MAX_CONTINUE = 6;

function openGame(id: string) {
  history.pushState({ fromMenu: true }, '', `#/${id}`);
  route();
}

/** Today's daily challenge, at the top of the menu: how far the player got, or an invitation to play. */
function dailyCard(): HTMLElement {
  const day = dailyNumber();
  const game = GAMES.find((g) => g.id === dailyGame(day))!;
  const saved = loadSession(game, dailyKey(game.id));
  const today = saved?.day === day ? saved : null;
  const btn = el('button', `daily${today?.solved ? ' done' : ''}`);
  btn.type = 'button';
  const icon = el('span', 'daily-icon');
  icon.innerHTML = game.icon;
  icon.setAttribute('aria-hidden', 'true');
  const text = el('span', 'daily-text');
  text.append(el('span', 'daily-title', t('Daily challenge')), el('span', 'daily-meta', [`${t(game.title)} #${day}`, variantLabel(game, game.defaultVariant)].filter(Boolean).join(' · ')));
  const state = today?.solved
    ? `✓ ${formatTime(today.elapsed)}`
    : today && game.hasProgress(today.puzzle, today.state)
      ? formatTime(today.elapsed)
      : t('Play');
  btn.append(icon, text, el('span', 'daily-state', state));
  btn.addEventListener('click', () => openGame(`${game.id}/daily`));
  return btn;
  route();
}

function gameIcon(game: GameModule, className: string) {
  const icon = el('span', className);
  icon.innerHTML = game.icon;
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function renderMenu() {
  const favourites = idSet(FAVOURITES_KEY);
  const ongoing = new Map<string, Saved>();
  for (const game of GAMES) {
    const session = loadSession(game);
    if (session && !session.solved && !session.lost && game.hasProgress(session.puzzle, session.state)) ongoing.set(game.id, session);
  }
  list.replaceChildren(dailyCard());

  // Most recently played first; saves from before `at` existed go last.
  const recent = GAMES.filter((g) => ongoing.has(g.id))
    .sort((a, b) => (ongoing.get(b.id)!.at ?? 0) - (ongoing.get(a.id)!.at ?? 0))
    .slice(0, MAX_CONTINUE);
  if (recent.length) {
    const row = el('div', 'resume-list');
    for (const game of recent) {
      const session = ongoing.get(game.id)!;
      const btn = el('button', 'resume');
      btn.type = 'button';
      const text = el('span', 'resume-text');
      const meta = el('span', 'resume-meta');
      if (game.variants.length > 1) meta.append(el('span', '', variantLabel(game, session.variant)));
      meta.append(el('span', 'resume-time', formatTime(session.elapsed)));
      text.append(el('span', 'resume-title', t(game.title)), meta);
      btn.append(gameIcon(game, 'resume-icon'), text);
      btn.addEventListener('click', () => openGame(game.id));
      row.append(btn);
    }
    list.append(el('h2', 'menu-heading', t('Continue')), row, el('h2', 'menu-heading', t('All games')));
  }

  // Favourites first; the sort is stable, so each group keeps the registry order.
  const games = [...GAMES].sort((a, b) => Number(favourites.has(b.id)) - Number(favourites.has(a.id)));
  const grid = el('div', 'cards');
  for (const game of games) {
    const item = el('div', 'card-item');
    const card = el('button', 'card');
    card.type = 'button';
    card.append(gameIcon(game, 'card-icon'), el('span', 'card-title', t(game.title)));
    if (ongoing.has(game.id)) {
      card.classList.add('ongoing');
      card.setAttribute('aria-label', `${t(game.title)} (${t('In progress')})`);
    }
    card.addEventListener('click', () => openGame(game.id));
    const isFav = favourites.has(game.id);
    const fav = el('button', 'card-fav');
    fav.type = 'button';
    fav.innerHTML = HEART;
    fav.dataset.fav = game.id;
    fav.setAttribute('aria-pressed', String(isFav));
    fav.setAttribute('aria-label', t(isFav ? 'Remove {game} from favourites' : 'Add {game} to favourites', { game: t(game.title) }));
    fav.addEventListener('click', () => toggleFavourite(game.id));
    item.append(card, fav);
    grid.append(item);
  }
  list.append(grid);
}

const screen = new GameScreen(() => {
  // Return to the menu entry in history when we came from it, so the iOS
  // back swipe and the in-app back button agree.
  if (history.state?.fromMenu) history.back();
  else location.replace('#/');
});

let current: string | null = null;

// A new version of the app has been downloaded and waits to take over, which reloads the page. That happens on
// the menu only: in a game it would land in the middle of a move and drop the Undo history.
let updateWaiting = false;
// A new version has taken over: this page asked for it, or another page of the app was from before updates waited
// for the menu and the service worker moved on for its sake (see public/sw-legacy.js). This page reloads on the menu.
let updateTookOver = false;
const updateApp = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateWaiting = true;
    applyUpdate();
  },
  onRegisteredSW(_url, registration) {
    if (registration) keepCheckingForUpdates(registration);
  },
});

function applyUpdate() {
  if (current !== '' || document.querySelector('dialog[open]')) return;
  if (updateTookOver) location.reload();
  else if (updateWaiting) void updateApp(true);
}

if ('serviceWorker' in navigator) {
  // On a first visit the service worker takes control of the page as soon as it is ready, which changes nothing on
  // it; any change after that is a new version.
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlled) {
      controlled = true;
      return;
    }
    updateTookOver = true;
    applyUpdate();
  });
  // Tell a new service worker that this page will ask for the update itself (see public/sw-legacy.js).
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'pwagames:ping') (e.source as ServiceWorker | null)?.postMessage({ type: 'pwagames:pong' });
  });
  navigator.serviceWorker.startMessages();
}

/** Least time between two looks for a new version. */
const UPDATE_CHECK_EVERY = 30 * 60_000;

/**
 * The browser looks for a new version only when the app is opened afresh. A phone keeps it open in the background
 * for days, so it also looks each time the app comes back to the screen, and every so often while it is on it.
 */
function keepCheckingForUpdates(registration: ServiceWorkerRegistration) {
  let lastCheck = Date.now();
  const check = () => {
    if (document.hidden || !navigator.onLine || Date.now() - lastCheck < UPDATE_CHECK_EVERY) return;
    lastCheck = Date.now();
    registration.update().catch(() => {});
  };
  document.addEventListener('visibilitychange', check);
  setInterval(check, UPDATE_CHECK_EVERY);
}

function route() {
  const [id, mode] = location.hash.replace(/^#\/?/, '').split('/');
  // `#/daily` (where the web pages send players) is today's challenge, whichever game it is; so is the challenge
  // of another game, a day old say.
  if (id === 'daily' || (mode === 'daily' && id !== dailyGame())) {
    history.replaceState(history.state, '', `#/${dailyGame()}/daily`);
    return route();
  }
  const game = GAMES.find((g) => g.id === id);
  const daily = mode === 'daily';
  const page = game ? `${game.id}${daily ? '/daily' : ''}` : '';
  if (page === current) return;
  current = page;
  if (game) {
    menuScreen.hidden = true;
    screen.open(game, daily);
    trackGame(game.id);
    if (daily) trackDailyOpen(game.id, dailyNumber());
  } else {
    screen.close();
    document.title = t('Logic Puzzles');
    renderMenu();
    menuScreen.hidden = false;
    applyUpdate();
  }
}

window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);

function renderLangSelect() {
  const box = document.querySelector<HTMLElement>('#lang-select')!;
  box.replaceChildren();
  for (const { id, label } of LANGS) {
    const btn = el('button', '', id.toUpperCase());
    btn.type = 'button';
    btn.lang = id;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-pressed', String(id === lang()));
    btn.addEventListener('click', () => setLang(id));
    box.append(btn);
  }
}

document.querySelector('#rules-btn')!.addEventListener('click', () => openGuide());

// Tapping outside a sheet closes it. The press must start outside too, so that a drag which
// begins in the sheet and ends on the backdrop does not.
for (const sheet of document.querySelectorAll<HTMLDialogElement>('dialog.sheet')) {
  let pressedOutside = false;
  sheet.addEventListener('pointerdown', (e) => (pressedOutside = e.target === sheet));
  sheet.addEventListener('click', (e) => {
    if (pressedOutside && e.target === sheet) sheet.close();
  });
  sheet.addEventListener('close', applyUpdate);
}

/** The menu's link to the games' web pages, in the language of the app. */
function updatePagesLink() {
  document.querySelector<HTMLAnchorElement>('#pages-link')!.href = PAGES_DIR[lang()];
}

onLangChange(() => {
  renderLangSelect();
  updatePagesLink();
  if (!menuScreen.hidden) {
    document.title = t('Logic Puzzles');
    renderMenu();
  }
});

// iOS Safari ignores user-scalable=no; block double-tap and pinch zoom explicitly.
let lastTouchEnd = 0;
document.addEventListener(
  'touchend',
  (e) => {
    const now = Date.now();
    if (now - lastTouchEnd < 350) {
      e.preventDefault();
      // preventDefault also swallows the click, so rapid taps on buttons (e.g. the
      // number pad) would be lost. Re-dispatch the click ourselves.
      const btn = (e.target as Element | null)?.closest?.('button');
      const touch = e.changedTouches[0];
      const r = btn?.getBoundingClientRect();
      const inside =
        r && touch && touch.clientX >= r.left && touch.clientX <= r.right && touch.clientY >= r.top && touch.clientY <= r.bottom;
      if (btn && inside && !btn.disabled) btn.click();
    }
    lastTouchEnd = now;
  },
  { passive: false },
);
document.addEventListener('gesturestart', (e) => e.preventDefault());

// iOS shows its text-selection magnifier on a double-tap-and-hold or -drag, even with
// user-select: none. Cancelling the touchstart is the only way to stop it; boards take
// their input from pointer events, which still fire.
document.addEventListener(
  'touchstart',
  (e) => {
    if (e.cancelable && e.target instanceof Element && e.target.closest('.board')) e.preventDefault();
  },
  { passive: false },
);

initInstall();
initShare();
initNews();
applyStatic();
renderLangSelect();
updatePagesLink();
migrateLegacyNonogram();
migrateSudokuVariants();
route();
