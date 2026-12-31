import test from 'node:test';
import assert from 'node:assert/strict';
import { TALK, HERE, WORD } from '../src/chatter.js';
import { SITES } from '../src/sites.js';

const DWARVES = ['leader', 'blaster', 'grumpy'];
test('every dwarf has his lines, for every rock and moment, and they fit', () => {
  for (const s of SITES) for (const d of DWARVES) assert.ok(HERE[s.id][d], s.id + ' ' + d);
  for (const [k, w] of Object.entries(WORD)) for (const d of DWARVES) assert.ok(w[d].length, k + ' ' + d);
  const all = [TALK, WORD].flatMap((o) => Object.values(o).flatMap((v) => (Array.isArray(v) ? v : Object.values(v).flat()))).concat(Object.values(HERE).flatMap((h) => Object.values(h)));
  for (const t of all) assert.ok(t.length <= 48 && !/picross/i.test(t), t);
  assert.equal(new Set(all).size, all.length, 'no line twice');
});
