import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, LEVELS, rockOf } from '../src/sites.js';
import { encode, decode, join } from '../src/transfer.js';

const empty = () => ({ best: {}, pictures: {}, marks: {}, runs: {}, at: {}, seen: {}, met: false, rules: false });
const dig = (id, level, seed, time) => {
  const site = SITES.find((s) => s.id === id), r = rockOf(site, LEVELS.find((l) => l.id === level), seed);
  if (site.rows) r.open[r.gem.indexOf(0)] = 1; else r.dig(0);
  return { site: id, level, rock: JSON.parse(JSON.stringify(r.save())), time, helped: 0, free: false };
};
const full = () => ({ ...empty(), best: { ferroxcadet: { stars: 2, time: 50.5 } }, pictures: { cadet: [0, 3] }, marks: { cadet: { 3: [3, 40] } }, at: { cadet: 1 }, seen: { ferrox: 1 }, met: true, rules: true,
  runs: { ...Object.fromEntries(SITES.filter((s) => !s.rows).map((s) => [s.id + 'miner', dig(s.id, 'miner', 4000000007, 30)])), 'onyxforeman:7': dig('onyx', 'foreman', 7, 90) } });

test('a save comes back whole from its text, line breaks or not', async () => {
  const s = full(), text = await encode({ ...s, sound: false, site: 'glacia' });
  assert.match(text, /^BEARD1\.[\w-]+$/);
  assert.deepEqual(await decode(text), s);
  assert.deepEqual(await decode(' ' + text.replace(/.{60}/g, '$&\n')), s);
  for (const run of Object.values((await decode(text)).runs)) assert.ok(rockOf(SITES.find((q) => q.id === run.site), LEVELS.find((l) => l.id === run.level), run.rock.seed).load(run.rock), run.site + ' goes on');
});
test('a text that is no save gives nothing', async () => {
  const text = await encode(full());
  for (const t of ['', 'hello', text.slice(0, -20), text.slice(5), 'BEARD0.' + btoa('[1]'), 'BEARD0.' + btoa('null')]) assert.equal(await decode(t), null, t.slice(0, 20));
});
test('what makes no sense in a save is left out', async () => {
  const bad = '<img src=x>', s = full();
  s.best = { ferroxcadet: { stars: bad, time: 1 }, nowhere: { stars: 3, time: 1 }, prismaminer: { stars: 3, time: bad } };
  s.pictures = { cadet: [bad, 999, -1, 2], other: [1] }; s.marks = { cadet: { 2: [bad, 1] } }; s.at = { cadet: bad };
  s.runs.ferroxminer.rock.pieces = [{ cells: [99999] }]; s.runs.prismaminer.rock.open = bad; s.runs.glaciaminer.rock.pieces = undefined; s.runs[bad] = s.runs.riverdaleminer;
  const got = await decode(await encode(s));
  assert.deepEqual(got.best, {}); assert.deepEqual(got.pictures, { cadet: [2] }); assert.deepEqual(got.marks, {}); assert.deepEqual(got.at, {});
  assert.deepEqual(Object.keys(got.runs).sort(), ['onyxforeman:7', 'riverdaleminer']);
});
test('two saves become the best of both, and the same one twice changes nothing', () => {
  const a = { ...full(), best: { ferroxcadet: { stars: 3, time: 80 } }, pictures: { cadet: [1] }, at: { cadet: 0 }, sound: false }, long = dig('prisma', 'miner', 5, 31); a.runs = { prismaminer: long, riverdaleminer: dig('riverdale', 'miner', 5, 2) };
  const b = full(), one = join(a, b);
  assert.deepEqual(one.best.ferroxcadet, { stars: 3, time: 50.5 }); assert.deepEqual(one.pictures.cadet, [1, 0, 3]); assert.deepEqual(one.marks.cadet[3], [3, 40]);
  assert.equal(one.runs.prismaminer, long); assert.equal(one.runs.riverdaleminer.time, 30); assert.equal(one.sound, false);
  assert.equal(one.at.cadet, undefined, 'both chosen ones are found: the first one left is next');
  const before = structuredClone(one); assert.deepEqual(join(one, full()), before);
});
