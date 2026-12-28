// Two rocks with other numbers than the classic one of rules.js.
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
