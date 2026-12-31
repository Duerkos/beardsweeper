// The game: screens, touch, and one rock from the first block to the last gem.
import { SITES, LEVELS, rockOf } from './sites.js';
import { View } from './view.js';
import { LOOKS, HUES, RUBY } from './look.js';
import { PICTURES, PAINT } from './pictures.js';
import { DRAWINGS } from './drawings.js';
import { unpack, isFlat } from './picross.js';
import { cubeIcon, rubyIcon, faceIcons, RING, BOX, ASK } from './tiles.js';
import { TALK, HERE, WORD } from './chatter.js';
import { DWARVES } from './dwarf.js';
import { encode, decode, join } from './transfer.js';
import { wake, setSound, play, crumble, music, playing as heard } from './audio.js';
import { VIEWS, canTurn, canFill, setView, toggleFull, watchView } from './phone.js';
import { IMAGES, SOUNDS, LICENSE } from 'assets';

const $ = (id) => document.getElementById(id);
const LIMIT = 3, LESSON = 9;
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const STAR = (yes) => `<svg viewBox="0 0 24 24" class="${yes ? '' : 'no'}"><path fill="currentColor" stroke="#0b0e16" stroke-width="1.5" d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.300 3.500 1.300-7.200-5.200-5 7.100-.9z"/></svg>`;
const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((k) => STAR(n >= k)).join('')}</span>`;
const SHARD = (on) => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M6 3h12l5 7-11 12L1 10z" fill="currentColor"/><path d="M13 2l-3 7 4 3-4 4 2 6" fill="none" stroke="#0b0e16" stroke-width="2.200"/></svg>`;

// --- What is kept between visits ---------------------------------------------
const KEY = 'block-sweeper-4', OLD = 'block-sweeper-3';
let saved = { best: {}, site: 'ferrox', level: 'cadet', sound: true, volume: 1, music: 1, effects: 1, view: 'portrait', met: false, runs: {}, at: {}, marks: {} };
try {
  const old = localStorage.getItem(KEY) ? null : JSON.parse(localStorage.getItem(OLD));
  saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY)), ...old };
  // Three rocks became other puzzles: their old stars and digs do not count.
  if (old) { const same = (k) => /^(riverdale|ferrox)/.test(k); saved.best = Object.fromEntries(Object.entries(saved.best).filter(([k]) => same(k))); if (saved.run && !same(saved.run.site)) saved.run = null; }
  // Onyx got pictures.
  if (!saved.pictures) { saved.pictures = {}; for (const l of ['cadet', 'miner', 'foreman']) delete saved.best['onyx' + l]; if (saved.run?.site === 'onyx') saved.run = null; }
} catch { /* a private window */ }
saved.pictures ||= {};
const DIALS = { volume: 'Volume', music: 'Music', effects: 'Effects' };
for (const k in DIALS) if (!(saved[k] >= 0 && saved[k] <= 1)) saved[k] = 1;
if (!VIEWS[saved.view]) saved.view = 'portrait';
// One dig is kept for every rock and level, and for every picture. Until 2026-12-30 it was one in all.
if (saved.run) {
  const { site: s, level: l, rock: k } = saved.run, all = isFlat(k, l) ? DRAWINGS : PICTURES;
  if (s === 'onyx') saved.at[l] = k.seed % all[l].length;
  saved.runs[s + l + (s === 'onyx' ? ':' + saved.at[l] : '')] ||= saved.run;
}
delete saved.run;
saved.seen ||= Object.fromEntries(SITES.filter((s) => LEVELS.some((l) => saved.best[s.id + l.id])).map((s) => [s.id, 1])); // Rocks whose rule was read.
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* the same */ } };
const key = (s = site) => s.id + level.id;
/** Where the dig of a rock is kept. Each picture of Onyx has its own. */
const runKey = (s = site) => key(s) + (s.rows ? ':' + current() : '');
/** The pictures found at this level, and the one to dig: as chosen, or the first one not found yet. */
const found = () => saved.pictures[level.id] || [];
function current() {
  const all = PICTURES[level.id], k = saved.at[level.id];
  return k < all.length ? k : saved.at[level.id] = Math.max(0, all.findIndex((_, j) => !found().includes(j)));
}
/** The dig that is going on, so that a closed page loses nothing. */
function keep() {
  const begun = !site.rows || rock.broken || [rock.open, rock.mark].some((a) => a.some((x) => x));
  if (game && !game.over && rock.dug && begun) saved.runs[runKey()] = { site: site.id, level: level.id, rock: rock.save(), time: game.time, helped: game.helped, free: game.free };
  else delete saved.runs[runKey()];
  save();
}

let view, site, level, rock, game = null;

// --- Screens -------------------------------------------------------------------

function layout() {
  const w = innerWidth, h = innerHeight, wide = w > h;
  let free;
  if (!$('book').hidden) free = { x: 0, y: 0, w, h }; // The page of nonograms covers the rock.
  else if (!$('pick').hidden) {
    const g = $('gap').getBoundingClientRect();
    free = wide ? { x: 380, y: 0, w: w - 380, h } : { x: 0, y: g.top, w, h: g.height };
  } else {
    const top = $('hud').getBoundingClientRect().bottom, low = $('tools').getBoundingClientRect().top;
    free = wide ? { x: 332, y: 0, w: w - 332, h } : { x: 0, y: top, w, h: low - top };
    // The slider stands in the corner that the rock leaves free.
    const tall = Math.min(170, free.h * 0.36);
    Object.assign($('slice').style, { left: free.x + free.w - 54 + 'px', top: free.y + free.h - tall - 8 + 'px', height: tall + 'px' });
  }
  view.layout(free); knob();
}

function showPick() {
  if (game && !game.over) keep();
  game = null;
  $('hud').hidden = $('tools').hidden = $('panel').hidden = $('bubble').hidden = $('slice').hidden = true;
  $('pick').hidden = false; $('book').hidden = true;
  view.menu = true; view.idleSpin = 0.22; view.dwarf.visible = view.perch.visible = true;
  choose(site); music('menu');
}
/** The rock of a dig that was kept. */
const resume = (r) => rockOf(site, level, r.seed, undefined, isFlat(r, level.id));
const kept = () => saved.runs[runKey()];
const fresh = () => rockOf(site, level, site.rows ? current() : (Math.random() * 2 ** 32) >>> 0);

