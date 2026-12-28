// Three rocks with other numbers than the classic one of rules.js.
import { Rock, random, shuffle } from './rules.js';

/** Clear ice: a number counts along the six straight lines from its hole, all the
 *  way through the rock. */
export class Sight extends Rock {
  around(i) { return this.geo.line[i].flat(); }
}

/** The classic numbers, and every block has a colour. Each colour hides the same
 *  number of gems. A colour is made of whole columns, so the top shows them all. */
export const COLORS = 6;
export class Colors extends Rock {
  constructor(site, level, seed) {
    super(site, level, seed);
    const [a, , c] = this.geo.size, rnd = random(seed ^ 0x51), own = new Int8Array(a * c).fill(-1), size = Array(COLORS).fill(1);
    this.per = site.per[level.id];
    // Colours grow from one column each, the smallest first.
    shuffle([...own.keys()], rnd).slice(0, COLORS).forEach((k, i) => { own[k] = i; });
    for (let left = a * c - COLORS; left > 0;) {
      for (const k of [...size.keys()].sort((x, y) => size[x] - size[y])) {
        const next = [...own.keys()].filter((q) => own[q] < 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, z]) => { const u = q % a + x, v = Math.floor(q / a) + z; return u >= 0 && v >= 0 && u < a && v < c && own[v * a + u] === k; }));
        if (!next.length) continue;
        own[next[Math.floor(rnd() * next.length)]] = k; size[k]++; left--; break;
      }
    }
    this.color = this.geo.pos.map(([x, , z]) => own[z * a + x]);
  }
  /** The blocks of a colour that are still there. */
  ofColor(k) { return this.field.filter((i) => this.color[i] === k && !this.open[i]); }
  _choose(free, rnd) {
    const cells = shuffle(this.field.filter((i) => free[i]), rnd);
    return Array.from({ length: COLORS }, (_, k) => cells.filter((i) => this.color[i] === k).slice(0, this.per)).flat();
  }
  facts() {
    const list = super.facts();
    for (let k = 0; k < COLORS; k++) { const cells = this.ofColor(k); if (cells.length) list.push({ at: -2 - k, color: k, cells, n: cells.reduce((s, i) => s + this.gem[i], 0) }); }
    return list;
  }
}

/** A picross in 3D. The numbers are there from the start, on the outside: each counts
 *  the gems in the whole line of blocks behind it. The gems make one figure, the same
 *  left and right. It stays until all the rock around it is gone. */
export class Rows extends Rock {
  constructor(site, level, seed) {
    super(site, level, seed);
    this.lines = [];
    for (let axis = 0; axis < 3; axis++) this.geo.pos.forEach((p, i) => { if (!p[axis]) this.lines.push({ axis, cells: [i, ...this.geo.line[i][axis]].sort((x, y) => x - y) }); });
    this._fill(-1, { ...level, opens: 0.25, digs: 0.22, hard: 0 }); this.dug = true; this._settle([], 0);
  }
  around(i, axis = -1) { return i < 0 ? [] : axis < 0 ? this.geo.line[i].flat() : [i, ...this.geo.line[i][axis]]; }
  planes() { return []; }
  get cleared() { return this.done; }
  /** Does side d of a block carry a number: is it the first block of its line there? */
  outer(i, d) {
    if (this.open[i]) return false;
    for (let j = this.geo.side[i][d]; j >= 0; j = this.geo.side[j][d]) if (!this.open[j]) return false;
    return true;
  }
  /** Do two blocks lie in one line along this axis? */
  same(i, j, axis) { return i === j || this.geo.line[i][axis].includes(j); }
  /** A line without gems falls out. */
  _empty() { return this.lines.filter((l) => l.cells.every((i) => this.open[i] || !this.gem[i])).flatMap((l) => l.cells); }
  _held() { return this.field.some((i) => !this.open[i] && !this.gem[i]); }
  /** Grows a figure from the middle, both halves at once. */
  _choose(free, rnd, less) {
    const { geo } = this, [a, b, c] = geo.size, twin = (i) => { const [x, y, z] = geo.pos[i]; return geo.at(a - 1 - x, y, z); };
    const want = this.n * this.site.gems * this.level.gems * less, start = geo.at(a >> 1, Math.floor(rnd() * b), Math.floor(rnd() * c)), got = new Set([start, twin(start)]);
    while (got.size < want) {
      const next = [...got].flatMap((i) => geo.nb[i]).filter((i) => !got.has(i)), i = next[Math.floor(rnd() * next.length)];
      got.add(i); got.add(twin(i));
    }
    return [...got];
  }
  facts() {
    const list = super.facts();
    for (const { axis, cells } of this.lines) { const c = cells.filter((i) => !this.open[i]); if (c.length) list.unshift({ at: c[0], axis, cells: c, n: c.reduce((s, i) => s + this.gem[i], 0) }); }
    return list;
  }
}
