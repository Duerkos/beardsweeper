// How the rocks play out, for tuning: node tools/stats.mjs [rocks per kind]
import { SITES, LEVELS, rockOf } from '../src/sites.js';
const N = +process.argv[2] || 20;
for (const s of SITES.filter((s) => !process.argv[3] || s.id === process.argv[3])) for (const l of LEVELS) {
  const t = [], w = { digs: 0, thinks: 0, tries: 0, gems: 0 }; let fail = 0, n = 0, big = 0;
  for (let k = 0; k < N; k++) {
    const b = performance.now(), r = rockOf(s, l, k * 77 + 5), made = performance.now() - b; n = r.n;
    const starts = [...Array(n).keys()].filter((i) => r.geo.nb[i].length < 6), first = starts[k * 13 % starts.length];
    const a = performance.now();
    try { if (!s.rows) r.dig(first); } catch { fail++; continue; }
    t.push(performance.now() - a + made); w.digs += r.work.digs; w.thinks += r.work.thinks; w.tries += r.tries; w.gems += r.pieces.length;
    big += r.open.reduce((x, y) => x + y, 0);
  }
  const g = N - fail; t.sort((a, b) => a - b);
  console.log(s.id.padEnd(10), l.id.padEnd(8), 'blocks', n, 'gems', (w.gems / g).toFixed(1), 'digs', (w.digs / g).toFixed(1), 'first opens', (big / g).toFixed(1), 'thinks', (w.thinks / g).toFixed(1), 'tries', (w.tries / g).toFixed(1), 'ms', t[g >> 1]?.toFixed(0), 'max', t[g - 1]?.toFixed(0), 'fail', fail);
}