/** The menu with this rock in front: the big button digs it, and a row of the list digs its own. */
function choose(s) {
  site = s; saved.site = s.id; saved.level = level.id; save();
  rock = kept() ? resume(kept().rock) : fresh();
  if (kept() && !rock.load(kept().rock)) delete saved.runs[runKey()];
  view.show(rock); view.crew(dwarf()); view.pitch = 0.5;
  $('go').innerHTML = `${kept() ? 'Keep digging' : 'Dig'}<small>${s.name}${s.rows ? ' ' + (current() + 1) : ''}</small>`;
  $('levels').innerHTML = LEVELS.map((l) => `<button data-id="${l.id}" class="${l === level ? 'on' : ''}" aria-pressed="${l === level}">${l.name}</button>`).join('');
  $('rocks').innerHTML = SITES.map((q) => {
    const best = saved.best[key(q)];
    return `<div><button data-id="${q.id}"><img src="${icons[q.id]}" alt=""><span><b>${q.name}</b><small>${q.tag}</small></span><span class="end">${!q.rows && best ? stars(best.stars) : ''}<small>${saved.runs[runKey(q)] ? '<b>Digging</b>' : !q.rows && best ? clock(best.time) : ''}</small></span></button>${q.rows ? `<button id="all"><span>Puzzles<small>${found().length} of ${PICTURES[level.id].length}</small></span></button>` : ''}</div>`;
  }).join('');
  layout();
}
const icons = {};
/** The dwarf of a dig comes from its seed, so a kept dig keeps its dwarf. */
const dwarf = () => DWARVES[rock.seed % DWARVES.length];

// --- The nonograms of Onyx: a page with all their numbers ------------------------------

/** A small picture of a found one, seen from the front. Kept, and drawn when it comes into sight. */
const thumbs = new Map();
function thumb(p) {
  if (!thumbs.has(p)) {
    const [w, h, d] = p.size, cells = unpack(p.model), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = w; c.height = h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let q = '.';
      for (let z = d - 1; z >= 0 && q === '.'; z--) q = cells[x + w * (z + d * (h - 1 - y))];
      if (q !== '.') { g.fillStyle = PAINT[q]; g.fillRect(x, y, 1, 1); }
    }
    thumbs.set(p, c.toDataURL());
  }
  return thumbs.get(p);
}
const sight = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { e.target.src = thumb(PICTURES[level.id][e.target.closest('button').dataset.k]); sight.unobserve(e.target); } }, { rootMargin: '200px' });
function book() {
  if (game) showPick();
  site = SITES.find((s) => s.rows); choose(site);
  const all = PICTURES[level.id], done = found(), has = new Set(done), at = current(), marks = Object.values(saved.marks[level.id] || {}), best = saved.best[key()];
  $('b-levels').innerHTML = $('levels').innerHTML;
  $('b-list').innerHTML = all.map((p, k) => {
    const dug = saved.runs[key() + ':' + k], got = has.has(k);
    return `<button data-k="${k}" class="${got ? 'has' : ''} ${dug ? 'dug' : ''} ${k === at ? 'on' : ''}"><b>${k + 1}</b>${got ? '<img alt="">' : ''}<span>${got ? p.name.replace(/^An? /, '') : p.word}</span></button>`;
  }).join('');
  sight.disconnect(); for (const i of $('b-list').querySelectorAll('img')) sight.observe(i);
  const times = marks.map((m) => m[1]), stat = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;
  $('b-stats').innerHTML = stat(`${done.length}/${all.length}`, 'Found') + stat(Math.max(marks.filter((m) => m[0] === 3).length, best?.stars === 3 ? 1 : 0), '3 stars') + stat(best ? clock(best.time) : '-', 'Best') + stat(times.length ? clock(times.reduce((a, b) => a + b, 0) / times.length) : '-', 'Average');
  $('pick').hidden = true; $('book').hidden = false;
  const on = $('b-list').querySelector('.on'); $('b-list').scrollTop = on.offsetTop - $('b-list').clientHeight / 2 + 30;
}

/** A panel over the rock. buttons: [text, what it does, quiet]. */
function panel(title, body, buttons, long) {
  $('panel').classList.toggle('long', !!long);
  $('t-title').textContent = title; $('t-body').innerHTML = body; $('t-body').scrollTop = 0;
  $('t-buttons').replaceChildren(...buttons.map(([text, act, quiet]) => {
    const b = document.createElement('button');
    b.className = 'big' + (quiet ? ' quiet' : ''); b.textContent = text;
    b.onclick = () => { $('panel').hidden = true; act?.(); };
    return b;
  }));
  $('panel').hidden = false;
}

// Vicente's logo and handles, as on the studio card of Astro Beards.
const ITCH = 'https://ironbeardcoffee.itch.io';
const link = (to, text) => `<a href="${to}" target="_blank" rel="noopener">${text}</a>`;
function credits() {
  panel('Credits', `<div class="studio">${link(ITCH, `<img src="${IMAGES.studio}" alt="IronBeardCoffee">`)}
<p class="handle">${link('https://x.com/IronBeardCoffee', '@IronBeardCoffee')}</p>
<p>${link(ITCH, 'ironbeardcoffee.itch.io')}</p></div>
<h3>Our first game</h3><p>${link(ITCH + '/astro-beards', 'Astro Beards')}</p>
<h3>Music</h3><p>Music by Clement Panchout<br>${link('https://www.clementpanchout.com', 'www.clementpanchout.com')}</p><p>${link('https://clement-panchout.itch.io/yet-another-free-music-pack', 'Free Music Pack')}, ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, cut to loop and evened out in volume</p>
<h3>Sound effects and font</h3><p>${link('https://kenney.nl', 'Kenney')}, ${link('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0')}</p>
<h3>3D engine</h3><p>${link('https://threejs.org', 'three.js')}, MIT License</p>
<h3>three.js license</h3><p class="legal">${LICENSE.trim().split(/\n\s*\n/).join('<br><br>')}</p>`, [['Back']], true);
  $('t-body').scrollTop = 0;
}

