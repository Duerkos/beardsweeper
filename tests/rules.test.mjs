import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, LEVELS, rockOf } from '../src/sites.js';
const S = Object.fromEntries(SITES.map((s) => [s.id, s]));
import { PICTURES } from '../src/pictures.js';
import { DRAWINGS } from '../src/drawings.js';
import { Picross, isFlat } from '../src/picross.js';

const ROCKS = +process.env.ROCKS || 12;
const starts = (r) => [...Array(r.n).keys()].filter((i) => r.geo.nb[i].length < 6);

for (const site of SITES.filter((s) => !s.rows)) for (const level of LEVELS) test(`${site.id} ${level.id}: the hints alone clear every rock, with nothing broken`, () => {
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

test('a gem breaks when hit early, and comes loose with no rock on it', () => {
  const r = rockOf(S.glacia, LEVELS[1], 9); r.dig(starts(r)[0]);
  const p = r.pieces.findIndex((q) => !q.state && q.cells.some((i) => !r.open[i]));
  const ev = r.dig(r.pieces[p].cells.find((i) => !r.open[i]));
  assert.equal(ev[0].type, 'break'); assert.equal(r.broken, 1);
  assert.ok(r.pieces[p].cells.every((i) => r.open[i]));
  for (const q of r.pieces) if (!q.state) assert.ok(q.cells.some((i) => r.geo.nb[i].some((j) => !r.open[j] && !r.gem[j])), 'what is left still has rock on it');
});

test('any order of play stays fair, also with broken gems and wrong marks', () => {
  for (let k = 0; k < 25; k++) {
    const r = rockOf(S[['riverdale', 'glacia', 'ferrox', 'prisma', 'onyx'][k % 5]], LEVELS[1 + (k % 2)], k + 400), s = starts(r);
    r.dig(s[k % s.length]);
    let a = k * 7919 + 1; const rnd = (n) => (a = (a * 48271) % 2147483647) % n;
    for (let m = 0; m < 6 && !r.done; m++) { const t = [...Array(r.n).keys()].filter((i) => r.geo.nb[i].length < 6); r.dig(t[rnd(t.length)]); }
    let guard = 0;
    while (!r.done && guard++ < 900) { const h = r.hint(); assert.ok(h, 'seed ' + r.seed); for (const c of r.site.rows && h.kind !== 'wrong' ? h.cells : h.cells.slice(0, 1)) if (h.kind === 'mark' || h.kind === 'wrong') r.toggle(c); else r.dig(c); }
    assert.ok(r.done);
  }
});

test('a wrong mark is told, and a game can be kept', () => {
  const r = rockOf(S.ferrox, LEVELS[1], 21); r.dig(starts(r)[4]);
  const safe = [...Array(r.n).keys()].find((i) => !r.open[i] && !r.gem[i]);
  r.toggle(safe); assert.equal(r.hint().kind, 'wrong');
  const q = rockOf(S.ferrox, LEVELS[1], 21);
  assert.ok(q.load(JSON.parse(JSON.stringify(r.save()))));
  assert.deepEqual([...q.open], [...r.open]); assert.deepEqual([...q.gem], [...r.gem]); assert.deepEqual(q.hint(), r.hint());
});

test('surface numbers: each side is a normal board, and a solved shell shows the next', () => {
  const r = rockOf(S.ferrox, LEVELS[1], 5), mid = r.geo.at(2, 4, 2); r.dig(mid);
  assert.ok(r.now === 0 && r.planes(mid).length === 1 && r.planes(r.geo.at(0, 4, 0)).length === 3);
  assert.equal(r.around(mid, 1).length, 8); assert.ok(r.around(mid, 1).every((j) => r.geo.pos[j][1] === 4));
  let guard = 0, seen = new Set();
  while (!r.done && guard++ < 500) { seen.add(r.now); const h = r.hint(); if (h.kind === 'mark') r.toggle(h.cells[0]); else r.dig(h.cells[0]); }
  assert.ok(r.done && seen.size >= 1); assert.equal(r.now, r.core); assert.equal(r.pieces.at(-1).state, 'saved');
});

const solve = (r, look) => { let g = 0; while (!r.done && g++ < 900) { look?.(r); const h = r.hint(); if (h.kind === 'mark') r.toggle(h.cells[0]); else r.dig(h.cells[0]); } assert.ok(r.done); };

test('Glacia counts in straight lines only', () => {
  const r = rockOf(S.glacia, LEVELS[1], 5), mid = r.geo.at(2, 2, 2);
  assert.equal(r.around(mid).length, 12);
  assert.ok(r.around(mid).every((j) => r.geo.pos[j].filter((v) => v === 2).length === 2));
});

test('Prisma hides as many gems in every colour', () => {
  for (const [k, level] of LEVELS.entries()) {
    const r = rockOf(S.prisma, level, 40 + k), per = S.prisma.per[level.id]; r.dig(starts(r)[3]);
    for (let c = 0; c < 6; c++) assert.equal(r.pieces.filter((p) => r.color[p.cells[0]] === c).length, per);
    assert.deepEqual(rockOf(S.prisma, level, 40 + k).color, r.color);
  }
});

/** The hints alone find a picture, with true numbers and nothing cracked. */
function find(r, p, look) {
  look(r);
  for (const l of r.lines) { const t = l.cells.map((i) => r.gem[i]).join(''); assert.equal(l.n, t.replaceAll('0', '').length); assert.equal(l.kind, Math.min(3, (t.match(/1+/g) || []).length)); }
  let guard = 0;
  while (!r.done) { const t = r.hint(); assert.ok(t && guard++ < 1500, p.name); assert.equal(t.clues.length, 1); for (const c of t.cells) if (t.kind === 'mark') { assert.ok(r.gem[c]); r.toggle(c); } else { assert.ok(!r.gem[c]); r.dig(c); } }
  assert.equal(r.broken, 0);
}
const drawn = (p) => (r) => { const [w, h, d] = r.geo.size; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) assert.equal(Array.from({ length: d }, (_, z) => r.gem[r.geo.at(x, y, z)]).some(Boolean), p.art[h - 1 - y][x] !== '.', p.name + ' looks like its drawing'); };

for (const level of LEVELS) for (let part = 0; part < 4; part++) test(`Onyx ${level.id}: every picture can be found one line at a time, ${part + 1} of 4`, () => PICTURES[level.id].forEach((p, k) => {
  if (k % 4 !== part) return;
  // The hints take their time on the big ones: a tenth of the new ones is enough there.
  const r = rockOf(S.onyx, level, k); if (level.id === 'foreman' && k >= 200 && k % 10 !== part) assert.ok(r.solve(), p.name); else find(r, p, () => {});
}));
test('Onyx: a dig that began on a flat drawing goes on with it', () => LEVELS.forEach((level) => DRAWINGS[level.id].forEach((p, k) => {
  if (level.id !== 'foreman' || k % 6 === 5) return find(rockOf(S.onyx, level, k, undefined, true), p, drawn(p));
  assert.ok(rockOf(S.onyx, level, k, undefined, true).solve(), p.name);
})));

for (const [k, long, short] of [[0, 5, 3], [1, 10, 4], [2, 15, 5]]) test(`Onyx ${LEVELS[k].id}: every model has a real shape, ${long} blocks long and at least ${short} on every side`, () => PICTURES[LEVELS[k].id].forEach((p, seed) => {
  const r = new Picross(S.onyx, LEVELS[k], seed), { size, pos } = r.geo;
  assert.ok(Math.max(...size) === long && Math.min(...size) >= short, p.name + ' ' + size); assert.equal(r.paint.length, r.n);
  // Not one outline with the same depth everywhere: from every side, some lines through it have holes or ends.
  for (let a = 0; a < 3; a++) {
    const layers = Array(size[a]).fill(''); pos.forEach((q, i) => { layers[q[a]] += r.gem[i]; }); assert.ok(new Set(layers).size >= (k ? 3 : 2), `${p.name} is flat`); assert.ok(layers[0].includes('1') && layers.at(-1).includes('1'));
    const lines = r.lines.filter((l) => l.axis === a && l.n); assert.ok(lines.filter((l) => l.n === size[a]).length <= lines.length * 0.92, `${p.name} is flat`);
  }
}));

test('Onyx: a kept dig fits the picture it began on', () => {
  for (const [l, k] of [[0, 4], [1, 7], [2, 41]]) {
    const id = LEVELS[l].id, now = rockOf(S.onyx, LEVELS[l], k), old = rockOf(S.onyx, LEVELS[l], k, undefined, true);
    assert.ok(now.save().v === 3 && old.save().v === undefined && !isFlat(now.save(), id) && isFlat(old.save(), id));
    assert.equal(isFlat({ v: 2 }, id), l < 2, 'only Foreman had models with v 2'); assert.notEqual(now.n, old.n); assert.ok(!now.load(old.save()));
    old.dig([...old.gem].indexOf(0)); const kept = JSON.parse(JSON.stringify(old.save())), again = rockOf(S.onyx, LEVELS[l], k, undefined, isFlat(kept, id)); assert.ok(again.load(kept)); assert.deepEqual(again.open, old.open);
  }
});

test('Onyx: with one end known, a number marks all its blocks from there', () => {
  const r = new Picross(S.onyx, LEVELS[2], 0, ''), clear = () => { r.mark.fill(0); r.open.fill(0); };
  const l = r.lines.find((q) => q.kind === 1 && q.n > 2 && q.n < 10 && q.cells.length === 15 && !r.gem[q.cells[0]] && !r.gem[q.cells[14]]), first = l.cells.findIndex((c) => r.gem[c]), { cells, n } = l, marks = () => cells.map((c, k) => (r.mark[c] ? k : -1)).filter((k) => k >= 0);
  const run = (a) => Array.from({ length: n }, (_, k) => a + k);
  assert.deepEqual(r.fill(l), [], 'nothing is known yet');
  r.toggle(cells[0]); assert.equal(r.chord(cells[0], l.axis)[0].type, 'marks'); assert.deepEqual(marks(), run(0), 'from the edge of the rock');
  clear(); r.toggle(cells[14]); r.fill(l); assert.deepEqual(marks(), run(15 - n), 'from the other edge');
  clear(); for (let k = 0; k < first; k++) r.open[cells[k]] = 1; r.toggle(cells[first]); r.fill(l); assert.deepEqual(marks(), run(first), 'from a block with nothing before it'); assert.ok(run(first).every((k) => r.gem[cells[k]]));
  assert.equal(r.chord(cells[first], l.axis).filter((e) => e.type === 'open').length, 15 - first - n, 'the next tap digs the rest');
  clear(); r.toggle(cells[6]); assert.deepEqual(r.fill(l), [], 'a mark in the middle is no end');
  clear(); r.toggle(cells[0]); r.toggle(cells[14]); assert.equal(r.fill(l)[0].type, 'clash'); assert.deepEqual(marks(), [0, 14]);
  clear(); r.toggle(cells[0]); r.open[cells[2]] = 1; assert.equal(r.fill(l)[0].type, 'clash', 'a hole in the way');
  clear(); const two = r.lines.find((q) => q.kind === 2); r.toggle(two.cells[0]); assert.deepEqual(r.fill(two), [], 'two pieces: the end says too little');
});

test('Onyx: enough pictures, all different, and the first ones stay where old saves expect them', () => {
  const { cadet, miner, foreman } = PICTURES;
  assert.ok(cadet.length >= 200 && miner.length >= 300 && foreman.length >= 1000);
  for (const l of [cadet, miner, foreman]) { assert.equal(new Set(l.map((p) => p.name)).size, l.length); assert.equal(new Set(l.map((p) => p.model)).size, l.length); }
  for (const l in DRAWINGS) DRAWINGS[l].forEach((p, k) => { if (l !== 'foreman') assert.equal(PICTURES[l][k].name, p.name); });
  assert.deepEqual(foreman.slice(0, 6).map((p) => p.name), ['A butterfly', 'A cat', 'A miner', 'A castle', 'A ship', 'A long neck']);
  assert.equal(foreman[41].name, 'A dungeon key'); assert.equal(foreman[107].name, 'A smiling sun'); assert.equal(DRAWINGS.foreman.length, 108); assert.equal(foreman[199].name, 'A beehive');
  assert.equal(cadet[11].name, 'A skull'); assert.equal(miner[9].name, 'A snowman');
});

test('Onyx: a number digs or marks the rest of its line, and a picture block only cracks', () => {
  const r = new Picross(S.onyx, LEVELS[0], 0, ''), l = r.lines.find((q) => q.n && q.n < q.cells.length), i = l.cells[0], gems = l.cells.filter((c) => r.gem[c]);
  assert.deepEqual(r.chord(i, l.axis), []);
  for (const c of gems) r.toggle(c);
  assert.equal(r.chord(i, l.axis).filter((e) => e.type === 'open').length, l.cells.length - l.n); assert.ok(gems.every((c) => !r.open[c]));
  for (const c of gems) r.toggle(c);
  assert.equal(r.chord(gems[0], l.axis)[0].type, 'marks'); assert.ok(gems.every((c) => r.mark[c]));
  r.toggle(gems[0]); assert.equal(r.dig(gems[0])[0].type, 'crack'); assert.ok(r.broken === 1 && r.mark[gems[0]] && !r.open[gems[0]]);
});

test('one number is enough to be sure of a gem', () => {
  const r = rockOf(S.riverdale, LEVELS[0], 3); r.dig(0);
  for (let i = 0; i < r.n; i++) if (!r.open[i]) {
    const by = r.field.some((j) => r.open[j] && r.around(j).includes(i) && r.zone(j).length === r.number(j));
    assert.equal(!!r.sure(i), by); if (by) assert.ok(r.gem[i]);
  }
  const p = rockOf(S.onyx, LEVELS[0], 0); let sure = 0;
  for (let i = 0; i < p.n; i++) if (p.sure(i)) { sure++; assert.ok(p.gem[i]); }
  assert.ok(sure > 0);
});

test('Onyx: every picture has a word of its own that does not give it away', () => {
  const all = Object.values(PICTURES).flat().map((p) => p.word.toLowerCase()); assert.equal(new Set(all).size, all.length);
  for (const { name, word } of Object.values(PICTURES).flat()) { const w = word.toLowerCase(); assert.ok(/^[a-z]{2,10}$/.test(w) && !name.toLowerCase().split(/[ -]/).some((x) => x.length > 2 && (x.includes(w) || w.includes(x))), name); }
});
