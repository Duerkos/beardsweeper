// Builds the pictures of Onyx from tools/models/ into src/models.js, and chooses which of
// their lines show a number: run it after any change there. Empty lines lose theirs first,
// because they give the outline away. What is left can be solved one line at a time.
//   node tools/pictures.mjs         all that changed
//   node tools/pictures.mjs all     everything again
// It stops when a model is flat, too small, too much like another, or not solvable.
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { Picross } from '../src/picross.js';
import { SITES, LEVELS } from '../src/sites.js';
import { PICTURES } from '../src/pictures.js';
import { random, shuffle } from '../src/rules.js';

const site = SITES.find((s) => s.id === 'onyx'), KEEP = { cadet: 0.75, miner: 0.6, foreman: 0.55 }, LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
/** How long the longest side is, and how short the shortest one may be. */
const LONG = { cadet: 5, miner: 10, foreman: 15 }, SHORT = { cadet: 3, miner: 4, foreman: 5 };
const pack = (cells) => cells.join('').replace(/(.)\1+/g, (t, c) => t.length + c);

/** The numbers to show, as a code of four lines a letter, or '' if it can not be solved. */
function choose(r, id, k) {
  if (!r.solve()) return '';
  const order = shuffle([...r.lines], random(k * 31 + 7)).sort((a, b) => (b.n === 0 ? 1 + (b.axis === 2) : 0) - (a.n === 0 ? 1 + (a.axis === 2) : 0));
  let shown = r.lines.length;
  for (const l of order) { if (l.n && shown <= r.lines.length * KEEP[id]) break; l.shown = false; if (r.solve()) shown--; else l.shown = true; }
  let code = ''; for (let q = 0; q < r.lines.length; q += 4) code += [0, 1, 2, 3].reduce((s, j) => s | (r.lines[q + j]?.shown ? 1 << j : 0), 0).toString(16);
  return code;
}

if (!isMainThread) parentPort.on('message', ({ id, k, m }) => {
  PICTURES[id][0] = m; const r = new Picross(site, LEVEL[id], 0, ''), clues = choose(r, id, k), v = r.lines.filter((l) => l.shown);
  parentPort.postMessage({ id, k, clues, note: `${m.name.padEnd(26)} ${m.size.join('x').padEnd(9)} picture ${r.pieces[0].cells.length} of ${r.n}, numbers ${v.length} of ${r.lines.length}, circles ${v.filter((l) => l.kind === 2).length}, squares ${v.filter((l) => l.kind === 3).length}, rounds ${r.solve()}${clues ? '' : ' NOT SOLVABLE'}` });
});
else {
  const dir = new URL('./models/', import.meta.url), files = readdirSync(dir).sort(), all = { cadet: [], miner: [], foreman: [] };
  // The first 200 of Foreman are code, all the others are text.
  const { built } = await import('./models/kit.mjs'), { WORDS } = await import('./models/words.mjs'), { read } = await import('./models/text.mjs');
  for (const f of files) if (/^[a-e]\.mjs$/.test(f)) await import('./models/' + f);
  built().forEach((m, k) => all.foreman.push({ ...m, hint: WORDS[k] }));
  for (const f of files) if (f.endsWith('.txt')) { const id = /^[a-z]+/.exec(f)[0]; all[id].push(...read(readFileSync(new URL(f, dir), 'utf8'), id)); }

  const todo = [], out = {}, wrong = [];
  for (const id in all) {
    const before = process.argv[2] === 'all' ? [] : PICTURES[id], grids = [];
    out[id] = all[id].map((m, k) => {
      const [w, h, d] = m.size, on = m.cells.map((c) => c !== '.');
      if (Math.max(w, h, d) !== LONG[id] || Math.min(w, h, d) < SHORT[id]) wrong.push(`${id} ${m.name} is ${m.size.join(' by ')}`);
      // Flat: from some side, nearly all its lines are the same as those of one outline.
      for (const [len, step, starts] of [[w, 1, (i) => i % w === 0], [d, w, (i) => i % (w * d) < w], [h, w * d, (i) => i < w * d]]) {
        let lines = 0, full = 0; on.forEach((_, i) => { if (!starts(i)) return; let n = 0; for (let j = 0; j < len; j++) n += on[i + j * step]; lines += n > 0; full += n === len; });
        if (full > lines * 0.92) wrong.push(`${id} ${m.name} is flat`);
      }
      // How much is the same as in an earlier one, middle on middle?
      const set = new Set(); on.forEach((x, i) => { if (x) set.add((2 * (i % w) - w + 1 >> 1) + 20 + 50 * ((i / (w * d) | 0) + 50 * ((2 * ((i / w | 0) % d) - d + 1 >> 1) + 20))); });
      grids.forEach((g, j) => { if (Math.min(g.size, set.size) < 0.85 * Math.max(g.size, set.size)) return; let n = 0; for (const q of set) n += g.has(q); const s = n / (g.size + set.size - n); if (s > 0.88) wrong.push(`${id} ${m.name} is too much like ${all[id][j].name}: ${s.toFixed(2)}`); });
      grids.push(set);
      const model = pack(m.cells), old = before[k], p = { name: m.name, word: m.hint, size: m.size, model, clues: '' };
      if (old?.name === m.name && old.model === model && old.size.join() === m.size.join()) p.clues = old.clues; else todo.push([id, k]);
      return p;
    });
  }
  if (wrong.length) { console.log(wrong.join('\n')); process.exit(1); }
  const jobs = todo.length; let bad = 0;
  await Promise.all(Array.from({ length: Math.min(cpus().length, jobs) }, () => new Promise((end, fail) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const t = todo.shift(); if (!t) { w.terminate(); end(); } else w.postMessage({ id: t[0], k: t[1], m: out[t[0]][t[1]] }); };
    w.on('message', ({ id, k, clues, note }) => { console.log(id, String(k + 1).padStart(4), note); if (!clues) bad++; out[id][k].clues = clues; next(); }); w.on('error', fail); next();
  })));
  const text = (id) => ` ${id}: \`\n${out[id].map((p) => [p.name, p.word, p.size.join('x'), p.model, p.clues].join('|')).join('\n')}\n\`,`;
  writeFileSync(new URL('../src/models.js', import.meta.url), `// Written by tools/pictures.mjs from tools/models/: see src/pictures.js.\nexport const MODELS = {\n${Object.keys(out).map(text).join('\n')}\n};\n`);
  console.log(`${Object.values(out).map((l) => l.length).join(' + ')} models, ${jobs} new or changed, ${bad} not solvable`); if (bad) process.exitCode = 1;
}
