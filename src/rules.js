// The rules, with no screen: a rock of blocks, the gems in it, what a dig does,
// what the numbers prove, and rocks that never need a guess.
//
// - A dug block turns into a number: the gem blocks hidden in the 26 blocks around
//   it, corners too. A 0 opens all of them.
// - On a flat rock the numbers lie on the walls of the hole instead. Each counts
//   the 8 blocks around the hole in the plane that the wall lies in.
// - A gem comes loose when no rock touches its sides any more. Hit before that,
//   it breaks. Numbers count the gems that are still in the rock.

export const UNKNOWN = 0, GEM = 1, ROCK = 2;
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** The blocks and who touches whom. Never changes. */
function shape(site, size) {
  const [a, b, c] = size, index = new Map(), pos = [];
  const key = (x, y, z) => x + ',' + y + ',' + z;
  for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) for (let x = 0; x < a; x++) {
    if (site.keep && !site.keep(x, y, z, size)) continue;
    index.set(key(x, y, z), pos.length); pos.push([x, y, z]);
  }
  const at = (x, y, z) => index.get(key(x, y, z)) ?? -1;
  const side = pos.map(([x, y, z]) => FACES.map(([i, j, k]) => at(x + i, y + j, z + k)));
  const ring = pos.map(() => []), flat = pos.map(() => [[], [], []]);
  pos.forEach(([x, y, z], i) => {
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
      const t = a || b || c ? at(x + a, y + b, z + c) : -1;
      if (t < 0) continue;
      ring[i].push(t); [a, b, c].forEach((v, axis) => { if (!v) flat[i][axis].push(t); });
    }
  });
  return { size, pos, at, side, ring, flat, nb: side.map((s) => s.filter((i) => i >= 0)), n: pos.length };
}

export class Rock {
  constructor(site, level, seed = 1) {
    this.site = site; this.level = level; this.seed = seed;
    this.geo = shape(site, site.size[level.id]);
    const n = this.n = this.geo.n;
    this.open = new Uint8Array(n); this.mark = new Uint8Array(n);
    this.gem = new Uint8Array(n); this.piece = new Int16Array(n).fill(-1); this.pieces = [];
    this.dug = false; this.saved = 0; this.broken = 0;
    this._placements();
  }

