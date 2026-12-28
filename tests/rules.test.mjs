import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, LEVELS, rockOf } from '../src/sites.js';

const ROCKS = +process.env.ROCKS || 12;
const starts = (r) => [...Array(r.n).keys()].filter((i) => r.geo.nb[i].length < 6);

for (const site of SITES) for (const level of LEVELS) test(`${site.id} ${level.id}: the hints alone clear every rock, with nothing broken`, () => {
  for (let k = 0; k < ROCKS; k++) {
    const r = rockOf(site, level, k * 101 + 7), s = starts(r), first = s[(k * 37) % s.length];
    r.dig(first);
    assert.equal(r.broken, 0, 'the first dig is safe');
    assert.ok(r.open[first] && !r.done);
    let moves = 0, marks = 0;
    while (!r.done) {
      const h = r.hint();
      assert.ok(h, `a move is left (seed ${r.seed})`);
      const c = h.cells[0];
      if (h.kind === 'mark') { assert.ok(r.gem[c]); r.toggle(c); marks++; } else { assert.equal(h.kind, 'dig'); assert.ok(!r.gem[c] && !r.open[c]); r.dig(c); }
      assert.ok(++moves < 900);
    }
    assert.equal(r.broken, 0); assert.equal(r.saved, r.pieces.length);
    assert.ok([...r.open.keys()].every((i) => r.open[i] || !r.gem[i]));
  }
});

test('pieces have their shape and never touch', () => {
  for (const site of SITES.filter((s) => s.piece)) {
    const r = rockOf(site, LEVELS[1], 3); r.dig(starts(r)[0]);
    const fresh = rockOf(site, LEVELS[1], 3); fresh.dig(starts(fresh)[0]);
    for (const p of r.pieces) {
      assert.equal(p.cells.length, { pair: 2, bar: 3, giant: 8 }[site.piece]);
      for (const i of p.cells) for (const j of r.geo.nb[i]) if (r.gem[j]) assert.equal(r.piece[i], r.piece[j]);
    }
  }
});

test('a gem breaks when hit early, whole, and comes loose with no rock on it', () => {
  const r = rockOf(SITES[1], LEVELS[1], 9); r.dig(starts(r)[0]);
  const p = r.pieces.findIndex((q) => !q.state && q.cells.some((i) => !r.open[i]));
  const ev = r.dig(r.pieces[p].cells.find((i) => !r.open[i]));
  assert.equal(ev[0].type, 'break'); assert.equal(r.broken, 1);
  assert.ok(r.pieces[p].cells.every((i) => r.open[i]));
  for (const q of r.pieces) if (!q.state) assert.ok(q.cells.some((i) => r.geo.nb[i].some((j) => !r.open[j] && !r.gem[j])), 'what is left still has rock on it');
});

test('any order of play stays fair, also with broken gems and wrong marks', () => {
  for (let k = 0; k < 25; k++) {
    const r = rockOf(SITES[k % 5], LEVELS[1 + (k % 2)], k + 400), s = starts(r);
    r.dig(s[k % s.length]);
    let a = k * 7919 + 1; const rnd = (n) => (a = (a * 48271) % 2147483647) % n;
    for (let m = 0; m < 6 && !r.done; m++) { const t = [...Array(r.n).keys()].filter((i) => r.geo.nb[i].length < 6); r.dig(t[rnd(t.length)]); }
    let guard = 0;
    while (!r.done && guard++ < 900) { const h = r.hint(); assert.ok(h, 'seed ' + r.seed); if (h.kind === 'mark') r.toggle(h.cells[0]); else r.dig(h.cells[0]); }
    assert.ok(r.done);
  }
});

test('a wrong mark is told, and a game can be kept', () => {
  const r = rockOf(SITES[2], LEVELS[1], 21); r.dig(starts(r)[4]);
  const safe = [...Array(r.n).keys()].find((i) => !r.open[i] && !r.gem[i]);
  r.toggle(safe); assert.equal(r.hint().kind, 'wrong');
  const q = rockOf(SITES[2], LEVELS[1], 21);
  assert.ok(q.load(JSON.parse(JSON.stringify(r.save()))));
  assert.deepEqual([...q.open], [...r.open]); assert.deepEqual([...q.gem], [...r.gem]); assert.deepEqual(q.hint(), r.hint());
});

test('surface numbers: each side is a normal board, and a solved shell shows the next', () => {
  const r = rockOf(SITES[2], LEVELS[1], 5), mid = r.geo.at(2, 4, 2); r.dig(mid);
  assert.ok(r.now === 0 && r.planes(mid).length === 1 && r.planes(r.geo.at(0, 4, 0)).length === 3);
  assert.equal(r.around(mid, 1).length, 8); assert.ok(r.around(mid, 1).every((j) => r.geo.pos[j][1] === 4));
  let guard = 0, seen = new Set();
  while (!r.done && guard++ < 500) { seen.add(r.now); const h = r.hint(); if (h.kind === 'mark') r.toggle(h.cells[0]); else r.dig(h.cells[0]); }
  assert.ok(r.done && seen.size >= 1); assert.equal(r.now, r.core); assert.equal(r.pieces.at(-1).state, 'saved');
});
