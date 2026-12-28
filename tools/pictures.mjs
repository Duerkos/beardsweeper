// Chooses which lines of the Onyx pictures show their number, and writes src/clues.js:
// run it after any change to src/pictures.js. Empty lines lose theirs first, because
// they give the outline away. What is left can be solved one line at a time.
import { writeFileSync, existsSync } from 'node:fs';
const file = new URL('../src/clues.js', import.meta.url);
if (!existsSync(file)) writeFileSync(file, 'export const CLUES = { cadet: [], miner: [], foreman: [] };\n');
const { Picross } = await import('../src/picross.js'), { SITES, LEVELS } = await import('../src/sites.js'), { PICTURES } = await import('../src/pictures.js'), { random, shuffle } = await import('../src/rules.js');
const site = SITES.find((s) => s.id === 'onyx'), KEEP = { cadet: 0.75, miner: 0.6, foreman: 0.55 }, out = {};
for (const level of LEVELS) out[level.id] = PICTURES[level.id].map((p, k) => {
  const r = new Picross(site, level, k, ''), rnd = random(k * 31 + 7), size = site.size[level.id];
  if (p.art.length !== size[1] || p.art.some((t) => t.length !== size[0])) throw new Error(`${level.id} ${p.name}: not ${size[0]} by ${size[1]}`);
  if (!r.solve()) { console.log('NOT SOLVABLE', level.id, p.name); return ''; }
  const start = performance.now(), order = shuffle([...r.lines], rnd).sort((a, b) => (b.n === 0 ? 1 + (b.axis === 2) : 0) - (a.n === 0 ? 1 + (a.axis === 2) : 0));
  let shown = r.lines.length;
  for (const l of order) { if (l.n && shown <= r.lines.length * KEEP[level.id]) break; l.shown = false; if (r.solve()) shown--; else l.shown = true; }
  const v = r.lines.filter((l) => l.shown);
  console.log(level.id.padEnd(8), p.name.padEnd(16), 'blocks', r.n, 'picture', r.pieces[0].cells.length, 'numbers', shown, 'of', r.lines.length, 'zeros', v.filter((l) => !l.n).length, 'circles', v.filter((l) => l.kind === 2).length, 'squares', v.filter((l) => l.kind === 3).length, 'rounds', r.solve(), Math.round(performance.now() - start) + ' ms');
  let code = ''; for (let q = 0; q < r.lines.length; q += 4) code += [0, 1, 2, 3].reduce((s, j) => s | (r.lines[q + j]?.shown ? 1 << j : 0), 0).toString(16);
  return code;
});
writeFileSync(file, `// Written by tools/pictures.mjs: which lines of each picture show their number.\nexport const CLUES = ${JSON.stringify(out, null, 1).replaceAll('"', "'")};\n`);
