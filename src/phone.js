// Which way up the game stands on a phone. itch.io's full screen locks it on its side,
// so the page takes the lock over, when it loads and on every touch (as Astro Beards does).
// Only Android browsers can, and only in full screen: not the iPhone, and never a computer.
export const VIEWS = { auto: 'Auto', portrait: 'Portrait', landscape: 'Landscape' };
const way = globalThis.screen?.orientation;
export const canTurn = () => !!way?.lock && /Android/.test(navigator.userAgent);
export const canFill = () => !!document.fullscreenEnabled;
let view = 'portrait';

const fill = () => document.documentElement.requestFullscreen({ navigationUI: 'hide' });
/** Locks the chosen view, or lets go. A newer lock takes the place of this one (AbortError): nothing to do then. */
async function hold(full) {
  if (!canTurn()) return;
  try {
    if (view === 'auto') way.unlock(); else await way.lock(view);
  } catch (e) {
    if (full === true && e.name !== 'AbortError' && canFill() && !document.fullscreenElement) await fill().then(hold, () => {});
  }
}
/** The view that is kept. full: the player just chose it, so the page may go to full screen for it. */
export function setView(v, full) { view = VIEWS[v] ? v : 'portrait'; return hold(full); }
export const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : fill()).catch(() => {});

export function watchView() {
  for (const name of ['load', 'pointerdown', 'pointerup', 'fullscreenchange', 'visibilitychange']) addEventListener(name, hold, true);
  way?.addEventListener?.('change', hold); // itch.io may lock it after the page has.
}