/** The sound, and on phones which way up the game stands. These stay on this device: a backup has none of them. */
function options(back) {
  panel('Options', `${Object.entries(DIALS).map(([k, name]) => `<div class="dial"><label for="${k}">${name}</label><input id="${k}" type="range" min="0" max="100" step="5" value="${Math.round(saved[k] * 100)}"><output for="${k}"></output></div>`).join('')}
<div class="sets"><button id="sound" class="set"></button>${canFill() ? '<button id="full" class="set"></button>' : ''}</div>
${canTurn() ? `<div id="views" class="levels" role="group" aria-label="Which way up">${Object.entries(VIEWS).map(([v, name]) => `<button data-v="${v}">${name}</button>`).join('')}</div>` : ''}`, [['Back', back]]);
  const set = () => { setSound(saved.sound, saved); save(); labels(); };
  for (const k in DIALS) $(k).oninput = (e) => { saved[k] = e.target.value / 100; if (saved[k]) saved.sound = true; set(); };
  $('volume').onchange = $('effects').onchange = () => play('chain'); // To hear how loud it is now.
  $('sound').onclick = () => { saved.sound = !saved.sound; if (saved.sound && !saved.volume) $('volume').value = 100 * (saved.volume = 0.5); set(); play('chain'); };
  if (canFill()) $('full').onclick = toggleFull;
  if (canTurn()) $('views').onclick = (e) => { const b = e.target.closest('button'); if (b) { saved.view = b.dataset.v; save(); labels(); setView(saved.view, true); } };
  labels();
}
function labels() {
  if (!$('volume')) return;
  for (const k in DIALS) { $(k).nextElementSibling.textContent = Math.round(saved[k] * 100) + '%'; $(k).style.setProperty('--v', saved[k] * 100 + '%'); }
  $('sound').textContent = saved.sound ? 'Sound: on' : 'Sound: off';
  if ($('full')) $('full').textContent = document.fullscreenElement ? 'Full screen: on' : 'Full screen: off';
  for (const b of $('views')?.children || []) { b.classList.toggle('on', b.dataset.v === saved.view); b.setAttribute('aria-pressed', b.dataset.v === saved.view); }
}

/** The save as text: to the clipboard, and back from a text that was pasted. */
async function backup() {
  const code = await encode(saved); // Before the tap on Export: a browser only copies right after one.
  const show = (text, value = '') => {
    panel('Backup', `<p>${text}</p><textarea id="code" aria-label="The save as text" placeholder="Paste a save here" spellcheck="false" autocomplete="off" autocapitalize="off">${value}</textarea>`, [['Export save', copy], ['Import save', load, true], ['Back', null, true]]);
  };
  const copy = () => {
    show('Your save is below. Select it all and copy it.', code);
    const t = $('code'); t.readOnly = true; t.focus(); t.select();
    let done = false; try { done = document.execCommand('copy'); } catch { /* not here */ }
    const ok = () => { if (!$('panel').hidden && $('code') === t) show('Copied! Keep the text somewhere safe, or import it in another browser.'); };
    if (done) ok(); else navigator.clipboard?.writeText(code).then(ok, () => {});
  };
  const load = async () => {
    const text = $('code').value, more = $('code').readOnly ? null : await decode(text);
    if (!more) return show(text.trim() && !$('code').readOnly ? 'That is not a whole save. Copy it again and paste all of it.' : 'Paste your save in the box first, then import it.');
    join(saved, more); save(); choose(site); play('win');
    panel('Save imported', '<p>The best of both saves is kept: stars, times, nonograms and digs.</p>', [['Back']]);
  };
  show('Export copies your save as text. Keep it as a backup, or import it on another site or phone.');
}

const HOW = () => (site.rows ? '' : `<p><b>Tap</b> a block to dig, <b>hold</b> it to mark it as a gem. <b>Drag</b> to turn the rock, pinch to zoom.</p>
<p>${site.how} Tap a number to see just the blocks it counts. When its gems are marked, a tap digs the rest.</p>
<p>${site.flat ? 'When every safe block is open, the gems come loose with the shell' : 'A gem comes loose when all the rock at its sides is dug'}. Hit it before that and it breaks.</p>`);

/** The rules of Onyx. Each line shows the face of a block as it is in the game, and five
 *  blocks behind it: # is picture, . is not, ? unknown. */
const line = (face, cells, title, text) => `<div class="rule"><img class="face" src="${icons.faces[face]}" alt=""><div><p><b>${title}:</b> ${text}</p><div class="line">${[...cells].map((c) => (c === '#' ? `<img src="${icons.mark}" alt="">` : `<i class="${c === '?' ? 'what' : ''}">${c === '?' ? '?' : ''}</i>`)).join('')}</div></div></div>`;
const FACES = [[3], [3, RING], [3, BOX], [0], [ASK]];
const RULES = [
  ['The numbers', () => `<p>A number counts the picture blocks in the whole line behind it.</p>
${line(0, '.###.', 'Plain', 'all in one piece.')}
${line(1, '##.#.', 'Circle', 'in two pieces.')}
${line(2, '#.#.#', 'Square', 'in three or more.')}
${line(3, '.....', 'Zero', 'dig the whole line.')}
${line(4, '?????', '?', 'no clue, but picture can be behind it. The lines that cross it tell you.')}`],
  ['Digging', () => `<p><b>Tap</b> a block to dig it. If it was part of the picture it cracks, but it stays.</p>
<p><b>Hold</b> a block to mark it as picture. Keep holding and slide to mark more.</p>
<p><b>Tap a number</b> when all its blocks are marked, and the rest of its line is dug. When only its blocks are left, the tap marks them.</p>
<p><b>One end known?</b> Mark it and tap a plain number: all its blocks are marked from that end.</p>
<p>A number goes away when nothing is left to do in its line.</p>
<p><b>Drag</b> to turn the rock, <b>pinch</b> to zoom. You never have to guess.</p>`],
];
/** Shows the rules, one page after the other, and then the last buttons. */
function rules(last) {
  if (!game || game.over) return;
  game.paused = true; saved.rules = true; save();
  const page = (k) => panel(RULES[k][0], RULES[k][1](), k ? [...last, ['Back', () => page(0), true]] : [['Next', () => page(1)]]);
  page(0);
}

function menu() {
  if (!game || game.over) return;
  game.paused = true;
  const go = () => { game.paused = false; };
  panel(site.name, HOW(), [['Keep digging', go], ...(site.rows ? [['Puzzles', book, true], ['The rules', () => rules([['Keep digging', go]]), true]] : []), ['Options', () => options(menu), true], ['Start again', () => start(true), true], ['Main menu', showPick, true]]);
}

// --- One rock ------------------------------------------------------------------

