// Onyx: Picross in 3D. A picture of gem blocks is hidden in the rock.
//
// - A number on the outside counts the picture blocks in the whole line behind it.
//   Plain: they are all in one piece. In a circle: in two pieces. In a square: in
//   three or more.
// - The picture stays. The rock is done when all else is gone.
// - Tap a number to finish its line, or to mark all its blocks from a known end.
// - Not every line has a number. tools/pictures.mjs chose them (models.js), so that
//   looking at one line at a time is always enough.
import { Rock, GEM, ROCK } from './rules.js';
import { PICTURES } from './pictures.js';
import { DRAWINGS } from './drawings.js';

const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const pieces = (m) => bits(m & ~(m << 1));
/** Every way to fill a line of some length, by its number and kind (0 to 3 pieces). */
const ways = new Map();
function fills(length, n, kind) {
  if (!ways.has(length)) {
    const by = new Map();
    for (let m = 0; m < 1 << length; m++) { const k = bits(m) + ':' + Math.min(3, pieces(m)); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
    ways.set(length, by);
  }
  return ways.get(length).get(n + ':' + kind);
}

/** What a line can be, from its known gems and rock: the blocks that are gem in every
 *  way to fill it, and those that are gem in some way. Kept, for it is asked again and again. */
const seen = new Map();
function fit(length, n, kind, gem, rock) {
  const key = (((length * 16 + n) * 4 + kind) * 32768 + gem) * 32768 + rock; let r = seen.get(key);
  if (!r) {
    let all = -1, some = 0;
    for (const m of fills(length, n, kind)) if ((m & gem) === gem && !(m & rock)) { all &= m; some |= m; }
    if (seen.size > 2e5) seen.clear();
    seen.set(key, r = [all, some]);
  }
  return r;
}

/** A model is stored as runs of blocks: 12.3R is twelve empty ones and three red ones. */
export const unpack = (t) => [...t.matchAll(/(\d*)(\D)/g)].flatMap(([, n, c]) => Array(+n || 1).fill(c));

/** Did a kept dig begin on a flat drawing? Foreman got models with v 2, the others with v 3. */
export const isFlat = (rock, level) => !((rock.v || 0) >= (level === 'foreman' ? 2 : 3));

export class Picross extends Rock {
  /** clues: which lines show their number, if not as chosen. old: a dig that began on a flat drawing. */
  constructor(site, level, seed, clues, old) {
    const all = (old ? DRAWINGS : PICTURES)[level.id], which = seed % all.length, picture = all[which];
    super(site, level, seed, picture.size || site.size[level.id]);
    this.which = which; this.picture = picture; this.old = !!old;
    if (picture.model) { this.paint = unpack(picture.model); this.paint.forEach((c, i) => { this.gem[i] = +(c !== '.'); }); } else this._draw(picture);
    this._lines(clues === undefined ? picture.clues : clues);
    this.dug = true;
  }
  /** Gives a drawing its depth. */
  _draw({ art, full }) {
    const { geo } = this, [w, h, d] = geo.size, on = (x, r) => (art[r]?.[x] ?? '.') !== '.';
    this.paint = geo.pos.map(([x, y]) => art[h - 1 - y][x]);
    geo.pos.forEach(([x, y, z], i) => {
      const r = h - 1 - y; if (!on(x, r)) return;
      // How far is the edge of the picture? That far it is thick.
      let k = 1; while (k < d && [...Array(2 * k + 1).keys()].every((j) => [[x - k + j, r - k], [x - k + j, r + k], [x - k, r - k + j], [x + k, r - k + j]].every(([a, b]) => on(a, b)))) k++;
      const thick = full ? d : Math.min(d, d % 2 ? 2 * k - 1 : 2 * k);
      if (Math.abs(z - (d - 1) / 2) < thick / 2) this.gem[i] = 1;
    });
  }
  _lines(code) {
    const { geo } = this;
    this.pieces = [{ cells: [...this.gem.keys()].filter((i) => this.gem[i]), state: '' }];
    this.lines = []; this.lineAt = geo.pos.map(() => [0, 0, 0]);
    for (let axis = 0; axis < 3; axis++) geo.pos.forEach((p, i) => {
      if (p[axis]) return;
      const cells = [i, ...geo.line[i][axis]], m = cells.reduce((s, c, k) => s | this.gem[c] << k, 0);
      for (const c of cells) this.lineAt[c][axis] = this.lines.length;
      this.lines.push({ axis, cells, n: bits(m), kind: Math.min(3, pieces(m)), shown: true });
    });
    if (code) this.lines.forEach((l, k) => { l.shown = !!(parseInt(code[k >> 2], 16) >> (k & 3) & 1); });
  }
  line(i, axis) { return this.lines[this.lineAt[i][axis]]; }
  around(i, axis) { return this.line(i, axis).cells; }
  number(i, axis) { return this.line(i, axis).n; }
  planes() { return []; }
  get rockLeft() { let s = 0; for (let i = 0; i < this.n; i++) s += !this.open[i] && !this.gem[i]; return s; }
  get done() { return this.rockLeft === 0; }
  get left() { return this.done ? 0 : 1; }
  /** Does side d of a block carry a number: is it the first of its line there? */
  outer(i, d) {
    const l = this.line(i, d >> 1);
    if (!l.shown || this.open[i]) return false;
    const c = l.cells.filter((j) => !this.open[j]);
    return i === (d & 1 ? c[0] : c.at(-1));
  }
  /** Is there nothing more to do in this line? */
  settled(l) { return l.cells.every((i) => this.open[i] || this.mark[i]); }

  /** A picture block that is hit cracks, but it stays, and is marked. */
  dig(i) {
    if (this.open[i]) return [];
    const ev = [];
    if (this.gem[i]) { if (this.mark[i]) return []; this.mark[i] = 1; this.broken++; ev.push({ type: 'crack', cell: i, step: 0 }); }
    else { this._clear(i); ev.push({ type: 'open', cell: i, step: 0 }); }
    if (this.done) { this.saved = 1; this.mark.fill(0); ev.push({ type: 'picture', step: 1 }); }
    return ev;
  }
  /** A tap on a number: digs the rest when its gems are marked, and marks them all
   *  when nothing else is left, or when one end of them is known. */
  chord(i, axis) {
    const l = this.line(i, axis), here = l.cells.filter((j) => !this.open[j]), free = here.filter((j) => !this.mark[j]);
    if (!l.shown || !free.length) return [];
    if (here.length === l.n) { for (const j of free) this.mark[j] = 1; return [{ type: 'marks', cells: free, step: 0 }]; }
    if (here.length - free.length !== l.n) return this.fill(l);
    const ev = [];
    free.forEach((j, k) => { for (const e of this.dig(j)) ev.push({ ...e, step: e.step + k }); });
    return ev;
  }

  /** All the blocks of a line in one piece, from an end that is known: a mark with
   *  nothing beside it. They follow the marks of the player, right or wrong. */
  fill(l) {
    if (l.kind !== 1) return [];
    const { cells, n } = l, gone = (k) => !(k in cells) || this.open[cells[k]], on = (k) => !gone(k) && this.mark[cells[k]];
    const from = cells.findIndex((_, k) => on(k) && gone(k - 1)), to = cells.findLastIndex((_, k) => on(k) && gone(k + 1));
    if (from < 0 && to < 0) return [];
    const run = cells.slice(from < 0 ? Math.max(0, to - n + 1) : from, from < 0 ? to + 1 : from + n);
    if (run.length < n || run.some((c) => this.open[c]) || cells.some((c) => this.mark[c] && !run.includes(c))) return [{ type: 'clash' }];
    const add = run.filter((c) => !this.mark[c]); for (const c of add) this.mark[c] = 1;
    return [{ type: 'marks', cells: add, step: 0 }];
  }

  /** What one line proves about its blocks that are not known yet: [cell, value]. */
  prove(l, val) {
    let gem = 0, rock = 0;
    l.cells.forEach((c, k) => { if (this.open[c] || val[c] === ROCK) rock |= 1 << k; else if (val[c] === GEM) gem |= 1 << k; });
    const known = gem | rock;
    if (known === (1 << l.cells.length) - 1) return [];
    const [all, some] = fit(l.cells.length, l.n, l.kind, gem, rock);
    return l.cells.flatMap((c, k) => (known >> k & 1 ? [] : all >> k & 1 ? [[c, GEM]] : some >> k & 1 ? [] : [[c, ROCK]]));
  }
  /** A line with a number where only picture blocks are left. */
  sure(i) { return [0, 1, 2].map((a) => this.line(i, a)).find((l) => l.shown && l.n && this.zone(i, l.axis).length === l.n); }
  /** Can it all be found out, one line at a time? Gives the rounds it takes, or 0. */
  solve() {
    const val = new Uint8Array(this.n); let todo = new Set(this.lines.keys()), rounds = 0;
    while (todo.size) {
      const next = new Set(); rounds++;
      for (const k of todo) {
        const l = this.lines[k]; if (!l.shown) continue;
        for (const [c, v] of this.prove(l, val)) { val[c] = v; for (const q of this.lineAt[c]) if (q !== k) next.add(q); }
      }
      todo = next;
    }
    return val.every((v) => v) ? rounds : 0;
  }
  hint() {
    if (this.done) return null;
    const wrong = [...this.mark.keys()].filter((i) => this.mark[i] && !this.gem[i]);
    if (wrong.length) return { kind: 'wrong', cells: wrong.slice(0, 1), clues: [], why: 'wrong' };
    let best = null;
    for (const l of this.lines) {
      if (!l.shown) continue;
      const finds = this.prove(l, this.mark);
      for (const [v, kind] of [[ROCK, 'dig'], [GEM, 'mark']]) {
        const cells = finds.filter((f) => f[1] === v).map((f) => f[0]);
        if (!cells.length) continue;
        // Digs first, then the line that is easiest to follow.
        const full = l.cells.reduce((s, i) => s + this.mark[i], 0) === l.n, score = (v === ROCK ? 100 : 0) + (full ? 50 : 0) + cells.length - l.kind * 5;
        if (!best || score > best.score) best = { score, kind, cells, clues: [{ at: cells[0], axis: l.axis, cells: l.cells, n: l.n }], pieces: l.kind, full, why: 'line' };
      }
    }
    return best;
  }

  save() { return { seed: this.seed, ...(this.old ? {} : { v: 3 }), open: [...this.open].join(''), mark: [...this.mark].join(''), broken: this.broken }; }
  load(s) {
    if (s.open.length !== this.n) return false;
    this.open = Uint8Array.from(s.open, Number); this.mark = Uint8Array.from(s.mark, Number); this.broken = s.broken;
    return true;
  }
}
