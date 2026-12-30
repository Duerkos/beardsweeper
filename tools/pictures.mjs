// Chooses which lines of the Onyx pictures show their number: run it after any change to
// src/pictures.js or tools/models/. Empty lines lose theirs first, because they give the
// outline away. What is left can be solved one line at a time.
// Writes src/clues.js for the drawings, and src/models.js: the models with their numbers.
//   node tools/pictures.mjs         all that changed
//   node tools/pictures.mjs all     everything again
import { writeFileSync, readdirSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { Picross } from '../src/picross.js';
import { SITES, LEVELS } from '../src/sites.js';
import { PICTURES } from '../src/pictures.js';
import { CLUES } from '../src/clues.js';
import { random, shuffle } from '../src/rules.js';

const site = SITES.find((s) => s.id === 'onyx'), KEEP = { cadet: 0.75, miner: 0.6, foreman: 0.55 }, LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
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
const rockOf = (p, id, k) => { const all = PICTURES[id], old = all[0]; all[0] = p; const r = new Picross(site, LEVEL[id], 0, ''); all[0] = old; r.which = k; return r; };

if (!isMainThread) parentPort.on('message', ({ k, m }) => {
  const model = pack(m.cells), r = rockOf({ ...m, model }, 'foreman', k), clues = choose(r, 'foreman', k), v = r.lines.filter((l) => l.shown);
  parentPort.postMessage({ k, out: { name: m.name, size: m.size, model, clues }, note: `${m.name.padEnd(22)} ${m.size.join('x').padEnd(9)} blocks ${r.n}, picture ${r.pieces[0].cells.length}, numbers ${v.length} of ${r.lines.length}, circles ${v.filter((l) => l.kind === 2).length}, squares ${v.filter((l) => l.kind === 3).length}, rounds ${r.solve()}${clues ? '' : ' NOT SOLVABLE'}` });
});
else {
  // The drawings. The numbers of Foreman are those of its old drawings, and stay.
  const out = {}, all = process.argv[2] === 'all';
  for (const id of ['cadet', 'miner']) out[id] = PICTURES[id].map((p, k) => {
    const size = site.size[id];
    if (p.art.length !== size[1] || p.art.some((t) => t.length !== size[0])) throw new Error(`${id} ${p.name}: not ${size[0]} by ${size[1]}`);
    const code = choose(new Picross(site, LEVEL[id], k, ''), id, k); if (!code) console.log('NOT SOLVABLE', id, p.name); return code;
  });
  out.foreman = CLUES.foreman;
  writeFileSync(new URL('../src/clues.js', import.meta.url), `// Written by tools/pictures.mjs: which lines of each picture show their number.\nexport const CLUES = ${JSON.stringify(out, null, 1).replaceAll('"', "'")};\n`);
  // The models. One whose shape and place are as before keeps its numbers.
  const { built } = await import('./models/kit.mjs');
  for (const f of readdirSync(new URL('./models/', import.meta.url)).sort()) if (f !== 'kit.mjs') await import('./models/' + f);
  const { createHash } = await import('node:crypto'), models = built(), before = new Map((PICTURES.foreman || []).map((p, k) => [k + p.from, p])), done = Array(models.length), todo = [];
  models.forEach((m, k) => {
    if (Math.max(...m.size) !== 15 || Math.min(...m.size) < 5) throw new Error(`${m.name} is ${m.size.join(' by ')}: the longest side must be 15, and no side under 5`);
    m.from = createHash('sha1').update(m.name + m.size + m.cells.join('')).digest('hex').slice(0, 8);
    const old = !all && before.get(k + m.from); if (old) done[k] = old; else todo.push(k);
  });
  const jobs = todo.length; let bad = 0;
  await Promise.all(Array.from({ length: Math.min(cpus().length, jobs) }, () => new Promise((end, fail) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const k = todo.shift(); if (k === undefined) { w.terminate(); end(); } else w.postMessage({ k, m: models[k] }); };
    w.on('message', ({ k, out: o, note }) => { console.log(String(k + 1).padStart(3), note); if (!o.clues) bad++; done[k] = { ...o, from: models[k].from }; next(); }); w.on('error', fail); next();
  })));
  writeFileSync(new URL('../src/models.js', import.meta.url), `// Written by tools/pictures.mjs from tools/models/: the pictures of Foreman. size is in\n// blocks. model has a colour for each block, in runs. clues: which lines show their number.\nexport const MODELS = [\n${done.map((m) => ` { name: ${JSON.stringify(m.name)}, size: [${m.size}], from: '${m.from}', model: '${m.model}', clues: '${m.clues}' },`).join('\n')}\n];\n`);
  console.log(`${models.length} models, ${jobs} new or changed, ${bad} not solvable`); if (bad) process.exitCode = 1;
}
