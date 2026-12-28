import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, LEVELS, rockOf } from '../src/sites.js';

const ROCKS = +process.env.ROCKS || 12;
const starts = (r) => [...Array(r.n).keys()].filter((i) => r.geo.nb[i].length < 6);

for (const site of SITES) for (const level of LEVELS) test(`${site.id} ${level.id}: the hints alone clear every rock, with nothing broken`, () => {
  for (let k = 0; k < ROCKS; k++) {
    const r = rockOf(site, level, k * 101 + 7), s = starts(r), first = s[(k * 37) % s.length];
    if (!site.rows) r.dig(first);
    assert.equal(r.broken, 0, 'the first dig is safe');
    assert.ok(site.rows || r.open[first]); assert.ok(!r.done);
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

test('a gem breaks when hit early, and comes loose with no rock on it', () => {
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

const solve = (r, look) => { let g = 0; while (!r.done && g++ < 900) { look?.(r); const h = r.hint(); if (h.kind === 'mark') r.toggle(h.cells[0]); else r.dig(h.cells[0]); } assert.ok(r.done); };

test('Glacia counts in straight lines only', () => {
  const r = rockOf(SITES[1], LEVELS[1], 5), mid = r.geo.at(2, 2, 2);
  assert.equal(r.around(mid).length, 12);
  assert.ok(r.around(mid).every((j) => r.geo.pos[j].filter((v) => v === 2).length === 2));
});

test('Prisma hides as many gems in every colour', () => {
  for (const [k, level] of LEVELS.entries()) {
    const r = rockOf(SITES[3], level, 40 + k), per = SITES[3].per[level.id]; r.dig(starts(r)[3]);
    for (let c = 0; c < 6; c++) assert.equal(r.pieces.filter((p) => r.color[p.cells[0]] === c).length, per);
    assert.deepEqual(rockOf(SITES[3], level, 40 + k).color, r.color);
  }
});

test('Onyx has a number at both ends of every line, true all the way', () => {
  const r = rockOf(SITES[4], LEVELS[1], 8);
  assert.ok(r.pieces.every((p) => { const [x, y, z] = r.geo.pos[p.cells[0]]; return r.gem[r.geo.at(3 - x, y, z)]; }), 'the figure has two like halves');
  solve(r, () => { for (const f of r.facts()) if (f.at >= 0) {
    assert.ok(f.n > 0, 'an empty line falls out');
    for (const d of [0, 1]) assert.equal(f.cells.filter((i) => r.outer(i, f.axis * 2 + d)).length, 1);
    for (const i of f.cells) assert.equal(r.number(i, f.axis), f.n);
  } });
});