/** Digs this rock: goes on with a dig that was kept, unless another is asked for. */
function start(again) {
  const run = !again && kept(), ready = !again && rock.site === site && rock.level === level && !rock.dug;
  saved.site = site.id; saved.level = level.id; music(site.id);
  $('pick').hidden = $('book').hidden = $('panel').hidden = $('bubble').hidden = true; $('hud').hidden = $('tools').hidden = false; $('slice').hidden = !!site.flat; // Nothing to look into on a rock with surface numbers.
  game = { time: 0, helped: 0, free: false, over: false, paused: false, busy: 0, tool: 'dig', talk: 36, bubble: 0, lesson: 0, shown: 0, meet: false, said: new Set() };
  rock = run ? resume(run.rock) : ready ? rock : fresh();
  if (run && rock.load(run.rock)) Object.assign(game, { time: run.time, helped: run.helped, free: run.free }); else delete saved.runs[runKey()];
  game.shown = rock.saved;
  view.show(rock); view.crew(dwarf()); view.yaw = site.rows ? -0.42 : -0.62; view.pitch = site.rows ? 0.36 : 0.5; view.idleSpin = 0; view.spin.set(0, 0); view.target = null;
  view.menu = false; view.dwarf.visible = view.perch.visible = true; view.dwarf.cheer = 0;
  $('name').textContent = site.name + (site.rows ? ' ' + (rock.which + 1) : ''); $('gemicon').style.color = RUBY; $('colors').hidden = !rock.color; $('help').hidden = !site.rows;
  setTool('dig'); layout(); hud();
  if (site.rows) {
    const go = () => { game.paused = false; say(run ? '' : START); };
    if (saved.rules) go(); else rules([['Dig', go], ['Show me how', () => { go(); game.lesson = LESSON; hint(true); }, true]]);
  } else if (run) say('');
  else if (!saved.met) {
    saved.met = true; saved.seen[site.id] = 1; save(); game.paused = true;
    panel('First dig?', `<p>${site.rule}</p><p>Free the gems without breaking them.</p>`, [
      ['Show me', () => { game.paused = false; game.lesson = LESSON; say('Tap any block. The first dig is always safe.'); }],
      ['I know my mines', () => { game.paused = false; say('Dig anywhere. The first dig is safe.'); }, true]]);
  } else if (!saved.seen[site.id]) { // A new rock: its rule, once.
    saved.seen[site.id] = 1; save(); game.paused = true;
    panel(site.name, `<p>${site.rule}</p>`, [['Dig', () => { game.paused = false; say('Dig anywhere. The first dig is safe.'); }]]);
  } else say('Dig anywhere. The first dig is safe.');
}
const START = 'Each number counts the picture blocks in the line behind it. A <b class="flag">?</b> gives no clue.';

function hud() {
  $('gemicon').style.display = site.rows ? 'none' : '';
  if (site.rows) { const all = rock.n - rock.pieces[0].cells.length; $('gems').textContent = Math.floor((all - rock.rockLeft) / all * 100) + '%'; }
  else $('gems').textContent = rock.dug ? `${game.shown}/${rock.pieces.length}` : '?';
  if (rock.color) HUES.forEach((h, k) => { // Changed in place: a finger may be on one.
    const b = $('colors').children[k], n = rock.dug ? Math.max(0, rock.ofColor(k).reduce((s, i) => s + rock.gem[i] - rock.mark[i], 0)) : rock.per;
    b.textContent = n; b.classList.toggle('on', view.focus === -2 - k); b.classList.toggle('full', !n);
  });
  $('broken').innerHTML = [0, 1, 2].map((k) => SHARD(rock.broken > k)).join('');
}
function setTool(t) {
  game.tool = t;
  $('mode').querySelector('img').src = t === 'mark' ? icons.mark : IMAGES.icon_dig;
  $('mode').querySelector('span').textContent = t === 'mark' ? 'Mark' : 'Dig';
  $('mode').classList.toggle('on', t === 'mark');
}
function say(html) { $('say').innerHTML = `<span>${html}</span>`; }
function bubble(text) { game.last = text; game.talk = 48 + Math.random() * 40; game.bubble = 3.2; $('bubble').textContent = text; }
/** A line of his own, one of everyone, or one about this rock. None comes back in the same dig. */
function smallTalk() {
  const who = view.dwarf.who, all = [...TALK[who], ...TALK.everyone, HERE[site.id][who]], left = all.filter((t) => !game.said.has(t));
  if (!left.length) game.said.clear();
  const text = !game.said.has(HERE[site.id][who]) && Math.random() < 0.2 ? HERE[site.id][who] : pickOne(left.length ? left : all);
  game.said.add(text); bubble(text);
}
/** The dwarf has a word about what happened, now and then. */
function react(what, chance = 0.5) { if (Math.random() < chance) bubble(pickOne(WORD[what][view.dwarf.who].filter((t) => t !== game.last))); }

const playing = () => game && !game.paused && !game.over;

function tap(at) {
  if (!playing()) return;
  const { cell, num, face } = at;
  if (at.near && !rock.zone(num >= 0 ? num : at.hole, at.axis).some((j) => rock.mark[j]) && (view.focus === num && num >= 0 || view.framed.has(at.hole + ':' + at.axis))) return say('That was close to the number. Tap the middle of a block to dig it.');
  if (num >= 0) return number(num);
  if (at.hole >= 0 && site.flat) return number(at.hole, at.axis);
  if (cell < 0) return look(-1);
  if (game.tool === 'mark' && !(site.rows && at.hole >= 0 && fill(at, face))) return mark(cell);
  if (game.tool === 'mark') return;
  if (at.hole >= 0) { // A picross number: the rest of its line, if its blocks are clear.
    if (fill(at, face)) return;
    const ev = rock.chord(at.hole, at.axis);
    if (ev.length) { clearHint(); say(''); view.send(cell, face); view.dirty = true; return act(ev); }
  }
  if (rock.mark[cell]) { say(site.rows ? 'Marked as picture. Hold it to take the mark off.' : 'Marked as a gem. Hold it to take the mark off.'); return; }
  const sure = rock.sure(cell);
  if (sure) { // Known already: surely a tap meant for something else.
    clearHint(); play('flag', 0.6, 0, 0.5); navigator.vibrate?.(15); view.glow.set(cell, ORANGE); view.dirty = true;
    return say(site.rows ? 'Not dug: only <b class="flag">picture</b> is left in its line. Hold it to mark it.' : `Not dug: the ${sure.n} beside it shows that this is <b class="flag">a gem</b>. Hold it to mark it.`);
  }
  clearHint(); say('');
  const first = !rock.dug, ev = rock.dig(cell);
  view.send(cell, face); view.dirty = true;
  act(ev, first);
}

