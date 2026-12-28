import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, LEVELS } from '../src/sites.js';
import { Rock, UNKNOWN } from '../src/rules.js';

const ROCKS = +process.env.ROCKS || 12;
const starts = (r) => [...Array(r.n).keys()].filter((i) => r.reachable(i) && !r.steel[i]);

for (const site of SITES) for (const level of LEVELS) test(`${site.id} ${level.id}: the hints alone clear every rock, with nothing broken`, () => {
  for (let k = 0; k < ROCKS; k++) {
    const r = new Rock(site, level, k * 101 + 7), s = starts(r), first = s[(k * 37) % s.length];
    r.dig(first);
    assert.equal(r.broken, 0, 'the first dig is safe');
    assert.ok(r.open[first] && !r.done);
    let moves = 0, marks = 0;
    while (!r.done) {
      const h = r.hint();
      assert.ok(h, `a move is left (seed ${r.seed})`);
      const c = h.cells[0];
      if (h.kind === 'mark') { assert.ok(r.gem[c]); r.toggle(c); marks++; } else { assert.equal(h.kind, 'dig'); assert.ok(!r.gem[c] && r.reachable(c)); r.dig(c); }
      assert.ok(++moves < 900);
    }
    assert.equal(r.broken, 0); assert.equal(r.saved, r.pieces.length);
    assert.ok([...r.open.keys()].every((i) => r.open[i] || r.steel[i] || !r.gem[i]));
  }
});

test('pieces have their shape and never touch', () => {
  for (const site of SITES.filter((s) => s.piece)) {
    const r = new Rock(site, LEVELS[1], 3); r.dig(starts(r)[0]);
    const fresh = new Rock(site, LEVELS[1], 3); fresh.dig(starts(fresh)[0]);
    for (const p of r.pieces) {
      assert.equal(p.cells.length, site.piece === 'pair' ? 2 : 8);
      for (const i of p.cells) for (const j of r.geo.nb[i]) if (r.gem[j]) assert.equal(r.piece[i], r.piece[j]);
    }
  }
});

test('a gem breaks when hit early, whole, and comes loose with no rock on it', () => {
  const r = new Rock(SITES[1], LEVELS[1], 9); r.dig(starts(r)[0]);
  const p = r.pieces.findIndex((q) => !q.state && q.cells.some((i) => r.reachable(i)));
  const ev = r.dig(r.pieces[p].cells.find((i) => r.reachable(i)));
  assert.equal(ev[0].type, 'break'); assert.equal(r.broken, 1);
  assert.ok(r.pieces[p].cells.every((i) => r.open[i]));
  for (const q of r.pieces) if (!q.state) assert.ok(q.cells.some((i) => r.geo.nb[i].some((j) => !r.open[j] && !r.gem[j] && !r.steel[j])), 'what is left still has rock on it');
});

test('any order of play stays fair, also with broken gems and wrong marks', () => {
  for (let k = 0; k < 25; k++) {
    const r = new Rock(SITES[k % 5], LEVELS[1 + (k % 2)], k + 400), s = starts(r);
    r.dig(s[k % s.length]);
    let a = k * 7919 + 1; const rnd = (n) => (a = (a * 48271) % 2147483647) % n;
    for (let m = 0; m < 6 && !r.done; m++) { const t = [...Array(r.n).keys()].filter((i) => r.reachable(i) && !r.steel[i]); r.dig(t[rnd(t.length)]); }
    let guard = 0;
    while (!r.done && guard++ < 900) { const h = r.hint(); assert.ok(h, 'seed ' + r.seed); if (h.kind === 'mark') r.toggle(h.cells[0]); else r.dig(h.cells[0]); }
    assert.ok(r.done);
  }
});

test('a wrong mark is told, and a game can be kept', () => {
  const r = new Rock(SITES[2], LEVELS[1], 21); r.dig(starts(r)[4]);
  const safe = [...Array(r.n).keys()].find((i) => !r.open[i] && !r.gem[i] && !r.steel[i]);
  r.toggle(safe); assert.equal(r.hint().kind, 'wrong');
  const q = new Rock(SITES[2], LEVELS[1], 21);
  assert.ok(q.load(JSON.parse(JSON.stringify(r.save()))));
  assert.deepEqual([...q.open], [...r.open]); assert.deepEqual([...q.gem], [...r.gem]); assert.deepEqual(q.hint(), r.hint());
  assert.equal(UNKNOWN, 0);
});