  _placements() {
    const { geo } = this, kind = this.site.piece;
    this.spots = null;
    if (!kind) return;
    const row = (n) => [0, 1, 2].map((a) => Array.from({ length: n }, (_, k) => [0, 1, 2].map((b) => (a === b ? k : 0))));
    const forms = kind === 'pair' ? row(2) : kind === 'bar' ? row(3)
      : [[0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z])))];
    const spots = [];
    for (const [x, y, z] of geo.pos) for (const f of forms) {
      const cells = f.map(([i, j, k]) => geo.at(x + i, y + j, z + k));
      if (cells.every((i) => i >= 0)) spots.push({ cells, rim: [...new Set(cells.flatMap((i) => geo.nb[i]))].filter((i) => !cells.includes(i)) });
    }
    this.spots = spots;
    this.spotsAt = geo.pos.map((_, i) => spots.filter((s) => s.cells.includes(i)));
  }

  // --- What can be seen ---------------------------------------------------------

  /** The blocks that a number counts. axis: of the plane, on a flat rock. */
  around(i, axis = -1) { return axis < 0 ? this.geo.ring[i] : this.geo.flat[i][axis]; }
  /** The gems around a hole that are still in the rock. */
  number(i, axis) { let s = 0; for (const j of this.around(i, axis)) s += this.gem[j] & ~this.open[j]; return s; }
  zone(i, axis) { return this.around(i, axis).filter((j) => !this.open[j]); }
  /** The planes of a hole that still have a wall to carry the number. */
  planes(i) { return this.site.flat ? [0, 1, 2].filter((a) => [0, 1].some((k) => { const w = this.geo.side[i][a * 2 + k]; return w >= 0 && !this.open[w]; })) : [-1]; }
  get left() { return this.pieces.length - this.saved - this.broken; }
  get done() { return this.dug && this.left === 0; }

  // --- Moves --------------------------------------------------------------------

  toggle(i) {
    if (this.open[i]) return null;
    this.mark[i] ^= 1;
    return !!this.mark[i];
  }

  /** Digs a block. Gives what happened: open, break, loose, each with a step. */
  dig(i) {
    if (this.open[i]) return [];
    if (!this.dug) { this._fill(i); this.dug = true; }
    const ev = [];
    if (this.gem[i]) {
      const p = this.piece[i], cells = this.pieces[p].cells;
      this.broken++; this.pieces[p].state = 'broken';
      for (const j of cells) { this.open[j] = 1; this.mark[j] = 0; }
      ev.push({ type: 'break', piece: p, cells, step: 0 });
    } else { this._clear(i); ev.push({ type: 'open', cell: i, step: 0 }); }
    this._settle(ev, 1);
    // A flat rock can lose a number with its wall. If nothing can be proved any
    // more, a safe block falls by itself.
    while (this.site.flat && !this.done && !this.provable()) {
      const near = (j) => this.geo.nb[j].filter((k) => this.open[k]).length;
      const j = [...this.open.keys()].filter((k) => !this.open[k] && !this.gem[k]).sort((a, b) => near(b) - near(a))[0], step = ev.at(-1).step + 1;
      this._clear(j); ev.push({ type: 'open', cell: j, step, gift: true }); this._settle(ev, step + 1);
    }
    return ev;
  }
  /** Digs all that is not marked around a number whose gems are all marked. */
  chord(i) {
    const zone = this.zone(i), marks = zone.filter((j) => this.mark[j]).length, rest = zone.filter((j) => !this.mark[j]);
    if (!rest.length || marks !== this.number(i)) return [];
    const ev = [];
    for (const j of rest) if (!this.open[j]) for (const e of this.dig(j)) ev.push(e);
    return ev;
  }
  _clear(i) { this.open[i] = 1; this.mark[i] = 0; }

  /** Empty holes open what they touch, and gems with no rock on them come loose,
   *  until nothing moves. */
  _settle(ev, step) {
    const { geo } = this;
    for (let news = true; news; step++) {
      news = false;
      const empty = [];
      for (let i = 0; i < this.n; i++) if (this.open[i]) for (const a of this.planes(i)) if (this.number(i, a) === 0) empty.push(...this.around(i, a));
      for (const j of empty) if (!this.open[j]) { this._clear(j); ev.push({ type: 'open', cell: j, step }); news = true; }
      if (news) continue;
      this.pieces.forEach((p, k) => {
        if (p.state || p.cells.some((i) => geo.nb[i].some((j) => !this.open[j] && !this.gem[j]))) return;
        p.state = 'saved'; this.saved++; news = true;
        for (const j of p.cells) this._clear(j);
        ev.push({ type: 'loose', piece: k, cells: p.cells, step });
      });
    }
  }

  // --- Making a fair rock ---------------------------------------------------------

  /** Hides the gems, so that the first dig opens a hole and logic does the rest. */
  _fill(first) {
    const rnd = random(this.seed), start = performance.now(), n = this.n, goal = this.level;
    let best = null;
    for (let k = 0; k < 4000; k++) {
      this._place(first, rnd, 1 - Math.min(0.7, Math.floor(k / 80) * 0.05));
      const r = this._trial(first);
      if (r) {
        // Long enough, with something left after the first dig, and as hard as asked.
        const short = [goal.digs - r.digs / n, r.opens / n - goal.opens, (goal.hard - r.thinks) / 20, r.thinks / r.digs - goal.most].reduce((s, v) => s + Math.max(0, v), 0);
        this.tries = k + 1;
        if (!best || short < best.short) best = { short, r, pieces: this.pieces };
        if (!short) break;
      }
      if (best && performance.now() - start > 250) break;
    }
    if (!best) throw new Error('no fair rock');
    this._set(best.pieces); this.work = best.r;
  }

  _set(pieces) {
    this.pieces = pieces.map((p) => ({ cells: p.cells, state: '' }));
    this.gem.fill(0); this.piece.fill(-1);
    this.pieces.forEach((p, k) => p.cells.forEach((i) => { this.gem[i] = 1; this.piece[i] = k; }));
  }

  _place(first, rnd, less) {
    const free = new Uint8Array(this.n).fill(1), pieces = [];
    for (const i of [first, ...this.around(first)]) free[i] = 0;
    let want = Math.round(this.n * this.site.gems * this.level.gems * less);
    const spots = shuffle(this.spots ? [...this.spots] : [...Array(this.n).keys()].map((i) => ({ cells: [i], rim: [] })), rnd);
    for (const { cells, rim } of spots) {
      if (want < cells.length) break;
      if (!cells.every((i) => free[i])) continue;
      for (const i of cells) free[i] = 0;
      for (const i of rim) free[i] = 0;
      want -= cells.length; pieces.push({ cells });
    }
    this._set(pieces);
  }

  _copy() {
    const r = Object.create(Rock.prototype);
    Object.assign(r, this);
    r.open = this.open.slice(); r.mark = new Uint8Array(this.n); r.pieces = this.pieces.map((p) => ({ ...p }));
    return r;
  }

  /** Plays the rock with logic alone. Null if it ever has to guess. */
  _trial(first) {
    const r = this._copy(), val = new Uint8Array(this.n);
    r.open.fill(0); r.saved = r.broken = 0; r.dug = true;
    r.dig(first);
    let digs = 1, thinks = 0;
    const opens = r.open.reduce((a, b) => a + b, 0);
    while (!r.done) {
      const facts = r.facts();
      r.spread(val, facts);
      const safe = val.findIndex((v, i) => v === ROCK && !r.open[i]);
      if (safe >= 0) { r.dig(safe); digs++; continue; }
      if (!this.level.think || !r.probe(val, facts)) return null;
      thinks++;
    }
    return { digs, thinks, opens };
  }

  // --- What the numbers prove -------------------------------------------------------

  /** Every number in sight: {at, axis, cells, n}. The last is the count of all gems. */
  facts() {
    const list = [];
    for (let i = 0; i < this.n; i++) if (this.open[i]) for (const axis of this.planes(i)) {
      const cells = this.zone(i, axis);
      if (cells.length) list.push({ at: i, axis, cells, n: this.number(i, axis) });
    }
    const all = [...this.open.keys()].filter((i) => !this.open[i]);
    list.push({ at: -1, cells: all, n: all.reduce((s, i) => s + this.gem[i], 0) });
    return list;
  }

  /** One round of plain rules. tell(cell, value, why, clues) for each find;
   *  false if the values cannot be. */
  _round(val, facts, tell) {
    for (const f of facts) {
      let gems = 0, free = 0;
      for (const i of f.cells) { if (val[i] === GEM) gems++; else if (!val[i]) free++; }
      if (gems > f.n || gems + free < f.n) return false;
      if (!free) continue;
      const v = gems === f.n ? ROCK : gems + free === f.n ? GEM : 0;
      if (v) for (const i of f.cells) if (!val[i]) tell(i, v, f.at < 0 ? 'total' : 'sum', f.at < 0 ? [] : [f]);
    }
    if (this.spots) {
      for (const s of this.spots) {
        s.ok = true;
        for (const i of s.cells) if (this.open[i] || val[i] === ROCK) { s.ok = false; break; }
        if (s.ok) for (const i of s.rim) if (val[i] === GEM && !this.open[i]) { s.ok = false; break; }
      }
      for (let i = 0; i < this.n; i++) {
        if (this.open[i] || val[i] === ROCK) continue;
        const fit = this.spotsAt[i].filter((s) => s.ok);
        if (val[i] === GEM) {
          if (!fit.length) return false;
          for (const j of fit[0].cells) if (!val[j] && fit.every((s) => s.cells.includes(j))) tell(j, GEM, 'fit', [i]);
        } else if (!fit.length) tell(i, ROCK, 'nofit', this.geo.nb[i].filter((j) => val[j] === GEM && !this.open[j]));
      }
    }
    return true;
  }

  /** Plain rules until nothing is new. False if the values cannot be. */
  spread(val, facts) {
    for (;;) {
      let news = false;
      const ok = this._round(val, facts, (i, v) => { if (!val[i]) { val[i] = v; news = true; } });
      if (!ok) return false;
      if (!news) return true;
    }
  }

  /** Tries out the blocks near the numbers: what cannot be a gem is rock, and the
   *  other way round. Writes the first find into val and gives the block, or -1 as 0. */
  probe(val, facts) {
    const near = new Set(facts.filter((f) => f.at >= 0).flatMap((f) => f.cells));
    if (this.spots) for (const i of [...near]) for (const j of this.geo.nb[i]) if (!this.open[j]) near.add(j);
    for (const want of [ROCK, GEM]) for (const i of near) {
      if (val[i]) continue;
      const v = val.slice(); v[i] = want === ROCK ? GEM : ROCK;
      if (!this.spread(v, facts)) { val[i] = want; return { cell: i, want }; }
    }
    return null;
  }

  /** Is there a safe block that the numbers prove? */
  provable() {
    const facts = this.facts(), val = new Uint8Array(this.n);
    this.spread(val, facts);
    while (!val.some((v, i) => v === ROCK && !this.open[i])) if (!this.probe(val, facts)) return false; else this.spread(val, facts);
    return true;
  }

  /** The next move that can be proved: {kind: dig, mark or wrong, cells,
   *  clues: the numbers, gems: the marked blocks it follows from, why}. */
  hint() {
    if (!this.dug || this.done) return null;
    const wrong = [...this.mark.keys()].filter((i) => this.mark[i] && !this.gem[i]);
    if (wrong.length) return { kind: 'wrong', cells: wrong.slice(0, 1), clues: [], why: 'wrong' };
    const facts = this.facts(), val = this.mark.slice(); // A right mark is a known gem.
    const finds = [], key = (f) => f.clues.map((c) => c.at ?? c).join();
    this._round(val, facts, (cell, v, why, clues) => finds.push({ cell, v, why, clues }));
    const pick = finds.find((f) => f.v === ROCK) || finds[0];
    if (pick) {
      const same = finds.filter((f) => f.v === pick.v && f.why === pick.why && f.clues[0]?.axis === pick.clues[0]?.axis && key(f) === key(pick));
      const it = { kind: pick.v === GEM ? 'mark' : 'dig', cells: [...new Set(same.map((f) => f.cell))], why: pick.why };
      return pick.why === 'sum' ? { ...it, clues: pick.clues } : { ...it, clues: [], gems: pick.clues };
    }
    const before = val.slice(), p = this.probe(val, facts);
    if (!p) return null;
    // Which numbers does it take? Leave out all that can be left out.
    let need = facts;
    for (const f of facts) {
      const less = need.filter((g) => g !== f), v = before.slice();
      v[p.cell] = p.want === ROCK ? GEM : ROCK;
      if (!this.spread(v, less)) need = less;
    }
    return { kind: p.want === GEM ? 'mark' : 'dig', cells: [p.cell], clues: need.filter((f) => f.at >= 0), why: 'think' };
  }

  // --- Keeping a game -----------------------------------------------------------------

  save() { return { seed: this.seed, open: [...this.open].join(''), mark: [...this.mark].join(''), dug: this.dug, saved: this.saved, broken: this.broken, pieces: this.pieces }; }
  load(s) {
    if (s.open.length !== this.n) return false;
    const bits = (t) => Uint8Array.from(t, Number);
    this._set(s.pieces); this.pieces.forEach((p, k) => { p.state = s.pieces[k].state; });
    this.open = bits(s.open); this.mark = bits(s.mark); this.dug = s.dug; this.saved = s.saved; this.broken = s.broken;
    return true;
  }
}