/** A tap on a picross number with one end known marks all its blocks. */
function fill(at, face) {
  const l = rock.line(at.hole, at.axis), marks = l.cells.filter((i) => rock.mark[i]).length;
  if (!l.shown || !marks || marks === l.n) return false;
  const ev = rock.fill(l);
  if (!ev.length) return false;
  clearHint();
  if (ev[0].type === 'clash') { play('flag', 0.6, 0, 0.5); say(`The marks in this line do not fit its ${l.n}.`); return true; }
  view.send(at.cell, face); view.dirty = true; act(ev); say(game.tool === 'dig' && !rock.settled(l) ? `All ${l.n} are marked. Tap the number again to dig the rest.` : `All ${l.n} are marked.`);
  return true;
}
/** A tap on a number: digs the rest when its gems are marked, else shows what it counts. */
function number(i, axis = -1) {
  const ev = rock.chord(i, axis);
  if (ev.length) { const c = ev[0].cell ?? ev[0].cells[0]; clearHint(); say(''); view.send(c, 4); view.dirty = true; return act(ev); }
  if (axis >= 0) { // A surface number: light its blocks on that side.
    const again = view.framed.has(i + ':' + axis), zone = rock.zone(i, axis);
    clearHint(); if (again || !rock.number(i, axis)) return say('');
    view.framed.add(i + ':' + axis); for (const j of zone) view.glow.set(j, CYAN);
    view.dirty = true; play('flag', 1.4, 0, 0.4); tell(i, axis);
    if (game.meet) { const g = game; g.meet = false; setTimeout(() => { if (game === g && !g.over) hint(true); }, 5000); }
    return;
  }
  if (view.focus === i) return look(-1);
  clearHint(); look(i); play('flag', 1.4, 0, 0.4);
  if (game.meet) { const g = game; g.meet = false; setTimeout(() => { if (game === g && !g.over && view.focus === i) { look(-1); hint(true); } else if (game === g && !g.over) hint(true); }, 5000); }
}
/** Only this number and the blocks it counts; -1 for the whole rock. */
function look(i) {
  if (i === -1 && view.focus === -1) return;
  view.setFocus(i); hud(); if (i === -1) { clearHint(); return say(''); }
  if (i >= 0) return tell();
  const c = rock.ofColor(-2 - i), n = c.reduce((s, j) => s + rock.gem[j], 0), h = HUES[-2 - i].name;
  say(!rock.dug ? `<b class="flag">${rock.per} gem${rock.per > 1 ? 's hide' : ' hides'}</b> in ${h}.` : n ? `<b class="flag">${n} gem${n > 1 ? 's are' : ' is'}</b> in ${h}. Tap outside to go back.` : `No gems are left in ${h}. All of it is safe.`);
}
function tell(at = view.focus, axis = -1) {
  const w = 'gem', n = rock.number(at, axis), zone = rock.zone(at, axis), marks = zone.filter((j) => rock.mark[j]).length;
  say(`${n === 1 ? `<b class="flag">1 ${w}</b> is` : `<b class="flag">${n} ${w}s</b> are`} in ${zone.length === 1 ? axis < 0 ? 'this block' : 'the lit block' : `${axis < 0 ? 'these' : 'the'} ${zone.length} ${axis < 0 ? '' : 'lit '}blocks`}. ${marks === n ? 'Tap the number to dig the rest.' : axis < 0 ? 'Tap outside to go back.' : ''}`);
}

function act(ev, first) {
  const look = LOOKS[site.id], hit = ev.find((e) => e.type === 'break' || e.type === 'crack'), g = game, pace = 0.075, opens = ev.filter((e) => e.type === 'open').length;
  let k = 0, last = 0, note = 0;
  for (const e of ev) {
    const t = Math.min(e.step, 30) * pace + (e.type === 'loose' ? 0.05 : 0); last = Math.max(last, t);
    if (e.type === 'open') {
      const n = k++;
      view.remove(e.cell, t, () => { view.burst(e.cell, look.dust, opens > 14 ? 4 : 9, site.flat ? 0.7 : 1); }, site.flat);
      if (n < 10) crumble(t, n ? 0.45 : 1);
    }
    else if (e.type === 'break') for (const c of e.cells) view.remove(c, 0, () => { view.burst(c, [RUBY, '#ffffff', RUBY], 14, 1.4); }, site.flat);
    else if (e.type === 'crack') view.burst(e.cell, [RUBY, '#ffffff', RUBY], 14, 1.2);
    else if (e.type === 'marks') play('flag', 1.2);
    else if (e.type === 'peel') { e.cells.forEach((c, j) => view.remove(c, t + 0.1, () => { if (j % 3 === 0) view.burst(c, look.dust, 5, 1.2); })); setTimeout(() => { if (game === g) { play('rumble', 1.4, 0, 0.6); crumble(); } }, t * 1000 + 100); }
    else if (e.type === 'loose') {
      const at = $('count').getBoundingClientRect(), goal = { x: at.left + 22, y: at.top + 22 }, up = 0.8 * 2 ** (note++ % 12 / 12);
      e.cells.forEach((c, j) => view.remove(c, t, () => {
        view.burst(c, look.dust, 4, 0.8);
        if (!j) { play('chain', up * 1.2); view.loose(e.cells, goal, () => { if (game !== g) return; g.shown++; hud(); play('flag', 1.5 * up, 0, 0.6); $('count').classList.remove('got'); void $('count').offsetWidth; $('count').classList.add('got'); }); }
      }));
    }
  }
  if (hit) {
    play('gas', 1.5, 0, 0.6); play('flag', 0.5); navigator.vibrate?.(80);
    $('flash').animate([{ background: '#fff', opacity: 0.4 }, { background: '#fff', opacity: 0 }], 450);
    say(site.rows ? 'That block is part of the picture. It cracked, and is marked now.' : 'That was a gem, and it broke. Dig the rock around it first.');
    react(site.rows ? 'cracked' : 'broke');
  } else if (ev.some((e) => e.type === 'loose') && !rock.done) react('gem', 0.15);
  else if (site.id === 'glacia' && !g.ice && Math.random() < 0.1) { g.ice = 1; react('ice'); }
  if (ev.some((e) => e.type === 'peel') && !rock.done) say('The shell is off. On to the next cube!');
  if (site.rows) { if (view.focus >= 0 && (rock.done || !view.axisLeft())) view.setFocus(-1); }
  else if (view.focus >= 0) { if (rock.number(view.focus) && !rock.done) { if (!hit) tell(); } else view.setFocus(-1); }
  else if (view.focus < -1) { if (rock.done || !rock.ofColor(-2 - view.focus).length) view.setFocus(-1); }
  hud(); keep();
  if (rock.done) return finish(last);
  if (hit && rock.broken >= LIMIT && !game.free) return lose();
  if (first && game.lesson > 0) {
    game.meet = true; meet(last + 0.4);
    return;
  }
  lesson(last + 0.6);
}

/** The first lesson: what a number means. */
function meet(after) {
  const g = game, on = () => game === g && g.meet && !g.over;
  setTimeout(() => { if (on()) say(site.meet + ' <b class="flag">Tap a number.</b>'); }, after * 1000);
}
function lesson(after) {
  if (game.lesson <= 0 || game.meet) return;
  const g = game; g.lesson--;
  const turn = g.turn = (g.turn || 0) + 1;
  setTimeout(() => { if (game === g && !g.over && g.turn === turn) { if (g.lesson > 0) hint(true); else say('You have it. HINT helps when you are stuck.'); } }, after * 1000);
}

