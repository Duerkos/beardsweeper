// The rock with surface numbers. Every side of the cube is a normal minesweeper
// board, and the blocks on an edge belong to two of them:
//
// - An opened block stays in place and shows a number on each of its outer faces:
//   the gems among the 8 blocks around it on that side. A 0 opens those 8.
// - When every safe block of the outer shell is open, the shell comes off with its
//   gems. The next cube is under it, with a first opening made. The core is a gem.
import { Rock, random } from './rules.js';

export class Shells extends Rock {
  constructor(site, level, seed) {
    super(site, level, seed);
    const { size, pos } = this.geo;
    this.depth = pos.map((p) => Math.min(...p.map((v, k) => Math.min(v, size[k] - 1 - v))));
    this.core = Math.max(...this.depth); this.now = 0; this.starts = [];
  }
  get field() { const l = []; for (let i = 0; i < this.n; i++) if (this.depth[i] === this.now) l.push(i); return l; }
  /** Where a block's side d looks out of the cube that is left. */
  outer(i, d) { const s = this.geo.side[i][d]; return s < 0 || this.depth[s] < this.now; }
  planes(i) { return this.depth[i] !== this.now ? [] : [0, 1, 2].filter((a) => this.outer(i, a * 2) || this.outer(i, a * 2 + 1)); }
  around(i, axis = -1) {
    if (axis < 0) return [...new Set(this.planes(i).flatMap((a) => this.around(i, a)))];
    return this.geo.flat[i][axis].filter((j) => this.depth[j] === this.now);
  }
  get cleared() { return this.field.every((i) => this.open[i] || this.gem[i]); }
  dig(i) { return this.depth[i] === this.now ? super.dig(i) : []; }

  _settle(ev, step) {
    for (;;) {
      for (let news = true; news; step++) {
        news = false;
        const empty = this.field.filter((i) => this.open[i]).flatMap((i) => this.planes(i).filter((a) => this.number(i, a) === 0).flatMap((a) => this.around(i, a)));
        for (const j of empty) if (!this.open[j]) { this._clear(j); ev.push({ type: 'open', cell: j, step }); news = true; }
      }
      if (this.trial || !this.cleared) return;
      this._free(this.now, ev, step + 3);
      ev.push({ type: 'peel', cells: this.field, step: step + 3 });
      this.now++; step += 8;
      if (this.now === this.core) { this._free(this.now, ev, step); ev.push({ type: 'peel', cells: this.field, step }); return; }
      const first = this.starts[this.now];
      this._clear(first); ev.push({ type: 'open', cell: first, step }); step++;
    }
  }
  _free(depth, ev, step) {
    this.pieces.forEach((p, k) => {
      if (p.state || this.depth[p.cells[0]] !== depth) return;
      p.state = 'saved'; this.saved++;
      for (const j of p.cells) this._clear(j);
      ev.push({ type: 'loose', piece: k, cells: p.cells, step });
    });
  }

  /** A fair board for every shell; the player's first dig opens only the outer one. */
  _fill(first) {
    const all = [], work = [], rnd = random(this.seed ^ 0x77);
    for (this.now = 0; this.now < this.core; this.now++) {
      const mid = this.field.filter((i) => this.planes(i).length === 1), f = this.now ? mid[Math.floor(rnd() * mid.length)] : first;
      this.starts[this.now] = f;
      super._fill(f, this.now ? { ...this.level, hard: 0, digs: 0.1, opens: 0.6 } : this.level);
      all.push(...this.pieces); work.push(this.work);
    }
    all.push({ cells: this.field }); this.now = 0;
    this._set(all); this.work = work[0];
  }

  save() { return { ...super.save(), now: this.now, starts: this.starts }; }
  load(s) { if (!super.load(s)) return false; this.now = s.now; this.starts = s.starts; return true; }
}
