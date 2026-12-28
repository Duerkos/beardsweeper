// The rules, with no screen: a rock of blocks, the gems in it, what a dig does,
// what the numbers prove, and rocks that never need a guess.
//
// - A dug block leaves a hole. Its number counts the gem blocks that touch the
//   hole with a face (6 at most). A hole with 0 opens all it touches.
// - A gem comes loose when no rock touches it any more. Hit before that, it breaks.
// - Steel is no rock: it holds no gem, and it holds none back.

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
  const ring = pos.map(([x, y, z]) => {
    const r = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (i || j || k) { const t = at(x + i, y + j, z + k); if (t >= 0) r.push(t); }
    return r;
  });
  return { size, pos, at, side, ring, nb: side.map((s) => s.filter((i) => i >= 0)), n: pos.length };
}

export class Rock {
  constructor(site, level, seed = 1) {
    this.site = site; this.level = level; this.seed = seed;
    this.geo = shape(site, site.size[level.id]);
    const n = this.n = this.geo.n;
    this.open = new Uint8Array(n); this.mark = new Uint8Array(n); this.steel = new Uint8Array(n);
    this.gem = new Uint8Array(n); this.piece = new Int16Array(n).fill(-1); this.pieces = [];
    this.dug = false; this.saved = 0; this.broken = 0;
    if (site.sensors) {
      // Some on the outside, where they help at once, and never side by side.
      const rnd = random(seed ^ 0x5e4), order = shuffle([...Array(n).keys()], rnd);
      let left = Math.round(site.sensors * n);
      for (const i of order) if (left > 0 && !this.geo.ring[i].some((j) => this.steel[j]) && this.geo.nb[i].length > 3) { this.steel[i] = 1; left--; }
    }
    this._placements();
  }