function mark(i) {
  if (!playing() || i < 0) return;
  if (!rock.dug) return say('Dig a block first.');
  const on = rock.toggle(i);
  if (on === null) return;
  play('flag', on ? 1 : 0.75); navigator.vibrate?.(15);
  clearHint();
  if (site.rows) { say(''); if (view.focus >= 0 && !view.axisLeft()) view.setFocus(-1); } else if (view.focus >= 0) tell(); else say('');
  view.dirty = true; hud(); keep(); lesson(0.4);
}

// --- Hints ------------------------------------------------------------------------

const GREEN = [0.55, 1, 0.25, 0.95], ORANGE = [1, 0.55, 0.05, 0.92], CYAN = [0.35, 0.85, 1, 0.5];
function clearHint() {
  if (view.glow.size || view.framed.size) { view.glow.clear(); view.framed.clear(); view.dirty = true; }
}

function hint(free) {
  if (!playing()) return;
  if (!rock.dug) return say('Dig anywhere. The first dig is safe.');
  const h = rock.hint();
  clearHint();
  if (!h) return say('No sure move here.');
  if (!free) { game.helped++; keep(); react('hint', 0.18); }
  game.meet = false;
  const one = h.cells.length === 1, c = h.clues[0], n = c ? c.n : 0, it = one ? 'it' : 'them';
  const form = n === 1 ? `This 1` : `This ${n} is ${['', 'in one piece', 'in two pieces', 'in three or more pieces'][h.pieces]}`;
  const hue = HUES[h.color]?.name, both = h.color === undefined ? 'These numbers together say' : `These numbers and the count of ${hue} say`;
  const dig = `<b class="dig">${rock.color ? 'glowing' : 'green'}</b> ${one ? 'block is' : 'blocks are'}`, gem = `<b class="flag">${rock.color ? 'glowing' : 'orange'}</b>`, hold = `<b class="flag">Hold ${it} to mark ${it}.</b>`;
  say({
    wrong: `The ${gem} mark is wrong.`,
    'sum dig': `This ${n} has all its gems, so the ${dig} safe. Dig ${it}.`,
    'sum mark': `This ${n} needs ${n} gem${n > 1 ? 's' : ''}, and only ${n} block${n > 1 ? 's are' : ' is'} left ${site.where}. ${hold}`,
    'total dig': `Every gem is marked, so the ${dig} rock. Dig ${it}.`,
    'total mark': `All that is left is gem. ${hold}`,
    'color dig': `Every gem in ${hue} is found, so the ${dig} safe. Dig ${it}.`,
    'color mark': `All that is left of ${hue} is gem. ${hold}`,
    'line dig': n === 0 ? `This line has no picture blocks. Dig the ${dig.replace(/ (is|are)$/, '')}.` : h.full ? `This ${n} has all its blocks, so the ${dig} not picture. Dig ${it}.` : `${form}, so it can not reach the ${dig.replace(/ (is|are)$/, '')}. Dig ${it}.`,
    'line mark': `${form}. However it fits, the ${gem} ${one ? 'block is' : 'blocks are'} in it. ${hold}`,
    'think dig': `${both} the ${dig} safe. Dig ${it}.`,
    'think mark': `${both} the ${gem} block is a gem. ${hold}`,
  }[h.why === 'wrong' ? 'wrong' : h.why + ' ' + h.kind]);
  for (const i of h.cells) view.glow.set(i, h.kind === 'dig' ? GREEN : ORANGE);
  for (const f of h.clues) view.framed.add(f.at + ':' + f.axis);
  // One number: show it with just its blocks. More: show them in the whole rock.
  view.setFocus(h.why === 'color' ? -2 - h.color : h.why === 'line' || (h.why === 'sum' && !site.flat) ? c.at : -1, h.why === 'line' ? c.axis : undefined); hud();
  view.dirty = true; view.reveal(h.cells, h.clues);
}

// --- The end -------------------------------------------------------------------------

/** Keeps the result, and gives the stars and the lines for the panel. */
function score(g) {
  const count = g.free ? 0 : 1 + (rock.broken ? 0 : 1) + (g.helped ? 0 : 1), old = saved.best[key()], record = old && g.time < old.time;
  if (!g.free) { saved.best[key()] = { stars: Math.max(count, old?.stars || 0), time: Math.min(g.time, old?.time ?? Infinity) }; save(); }
  const row = (yes, a, b) => `<div class="score ${yes ? '' : 'no'}"><span>${a}</span><span>${b}</span></div>`;
  return { count, rows: (site.rows ? row(true, 'Pictures', `${found().length} of ${PICTURES[level.id].length}`) : row(true, 'Gems', `${rock.saved} of ${rock.pieces.length}`)) + row(true, 'Time', clock(g.time) + (record ? ', a record' : ''))
    + row(!rock.broken, 'None broken', rock.broken ? rock.broken + (site.rows ? ' cracked' : ' broke') : 'Yes') + row(!g.helped, 'No hints', g.helped ? g.helped + ' used' : 'Yes') };
}
/** A picture is found: it turns to the front in its colours. */
async function picture(g) {
  const { name } = rock.picture;
  saved.pictures[level.id] = [...new Set([...found(), rock.which])];
  if (!g.free) { // Kept for each picture: the most stars and the best time.
    const m = saved.marks[level.id] ||= {}, old = m[rock.which], n = 1 + !rock.broken + !g.helped;
    m[rock.which] = [Math.max(n, old?.[0] || 0), Math.min(g.time, old?.[1] ?? Infinity)];
  }
  // Next: the first one after it that is not found yet, or just the next one.
  const all = PICTURES[level.id].length, after = [...Array(all).keys()].map((k) => (rock.which + 1 + k) % all);
  saved.at[level.id] = after.find((k) => !found().includes(k)) ?? after[0]; save();
  play('win'); play('chain', 1.2); view.dwarf.cheer = 1; view.zoom = 1; view.pan.set(0, 0); view.face(); view.idleSpin = 0.25; say(`<b class="flag">${name}!</b>`); react('found');
  await wait(4);
  if (game !== g) return;
  const { count, rows } = score(g), harder = LEVELS[LEVELS.indexOf(level) + 1];
  panel(name, stars(count) + rows, [['Next puzzle', () => start(false)], ['Puzzles', book, true], ...(harder ? [[`Bigger, as ${harder.name}`, () => { level = harder; start(false); }, true]] : []), ['Main menu', showPick, true]]);
}

async function finish(after) {
  const g = game; g.over = true; delete saved.runs[runKey()]; save(); clearHint();
  view.setFocus(-1); if (view.cut.depth) view.setCut(0);
  await wait(after + 1.5);
  if (game !== g) return;
  $('slice').hidden = true;
  if (site.rows) return picture(g);
  play('win'); play('rumble', 1.3, 0, 0.5); view.dwarf.cheer = 1; view.idleSpin = 0; view.zoom = 1;
  view.showHaul(rock.pieces.filter((p) => p.state === 'saved')); say('ROCK AND STONE!');
  await wait(2.2);
  if (game !== g) return;
  const { count, rows } = score(g);
  const next = SITES[(SITES.indexOf(site) + 1) % SITES.length], harder = LEVELS[LEVELS.indexOf(level) + 1];
  say('');
  panel(rock.broken ? 'Dug out' : 'Every gem whole', stars(count) + rows,
  [['Next: ' + next.name, () => { site = next; start(false); }], ...(harder ? [[`Again, as ${harder.name}`, () => { level = harder; start(false); }, true]] : [['Again', () => start(true), true]]), ['Main menu', showPick, true]]);
}

async function lose() {
  const g = game; g.paused = true; play('hot');
  await wait(1);
  if (game !== g) return;
  panel(site.rows ? 'Three cracks' : 'Three gems broke', '<p>This rock gives no more stars. You can still dig out the rest.</p>', [['Start again', () => start(true)], ['Dig on', () => { g.free = true; g.paused = false; say(''); keep(); }, true], ['Main menu', () => { g.free = true; showPick(); }, true]]);
}

// --- Touch: tap digs, hold marks, drag turns, two fingers zoom and move ------------------

const HOLD = 0.28, WOBBLE = 11;
const fingers = new Map();
let press = null, pinch = null;
const middle = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
const NOWHERE = { cell: -1, num: -1, hole: -1, axis: -1 };
/** Lights the block under the finger, and with peek also a number there and what it counts. */
function setPressed(at, peek) {
  const i = !peek ? -1 : at.num >= 0 ? at.num : at.hole >= 0 && rock.number(at.hole, at.axis) ? at.hole : -1, now = view.peek;
  if (view.pressed === at.cell && (now ? now.at === i && now.axis === at.axis : i < 0)) return;
  view.pressed = at.cell; view.peek = i < 0 ? null : { at: i, axis: at.axis }; view.dirty = true;
}

/** What a finger means: a tap on the edge of a block, right beside a number, is for the number. */
function aim(x, y, at = view.pick(x, y)) {
  if (site.rows || !rock.dug || game.tool === 'mark' || at.cell < 0 || at.hole >= 0 || rock.mark[at.cell]) return at;
  const r = Math.min(10, view.blockSize() * 0.18);
  for (let k = 0; k < 8; k++) {
    const p = view.pick(x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4)), i = p.num >= 0 ? p.num : p.hole;
    if (i >= 0 && rock.number(i, p.axis)) return { ...p, near: true };
  }
  return at;
}
function down(e) {
  wake(SOUNDS);
  if (!playing()) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  $('stage').setPointerCapture?.(e.pointerId);
  view.spin.set(0, 0); view.held = true;
  if (fingers.size > 1) { press = null; setPressed(NOWHERE); pinch = middle(); return; }
  const raw = view.pick(e.clientX, e.clientY), at = aim(e.clientX, e.clientY, raw);
  press = { raw, id: e.pointerId, x: e.clientX, y: e.clientY, at, t: performance.now(), moved: false, right: e.button === 2, done: false };
  setPressed(at, e.pointerType === 'mouse');
}
function move(e) {
  const f = fingers.get(e.pointerId);
  if (!f) { if (e.pointerType === 'mouse' && playing()) setPressed(view.pick(e.clientX, e.clientY), true); return; }
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX; f.y = e.clientY;
  if (fingers.size > 1) { const m = middle(); zoom(m.d / pinch.d); view.pan.x += m.x - pinch.x; view.pan.y += m.y - pinch.y; pinch = m; return; }
  if (press?.paint !== undefined) { const i = view.pick(e.clientX, e.clientY).cell; if (i >= 0 && rock.mark[i] !== press.paint) mark(i); return; } // Slides on after a hold.
  if (!press || press.done) return;
  if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > WOBBLE) { press.moved = true; setPressed(NOWHERE); }
  if (press.moved) { view.drag(dx, dy); press.last = performance.now(); }
}
function up(e) {
  if (!fingers.delete(e.pointerId)) return;
  if (!fingers.size) view.held = false;
  setPressed(NOWHERE);
  const p = press; press = null;
  if (!p || p.id !== e.pointerId || p.done || e.type === 'pointercancel') return;
  if (p.moved) { if (performance.now() - p.last > 70) view.spin.set(0, 0); return; }
  if (p.right) mark(p.raw.cell); else tap(p.at);
}
const zoom = (k) => { view.zoom = Math.max(1, Math.min(site.rows ? 5 : 3, view.zoom * k)); };
function holding() {
  if (!press || press.moved || press.done || press.right || !playing()) return;
  if (performance.now() - press.t > 110) setPressed(press.at, true);
  if (performance.now() - press.t < HOLD * 1000) return;
  press.done = true; setPressed(NOWHERE);
  if (press.raw.cell >= 0) { mark(press.raw.cell); if (site.rows) press.paint = rock.mark[press.raw.cell]; } else if (press.raw.num >= 0) number(press.raw.num);
}

// The slider that takes layers off.
function knob() {
  const most = rock.geo.size[view.cut.axis] - 1, k = view.cut.depth / most;
  $('knob').style.top = `calc(${k * 100}% - ${k * 28}px)`; $('slice').classList.toggle('on', view.cut.depth > 0);
  $('slice').setAttribute('aria-valuemax', most); $('slice').setAttribute('aria-valuenow', view.cut.depth);
}
function slide(e) {
  if (!playing() || !(e.buttons & 1)) return;
  const r = $('track').getBoundingClientRect(), most = rock.geo.size[view.cut.axis] - 1, d = Math.round(Math.max(0, Math.min(1, (e.clientY - r.top - 14) / (r.height - 28))) * most);
  if (d !== view.cut.depth) { view.setCut(d); play('flag', 1.6, 0, 0.25); }
}

// --- Every frame --------------------------------------------------------------------