  _placements() {
    const { geo } = this, kind = this.site.piece;
    this.spots = null;
    if (!kind) return;
    const forms = kind === 'pair' ? [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]], [[0, 0, 0], [0, 0, 1]]]
      : [[0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z])))];
    const spots = [];
    for (const [x, y, z] of geo.pos) for (const f of forms) {
      const cells = f.map(([i, j, k]) => geo.at(x + i, y + j, z + k));
      if (cells.every((i) => i >= 0 && !this.steel[i])) spots.push({ cells, rim: [...new Set(cells.flatMap((i) => geo.nb[i]))].filter((i) => !cells.includes(i)) });
    }
    this.spots = spots;
    this.spotsAt = geo.pos.map((_, i) => spots.filter((s) => s.cells.includes(i)));
  }

  // --- What can be seen ---------------------------------------------------------

  /** Gems still touching a hole; for steel, those in the ring around it. */
  number(i) { let s = 0; for (const j of this.steel[i] ? this.geo.ring[i] : this.geo.nb[i]) s += this.gem[j] & ~this.open[j]; return s; }
  zone(i) { return (this.steel[i] ? this.geo.ring[i] : this.geo.nb[i]).filter((j) => !this.open[j] && !this.steel[j]); }
  /** Can a pick reach it? */
  reachable(i) { return !this.open[i] && (this.geo.nb[i].length < 6 || this.geo.nb[i].some((j) => this.open[j])); }
  get left() { return this.pieces.length - this.saved - this.broken; }
  get done() { return this.dug && this.left === 0; }

  // --- Moves --------------------------------------------------------------------

  toggle(i) {
    if (this.open[i] || this.steel[i]) return null;
    this.mark[i] ^= 1;
    return !!this.mark[i];
  }

  /** Digs a block. Gives what happened: open, break, loose, drop, each with a step. */
  dig(i) {
    if (this.open[i] || this.steel[i] || !this.reachable(i)) return [];
    if (!this.dug) { this._fill(i); this.dug = true; }
    const ev = [];
    if (this.gem[i]) {
      const p = this.piece[i], cells = this.pieces[p].cells;
      this.broken++; this.pieces[p].state = 'broken';
      for (const j of cells) { this.open[j] = 1; this.mark[j] = 0; }
      ev.push({ type: 'break', piece: p, cells, step: 0 });
      this._settle(cells, ev, 1);
    } else { this._clear(i); ev.push({ type: 'open', cell: i, step: 0 }); this._settle([i], ev, 1); }
    return ev;
  }
  _clear(i) { this.open[i] = 1; this.mark[i] = 0; }

  /** Empty holes open what they touch, and gems with no rock on them come loose,
   *  until nothing moves. */
  _settle(ring, ev, step) {
    const { geo } = this;
    while (ring.length) {
      const next = [];
      const dig = (j) => { if (!this.open[j] && !this.steel[j]) { this._clear(j); ev.push({ type: 'open', cell: j, step }); next.push(j); } };
      // Only holes near what changed can have become empty, but all is small.
      for (let i = 0; i < this.n; i++) if (this.open[i] && this.number(i) === 0) geo.nb[i].forEach(dig);
      if (!next.length) this.pieces.forEach((p, k) => {
        if (p.state || p.cells.some((i) => geo.nb[i].some((j) => !this.open[j] && !this.steel[j] && !this.gem[j]))) return;
        p.state = 'saved'; this.saved++;
        for (const j of p.cells) { this._clear(j); next.push(j); }
        ev.push({ type: 'loose', piece: k, cells: p.cells, step });
      });
      for (let i = 0; i < this.n; i++) if (this.steel[i] && !this.open[i] && this.number(i) === 0 && geo.nb[i].some((j) => this.open[j])) {
        this.open[i] = 1; ev.push({ type: 'drop', cell: i, step }); next.push(i);
      }
      ring = next; step++;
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
        const short = [goal.digs - r.digs / n, r.opens / n - goal.opens, (goal.hard - r.thinks) / 20].reduce((s, v) => s + Math.max(0, v), 0);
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
    for (const i of [first, ...this.geo.nb[first]]) free[i] = 0;
    for (let i = 0; i < this.n; i++) if (this.steel[i]) free[i] = 0;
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
      const safe = val.findIndex((v, i) => v === ROCK && r.reachable(i));
      if (safe >= 0) { r.dig(safe); digs++; continue; }
      if (!this.level.think || !r.probe(val, facts)) return null;
      thinks++;
    }
    return { digs, thinks, opens };
  }

  // --- What the numbers prove -------------------------------------------------------

  /** Every number in sight: {at, cells, n}. */
  facts() {
    const list = [];
    for (let i = 0; i < this.n; i++) {
      const seen = this.open[i] ? !this.steel[i] : this.steel[i] && this.reachable(i);
      if (!seen) continue;
      const cells = this.zone(i);
      if (cells.length) list.push({ at: i, cells, n: this.number(i) });
    }
    const all = [];
    let n = 0;
    for (let i = 0; i < this.n; i++) if (!this.open[i] && !this.steel[i]) { all.push(i); n += this.gem[i]; }
    list.push({ at: -1, cells: all, n });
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
      if (v) for (const i of f.cells) if (!val[i]) tell(i, v, f.at < 0 ? 'total' : 'sum', f.at < 0 ? [] : [f.at]);
    }
    if (this.spots) {
      for (const s of this.spots) {
        s.ok = true;
        for (const i of s.cells) if (this.open[i] || val[i] === ROCK) { s.ok = false; break; }
        if (s.ok) for (const i of s.rim) if (val[i] === GEM && !this.open[i]) { s.ok = false; break; }
      }
      for (let i = 0; i < this.n; i++) {
        if (this.open[i] || this.steel[i] || val[i] === ROCK) continue;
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
    if (this.spots) for (const i of [...near]) for (const j of this.geo.nb[i]) if (!this.open[j] && !this.steel[j]) near.add(j);
    for (const want of [ROCK, GEM]) for (const i of near) {
      if (val[i]) continue;
      const v = val.slice(); v[i] = want === ROCK ? GEM : ROCK;
      if (!this.spread(v, facts)) { val[i] = want; return { cell: i, want }; }
    }
    return null;
  }

  /** The next move that can be proved: {kind: dig, mark or wrong, cells, clues, why}. */
  hint() {
    if (!this.dug || this.done) return null;
    const wrong = [...this.mark.keys()].filter((i) => this.mark[i] && !this.gem[i]);
    if (wrong.length) return { kind: 'wrong', cells: wrong.slice(0, 1), clues: [], why: 'wrong' };
    const facts = this.facts(), val = this.mark.slice(); // A right mark is a known gem.
    const hidden = new Uint8Array(this.n);
    for (;;) {
      const finds = [];
      this._round(val, facts, (cell, v, why, clues) => finds.push({ cell, v, why, clues }));
      const pick = finds.find((f) => f.v === ROCK && this.reachable(f.cell)) || finds.find((f) => f.v === GEM);
      if (pick) {
        const same = finds.filter((f) => f.v === pick.v && f.why === pick.why && f.clues.join() === pick.clues.join() && (f.v === GEM || this.reachable(f.cell)));
        return { kind: pick.v === GEM ? 'mark' : 'dig', cells: [...new Set(same.map((f) => f.cell))], clues: pick.clues, why: pick.why };
      }
      let news = false; // Rock that no pick can reach yet: keep it in mind.
      for (const f of finds) if (!val[f.cell]) { val[f.cell] = f.v; hidden[f.cell] = 1; news = true; }
      if (news) continue;
      const before = val.slice(), p = this.probe(val, facts);
      if (!p) return null;
      if (p.want === ROCK && !this.reachable(p.cell)) continue;
      // Which numbers does it take? Leave out all that can be left out.
      let need = facts;
      for (const f of facts) {
        const less = need.filter((g) => g !== f), v = before.slice();
        v[p.cell] = p.want === ROCK ? GEM : ROCK;
        if (!this.spread(v, less)) need = less;
      }
      return { kind: p.want === GEM ? 'mark' : 'dig', cells: [p.cell], clues: need.filter((f) => f.at >= 0).map((f) => f.at), why: 'think' };
    }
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