let before = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - before) / 1000 || 0.016); before = now;
  holding();
  if (playing() && !document.hidden) {
    if (rock.dug) game.time += dt;
    const c = clock(game.time); if ($('clock').textContent !== c) $('clock').textContent = c;
    if ((game.talk -= dt) < 0) smallTalk();
  }
  view.frame(dt);
  const b = $('bubble');
  if (game && game.bubble > 0 && !game.paused) {
    game.bubble -= dt; b.hidden = !!view.job;
    if (!b.hidden) {
      const p = view.dwarfTop(), w = b.offsetWidth, x = Math.max(6, Math.min(innerWidth - w - 6, p.x - w / 2));
      b.style.transform = `translate(${x}px, ${p.y - b.offsetHeight - 12}px)`; b.style.setProperty('--tip', Math.max(14, Math.min(w - 14, p.x - x)) + 'px');
    }
  } else b.hidden = true;
}

// --- Start ----------------------------------------------------------------------------

async function boot() {
  const images = {};
  await Promise.all([document.fonts.load('40px Future').catch(() => {}), ...Object.entries(IMAGES).map(async ([k, src]) => {
    const im = new Image(); im.src = src; await im.decode(); images[k] = im;
  })]);
  for (const s of SITES) icons[s.id] = cubeIcon(LOOKS[s.id], images, s.id === 'prisma');
  icons.mark = rubyIcon(); icons.faces = faceIcons(LOOKS.onyx, images, FACES);
  view = new View($('stage'), images);
  site = SITES.find((s) => s.id === saved.site) || SITES[0]; level = LEVELS.find((l) => l.id === saved.level) || LEVELS[0];
  setSound(saved.sound, saved); setView(saved.view); watchView(); view.oncut = knob;
  $('hint').querySelector('img').src = IMAGES.icon_hint;
  const s = $('stage');
  s.addEventListener('pointerdown', down); s.addEventListener('pointermove', move); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  s.addEventListener('pointerleave', () => { if (!fingers.size) setPressed(NOWHERE); });
  s.addEventListener('wheel', (e) => { e.preventDefault(); if (playing()) zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  // Where the rock lies under the slider, only the knob takes the finger.
  let sliding = false;
  $('slice').addEventListener('pointerdown', (e) => {
    const k = $('knob').getBoundingClientRect(), on = e.clientX > k.left - 3 && e.clientX < k.right + 3 && e.clientY > k.top - 5 && e.clientY < k.bottom + 5, p = playing() ? view.pick(e.clientX, e.clientY) : NOWHERE;
    sliding = on || (p.cell < 0 && p.num < 0);
    if (!sliding) return down(e);
    $('slice').setPointerCapture(e.pointerId); slide(e);
  });
  $('slice').addEventListener('pointermove', (e) => { if (sliding) slide(e); });
  addEventListener('contextmenu', (e) => { if (!e.target.closest?.('textarea')) e.preventDefault(); }); // A long press there pastes.
  addEventListener('pointerdown', () => wake(SOUNDS), true);
  addEventListener('resize', layout); addEventListener('pagehide', () => { if (playing()) keep(); });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  // Buttons act when the finger lifts: a browser can swallow the click after a quick drag.
  let held = null, since = -1e9;
  addEventListener('pointerdown', (e) => { held = e.pointerType === 'touch' ? e.target.closest?.('button') : null; }, true);
  addEventListener('pointerup', (e) => {
    const b = held; held = null;
    if (b && document.elementFromPoint(e.clientX, e.clientY)?.closest('button') === b) { since = performance.now(); b.click(); }
  }, true);
  addEventListener('click', (e) => { if (e.isTrusted && performance.now() - since < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('menu').onclick = menu; $('help').onclick = () => { if (playing()) rules([['Keep digging', () => { game.paused = false; }]]); }; $('go').onclick = () => start(false); $('hint').onclick = () => hint(false);
  $('colors').innerHTML = HUES.map((h, k) => `<button data-k="${k}" style="--c:${h.css}" aria-label="Gems left in ${h.name}"></button>`).join('');
  $('colors').onclick = (e) => { const b = e.target.closest('button'); if (!b || !playing()) return; const f = -2 - b.dataset.k; clearHint(); play('flag', 1.4, 0, 0.4); look(view.focus === f || (rock.dug && !rock.ofColor(+b.dataset.k).length) ? -1 : f); };
  $('mode').onclick = () => setTool(game.tool === 'dig' ? 'mark' : 'dig');
  $('rocks').onclick = (e) => { const b = e.target.closest('button'); if (b?.id === 'all') { play('flag'); book(); } else if (b) { play('flag'); site = SITES.find((q) => q.id === b.dataset.id); start(false); } };
  $('b-levels').onclick = (e) => { const b = e.target.closest('button'); if (b) { level = LEVELS.find((l) => l.id === b.dataset.id); book(); } };
  $('b-list').onclick = (e) => { const b = e.target.closest('button'); if (b) { play('flag'); saved.at[level.id] = +b.dataset.k; start(false); } };
  $('b-back').onclick = showPick;
  $('credits').onclick = credits; $('backup').onclick = backup; $('options').onclick = () => options();
  addEventListener('fullscreenchange', labels);
  // A tap on the rock of the menu digs it too.
  let from = null; s.addEventListener('pointerdown', (e) => { from = $('pick').hidden ? null : [e.clientX, e.clientY]; });
  s.addEventListener('click', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < WOBBLE && view.pick(e.clientX, e.clientY).cell >= 0) start(false); from = null; });
  $('levels').onclick = (e) => { const b = e.target.closest('button'); if (b) { level = LEVELS.find((l) => l.id === b.dataset.id); choose(site); } };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('panel').classList.contains('long')) { $('panel').hidden = true; return; }
    if (e.key === 'Escape' && !$('book').hidden) return showPick();
    if (!playing() || !$('panel').hidden) return;
    const k = e.key.toLowerCase(), slider = document.activeElement === $('slice'), d = { arrowleft: [34, 0], arrowright: [-34, 0], arrowup: [0, 34], arrowdown: [0, -34] }[k];
    if (k === '[' || (slider && k === 'arrowup')) view.setCut(view.cut.depth - 1); else if (k === ']' || (slider && k === 'arrowdown')) view.setCut(view.cut.depth + 1);
    else if (d) { view.drag(...d); view.spin.set(0, 0); e.preventDefault(); }
    else if (k === 'f' || k === 'm') $('mode').click(); else if (k === 'h') hint(false); else if (k === 'escape') { if (view.focus >= 0) look(-1); else menu(); }
  });
  $('go').hidden = $('foot').hidden = false; showPick();
  requestAnimationFrame(frame);
  // For the tests in tests/browser.mjs.
  window.blocks = { aim, heard, get rock() { return rock; }, get game() { return game; }, view, tap, mark, hint, react, choose: (id, l) => { if (l) level = LEVELS.find((x) => x.id === l); choose(SITES.find((q) => q.id === id)); }, start };
}
boot();
