// Plays the built game in a real browser with touches on a phone-sized screen.
//   npm run play-test [-- site,site]      pictures go to shots/
// In parts, side by side: -- ferrox,prisma only (just those rocks) and -- none (all but the rocks).
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const url = process.env.URL || 'file:///' + path.join(root, 'index.html').replaceAll('\\', '/');
const shots = path.join(root, 'shots');
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: process.env.CHANNEL || 'msedge' });
const errors = [];

async function open(width, height, scale = 2) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall due to ReadPixels')) errors.push(m.text().slice(0, 300)); });
  await page.goto(url); await page.waitForFunction(() => window.blocks);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const hold = async (x, y, ms = 340) => { await touch('touchStart', [x, y]); await page.waitForTimeout(ms); await touch('touchEnd'); };
  /** Turns the rock until a block can be tapped, and gives the place. */
  const find = async (cell) => {
    for (let k = 0; k < 8; k++) {
      const at = await page.evaluate((i) => { let s = blocks.view.spot(i); const f = blocks.view.free; if (s && blocks.aim(s.x, s.y).cell !== i) { const o = s; s = null; for (let d = 4; d < 48 && !s; d += 4) for (let q = 0; q < 16 && !s; q++) { const x = o.x + d * Math.cos(q * Math.PI / 8), y = o.y + d * Math.sin(q * Math.PI / 8); if (blocks.aim(x, y).cell === i) s = { x, y }; } } return s && s.y > f.y && s.y < f.y + f.h && [-3, 3].every((d) => { const e = document.elementFromPoint(s.x + d, s.y + d), k = document.getElementById('knob').getBoundingClientRect(); return e?.id === 'stage' || (e?.closest('#slice') && !(s.x > k.left - 8 && s.x < k.right + 8 && s.y > k.top - 10 && s.y < k.bottom + 10)); }) ? s : null; }, cell);
      if (at) return at;
      // Buried: a tap on a number near it leaves only the blocks around that number.
      await page.evaluate(([i, k]) => { const r = blocks.rock, v = blocks.view, near = [...r.open.keys()].filter((j) => r.open[j] && !r.site.flat && !r.site.rows && r.number(j) && r.around(j).includes(i)); v.setFocus(k > 0 && near.length ? near[k % near.length] : -1); v.reveal([i], []); }, [cell, k]); await page.waitForFunction(() => !blocks.view.target); await page.waitForTimeout(60);
    }
    throw new Error('could not reach block ' + cell + ': ' + JSON.stringify(await page.evaluate((i) => { const v = blocks.view, s = v.spot(i); return { spot: s, on: s && document.elementFromPoint(s.x, s.y)?.id, free: v.free, yaw: v.yaw, pitch: v.pitch, cut: v.cut, seed: blocks.rock.saved?.seed }; }, cell)));
  };
  return { page, touch, hold, find, shot: (name) => page.screenshot({ path: path.join(shots, name + '.png') }) };
}
const state = (page) => page.evaluate(() => { const { game: g, rock: r } = blocks; return { over: g.over, dug: r.dug, left: r.left, broken: r.broken, saved: r.saved, total: r.pieces.length, cut: blocks.view.cut.depth, panel: !document.getElementById('panel').hidden, count: document.getElementById('gems').textContent }; });
const settle = (page) => page.waitForFunction(() => !blocks.view.waits.length);

/** Plays a whole rock by touch, with the moves that the logic proves. */
async function play(t, id, level = id === 'onyx' ? 'cadet' : 'miner') {
  const { page, find, hold } = t;
  await page.evaluate(([p, l]) => blocks.choose(p, l), [id, level]);
  await page.waitForTimeout(250); await t.shot(`menu-${id}`);
  await page.tap('#go');
  if (id === 'onyx') { // The rules come first, once.
    assert.equal(await page.textContent('#t-title'), 'The numbers'); await t.shot('rules-1'); await page.locator('#t-buttons button').first().tap();
    await page.waitForTimeout(100); assert.equal(await page.textContent('#t-title'), 'Digging'); await t.shot('rules-2'); await page.locator('#t-buttons button').first().tap(); await page.waitForTimeout(100);
    assert.equal((await state(page)).panel, false);
    await page.tap('#help'); await page.waitForTimeout(100); assert.ok((await state(page)).panel); await page.locator('#t-buttons button').first().tap(); await page.waitForTimeout(100); await page.locator('#t-buttons button').first().tap(); await page.waitForTimeout(100); assert.equal((await state(page)).panel, false);
  } else if (await page.locator('#panel').isVisible()) await page.locator('#t-buttons button').last().tap();
  if (id === 'onyx') { // Both ends of every line say something: its number and sign, or a ?.
    await page.waitForTimeout(300); await t.shot('onyx-start');
    assert.ok(await page.evaluate(() => { const l = blocks.rock.lines; return l.some((q) => !q.shown) && blocks.view.digits.geometry.attributes.position.count / 4 === l.reduce((s, q) => s + (q.shown && q.kind > 1 ? 4 : 2), 0); }), 'no face is blank');
  }
  const first = id === 'onyx' ? null : await page.evaluate(() => { const f = blocks.view.free; for (let k = 0; k < 60; k++) { const x = f.x + f.w / 2 + k * 2, y = f.y + f.h / 2, at = blocks.view.pick(x, y); if (at.cell >= 0) return [x, y]; } });
  await page.waitForTimeout(400); if (first) await page.touchscreen.tap(...first); await page.waitForTimeout(200); await settle(page);
  assert.ok((await state(page)).dug, 'the first tap digs');
  await page.waitForTimeout(300); await t.shot(`${id}-0`);
  let digs = first ? 1 : 0, marks = 0, cuts = 0, chords = 0;
  for (;;) {
    if ((await state(page)).over) break;
    // Now and then a tap on a number digs what is left around it.
    const num = digs % 3 === 0 && await page.evaluate(() => { const r = blocks.rock, v = blocks.view; if (r.site.flat || r.site.rows) {
      const f = v.free, open = r.open.reduce((a, b) => a + b, 0);
      for (let y = f.y + 20; y < f.y + f.h - 20; y += 8) for (let x = 10; x < innerWidth - 10; x += 8) {
        const p = v.pick(x, y); if (!(p.hole >= 0) || r.mark[p.hole] || document.elementFromPoint(x, y)?.id !== 'stage') continue;
        const n = r.number(p.hole, p.axis), zone = r.zone(p.hole, p.axis), marks = zone.filter((j) => r.mark[j]).length;
        if (n && marks === n && zone.length > marks) return { x, y, open };
      }
      return null;
    }
    for (let i = 0; i < r.n; i++) if (r.open[i] && r.number(i) && r.zone(i).filter((j) => r.mark[j]).length === r.number(i) && r.zone(i).some((j) => !r.mark[j])) { const s = v.numberSpot(i); if (s && [-3, 3].every((d) => document.elementFromPoint(s.x + d, s.y + d)?.id === 'stage')) return { ...s, i, open: r.open.reduce((a, b) => a + b, 0) }; } return null; });
    if (num) { await page.touchscreen.tap(num.x, num.y); digs++; chords++; await settle(page); assert.ok(await page.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)) > num.open, 'a tap on a full number digs'); continue; }
    const h = await page.evaluate(() => blocks.rock.hint());
    assert.ok(h, 'a move is left');
    const at = await find(h.cells[0]);
    if ((await state(page)).cut) cuts++;
    if (h.kind === 'mark') { await hold(at.x, at.y); marks++; } else { await page.touchscreen.tap(at.x, at.y); digs++; }
    const did = await page.evaluate((c) => ({ open: blocks.rock.open[c], mark: blocks.rock.mark[c], spot: blocks.view.spot(c), say: document.getElementById('say').textContent, turning: !!blocks.view.target, yaw: blocks.view.yaw, spin: blocks.view.spin.length(), wrong: blocks.rock.hint()?.kind, mode: blocks.game.tool }), h.cells[0]);
    assert.ok(h.kind === 'mark' ? did.mark : did.open, `the ${h.kind} of ${h.cells[0]} at ${JSON.stringify(at)} went through: ${JSON.stringify(did)}`);
    await settle(page);
    if (digs + marks === 24) { await page.waitForTimeout(500); await t.shot(`${id}-1`); await page.evaluate(() => blocks.hint(true)); await page.waitForTimeout(900); await t.shot(`${id}-hint`); }
    assert.ok(digs + marks < 500);
  }
  const s = await state(page);
  if (id === 'onyx') { await page.waitForTimeout(2400); await t.shot('onyx-figure'); }
  assert.equal(s.broken, 0); assert.equal(s.saved, s.total);
  await page.waitForTimeout(2600); await t.shot(`${id}-haul`);
  await page.waitForFunction(() => !document.getElementById('panel').hidden, null, { timeout: 9000 });
  assert.equal((await state(page)).count, id === 'onyx' ? '100%' : `${s.total}/${s.total}`, 'every gem reached the counter');
  await page.waitForTimeout(300); await t.shot(`${id}-won`);
  assert.match(await page.textContent('#t-title'), id === 'onyx' ? /^An? / : /Every gem whole/);
  console.log(`ok ${id}: ${s.total} gems by touch, ${digs} digs, ${chords} of them on a number, ${marks} marks, ${cuts} moves with the slider`);
  await page.locator('#t-buttons button').last().tap();
}

const t = await open(390, 780), { page } = t;
await page.waitForTimeout(500);
const part = process.argv[2] || 'ferrox,prisma,riverdale,onyx,glacia';
if (part === 'none') { await page.evaluate(() => localStorage.setItem('block-sweeper-4', JSON.stringify({ met: true, rules: true, seen: { ferrox: 1, prisma: 1, riverdale: 1, glacia: 1 } }))); await page.reload(); await page.waitForFunction(() => window.blocks); }
else for (const id of part.split(',')) await play(t, id);
if (process.argv[3] === 'only') { await browser.close(); assert.deepEqual(errors, []); console.log('ok, no errors'); process.exit(0); }

// The menu: a row digs its rock with one tap, and every rock keeps its own dig. The credits.
{
  const v = await open(390, 780), { page: q } = v, open1 = () => q.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)), back = async () => { await q.tap('#menu'); await q.locator('#t-buttons button').last().tap(); await q.waitForTimeout(100); };
  const stored = { best: {}, site: 'ferrox', level: 'cadet', sound: false, met: true, rules: true, seen: { ferrox: 1, riverdale: 1 }, pictures: { cadet: [0, 1] } };
  await q.evaluate((s) => localStorage.setItem('block-sweeper-4', JSON.stringify(s)), stored); await q.reload(); await q.waitForFunction(() => window.blocks); await q.waitForTimeout(400);
  await q.touchscreen.tap(195, 200); await q.waitForTimeout(100); assert.equal(await q.textContent('#name'), 'Ferrox', 'a tap on the rock of the menu digs it'); await back();
  const n = {};
  for (const id of ['ferrox', 'riverdale']) { await q.tap(`[data-id=${id}]`); await q.waitForTimeout(300); assert.equal(await q.locator('#panel').isVisible(), false); await q.touchscreen.tap(195, 400); await q.waitForTimeout(300); await settle(q); n[id] = await open1(); assert.ok(n[id]); await back(); }
  await v.shot('menu'); assert.match(await q.textContent('#go'), /^Keep digging/);
  for (const id of ['ferrox', 'riverdale']) { await q.tap(`[data-id=${id}]`); await q.waitForTimeout(200); assert.equal(await open1(), n[id], 'each rock keeps its dig'); await back(); }
  await q.tap('[data-id=glacia]'); assert.equal(await q.textContent('#t-title'), 'Glacia', 'a new rock says its rule once'); await q.locator('#t-buttons button').tap(); await back(); await q.tap('[data-id=glacia]'); assert.equal(await q.locator('#panel').isVisible(), false); await back();
  await q.tap('#credits'); await q.waitForTimeout(200); await v.shot('credits');
  assert.deepEqual(await q.locator('.studio a').evaluateAll((l) => l.map((a) => a.href)), ['https://ironbeardcoffee.itch.io/', 'https://x.com/IronBeardCoffee', 'https://ironbeardcoffee.itch.io/']);
  assert.ok(await q.locator('.studio img').evaluate((i) => i.naturalWidth > 0)); await q.locator('#t-buttons button').tap(); console.log('ok menu and credits');

  // The options: the volume by touch, and the way back into a dig. No choice of view where the window can't turn.
  await q.tap('#options'); await q.waitForTimeout(100); assert.equal(await q.locator('#views').count(), 0);
  const bar = await q.locator('#volume').boundingBox(), at = (k) => [bar.x + 18 + (bar.width - 36) * k, bar.y + bar.height / 2];
  await v.touch('touchStart', at(1)); for (const k of [0.8, 0.6, 0.4]) await v.touch('touchMove', at(k)); await v.touch('touchEnd'); await q.waitForTimeout(100);
  const kept = () => q.evaluate(() => { const s = JSON.parse(localStorage.getItem('block-sweeper-4')); return [s.volume, s.sound]; });
  assert.deepEqual(await kept(), [0.4, true], 'the volume follows the finger, and turns the sound on'); assert.equal(await q.textContent('#volume + output'), '40%');
  await q.tap('#sound'); assert.deepEqual(await kept(), [0.4, false]); await q.locator('#t-buttons button').tap();
  await q.tap('[data-id=ferrox]'); await q.waitForTimeout(200); await q.tap('#menu'); await q.locator('#t-buttons button', { hasText: 'Options' }).tap(); assert.equal(await q.textContent('#t-title'), 'Options');
  await q.locator('#t-buttons button').tap(); assert.equal(await q.textContent('#t-title'), 'Ferrox'); await q.locator('#t-buttons button').last().tap(); await q.waitForTimeout(100);

  // An Android phone: portrait from the start, also when the page around it (itch.io) locks it on its side.
  for (const [w, h] of [[390, 780], [780, 390]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36' }), p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.stack));
    await p.addInitScript(() => { // Chromium's answer: only full screen can be locked.
      window.way = 'none'; const o = ScreenOrientation.prototype;
      o.lock = async (v) => { if (!window.framed && !document.fullscreenElement) throw new DOMException('not full screen', 'SecurityError'); window.way = v; }; o.unlock = () => { window.way = 'free'; };
    });
    await p.goto(url); await p.waitForFunction(() => window.blocks); const way = () => p.evaluate(() => window.way);
    assert.equal(await way(), 'none'); await p.tap('#options'); await p.waitForTimeout(150); await p.screenshot({ path: path.join(shots, `options-${w > h ? 'wide' : 'tall'}.png`) });
    assert.equal(await p.textContent('#views .on'), 'Portrait'); assert.equal(await p.evaluate(() => !!document.fullscreenElement), false, 'no full screen unasked');
    await p.evaluate(() => { window.framed = true; window.way = 'landscape'; screen.orientation.dispatchEvent(new Event('change')); }); await p.waitForTimeout(50); assert.equal(await way(), 'portrait', 'takes the lock over');
    await p.tap('[data-v=auto]'); assert.equal(await way(), 'free'); await p.evaluate(() => { window.framed = false; window.way = 'none'; });
    await p.tap('[data-v=landscape]'); await p.waitForFunction(() => window.way === 'landscape' && document.fullscreenElement); await p.waitForFunction(() => document.getElementById('full').textContent === 'Full screen: on');
    await p.reload(); await p.waitForFunction(() => window.blocks); await p.tap('#options'); assert.equal(await p.textContent('#views .on'), 'Landscape', 'the choice is kept'); await c.close();
  }
  console.log('ok options');

  // The music, from a server: the menu's, one for each rock, a loop with no gap, and none fetched while it is off.
  {
    const TYPE = { '.html': 'text/html', '.mp3': 'audio/mpeg' }, server = createServer((r, s) => { try { const f = r.url === '/' ? '/index.html' : r.url, b = readFileSync(path.join(root, f)); s.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); s.end(b); } catch { s.writeHead(204); s.end(); } }).listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    const c = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(), got = [];
    p.on('pageerror', (e) => errors.push(e.stack)); p.on('request', (r) => { if (r.url().endsWith('.mp3')) got.push(path.basename(r.url())); });
    await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForFunction(() => window.blocks);
    const hears = (name) => p.waitForFunction((n) => { const h = blocks.heard(); return n ? h.name === n && h.on && h.state === 'running' : !h.name; }, name, { timeout: 15000 });
    assert.deepEqual(got, [], 'nothing is fetched before a touch'); await p.tap('#credits'); await p.locator('#t-buttons button').tap(); await hears('menu');
    for (const id of ['ferrox', 'prisma', 'riverdale', 'onyx', 'glacia']) { await p.evaluate((i) => { blocks.choose(i); blocks.start(); }, id); await hears(id); }
    await p.evaluate(() => { blocks.choose('ferrox'); blocks.start(); blocks.choose('prisma'); blocks.start(); }); await hears('prisma'); // Two at once: the last one wins.
    await p.locator('#panel button').last().tap({ timeout: 500 }).catch(() => {});
    await p.tap('#menu'); await p.locator('#t-buttons button', { hasText: 'Options' }).tap(); await p.fill('#music', '0'); await hears(null); await p.fill('#music', '50'); await hears('prisma');
    await p.tap('#sound'); await hears(null); const n = got.length; await p.locator('#t-buttons button').tap(); await p.locator('#t-buttons button').last().tap(); await p.waitForTimeout(200); assert.equal(got.length, n); await hears(null);
    await c.close(); server.close(); console.log('ok music');
  }

  // A save goes by text to another browser, and the two are joined.
  await q.tap('#backup'); await q.waitForTimeout(150); await v.shot('backup'); await q.locator('#t-buttons button').nth(0).tap(); await q.waitForFunction(() => /Copied|below/.test(document.getElementById('t-body').textContent));
  await q.locator('#t-buttons button').last().tap(); await q.tap('#backup'); await q.waitForTimeout(150);
  const code = await q.evaluate(() => new Promise((done) => { document.addEventListener('copy', () => done(document.getElementById('code').value), { once: true }); document.querySelector('#t-buttons button').click(); }));
  assert.match(code, /^BEARD1\./); await q.locator('#t-buttons button').last().tap();
  const w = await open(390, 780), { page: o } = w; await o.tap('#backup'); await o.waitForTimeout(150);
  await o.locator('#t-buttons button').nth(1).tap(); await o.waitForTimeout(100); assert.match(await o.textContent('#t-body'), /Paste your save/);
  await o.fill('#code', code.slice(0, -9)); await o.locator('#t-buttons button').nth(1).tap(); await o.waitForTimeout(200); assert.match(await o.textContent('#t-body'), /not a whole save/);
  await o.fill('#code', code); await o.locator('#t-buttons button').nth(1).tap(); await o.waitForFunction(() => document.getElementById('t-title').textContent === 'Save imported'); await w.shot('backup-in'); await o.locator('#t-buttons button').tap();
  for (const id of ['ferrox', 'riverdale']) { await o.tap(`[data-id=${id}]`); await o.waitForTimeout(200); assert.equal(await o.evaluate(() => blocks.rock.open.reduce((x, y) => x + y, 0)), n[id], 'the dig came along'); await o.tap('#menu'); await o.locator('#t-buttons button').last().tap(); await o.waitForTimeout(100); }
  await o.close(); console.log('ok export and import');

  // The dwarf: each of the three digs, and none is lost when the window changes behind the page of nonograms.
  await q.tap('#all'); await q.setViewportSize({ width: 390, height: 720 }); await q.waitForTimeout(200); await q.setViewportSize({ width: 390, height: 780 }); await q.tap('#b-back'); await q.tap('[data-id=ferrox]'); await q.waitForTimeout(900);
  const spot = await q.evaluate(() => { const v = blocks.view; return [v.dwarf.visible && v.dwarf.parent === v.scene, v.dwarfTop()]; });
  assert.ok(spot[0] && spot[1].x > 0 && spot[1].x < 200 && spot[1].y > 400 && spot[1].y < 780, 'the dwarf is on his ledge: ' + JSON.stringify(spot));
  await back(); const seen = new Set();
  for (let k = 0; k < 3; k++) { await q.tap('#all'); await q.locator('#b-list button').nth(k).tap(); await q.waitForTimeout(150); seen.add(await q.evaluate(() => { blocks.react('found'); return blocks.view.dwarf.who; })); await q.waitForTimeout(500); await v.shot('dwarf-' + k); await back(); }
  assert.equal(seen.size, 3); console.log('ok three dwarves');

  // The page of nonograms: a word until it is found, any number can be dug, each with its own dig.
  await q.tap('#all'); await q.waitForTimeout(150); assert.equal(await q.locator('#b-list button').count(), 200); assert.equal(await q.locator('#b-list .has').count(), 2); assert.equal(await q.locator('#b-list .has img').count(), 2); assert.match(await q.textContent('#b-stats'), /2\/200/);
  for (const [l, all] of [['miner', 300], ['foreman', 1000]]) { await q.tap(`#b-levels [data-id=${l}]`); assert.equal(await q.locator('#b-list button').count(), all); }
  await v.shot('puzzles'); await q.tap('#b-levels [data-id=cadet]');
  const cell = (k) => q.locator('#b-list button').nth(k), word = await cell(6).locator('span').textContent();
  const digOne = () => q.evaluate(() => { const i = blocks.rock.gem.indexOf(0); blocks.tap({ cell: i, num: -1, hole: -1, face: 4 }); });
  await cell(6).tap(); await q.waitForTimeout(150); assert.equal(await q.textContent('#name'), 'Onyx 7'); await digOne(); await q.waitForTimeout(100);
  await q.tap('#menu'); await q.locator('#t-buttons button', { hasText: 'Puzzles' }).tap(); await q.waitForTimeout(100); assert.equal(await q.locator('#b-list .dug').count(), 1);
  await cell(4).tap(); await q.waitForTimeout(150); assert.equal(await open1(), 0); await back(); await q.tap('#all'); await cell(6).tap(); await q.waitForTimeout(150); assert.equal(await open1(), 1, 'each nonogram keeps its dig');
  await q.evaluate(() => { const r = blocks.rock; r.open.forEach((_, i) => { if (!r.gem[i]) r.open[i] = 1; }); r.open[r.gem.indexOf(0)] = 0; blocks.view.show(r); }); await digOne();
  await q.waitForFunction(() => !document.getElementById('panel').hidden, null, { timeout: 12000 }); await q.locator('#t-buttons button', { hasText: 'Puzzles' }).tap(); await q.waitForTimeout(100);
  assert.equal(await cell(6).evaluate((b) => b.classList.contains('has')), true); assert.notEqual(await cell(6).locator('span').textContent(), word, 'its name in the place of the word'); assert.ok(await cell(7).evaluate((b) => b.classList.contains('on')), 'the next one is chosen');
  assert.match(await q.textContent('#b-stats'), /3\/200Found13 stars/); await v.shot('puzzles-found'); await q.tap('#b-back'); assert.ok(await q.locator('#pick').isVisible()); await q.close(); console.log('ok nonogram page');
}

// Losing: hit three gems, then dig on. A mark guards a block.
await page.evaluate(() => { blocks.choose('riverdale', 'miner'); blocks.start(true); });
if ((await state(page)).panel) await page.locator('#t-buttons button').nth(1).tap();
await page.waitForTimeout(300); await page.touchscreen.tap(195, 400); await page.waitForTimeout(300); await settle(page);
const gem = () => page.evaluate(() => { const r = blocks.rock; return r.gem.findIndex((g, i) => g && !r.open[i] && !r.sure(i) && r.geo.nb[i].length < 6); });
let g = await gem(), at = await t.find(g);
await t.hold(at.x, at.y); await page.touchscreen.tap(at.x, at.y); assert.equal((await state(page)).broken, 0, 'a marked block is not dug');
await t.hold(at.x, at.y);
for (let k = 1; k <= 3; k++) { g = await gem(); at = await t.find(g); await page.touchscreen.tap(at.x, at.y); await page.waitForTimeout(160); if (k === 1) await t.shot('break'); await settle(page); assert.equal((await state(page)).broken, k); }
await page.waitForTimeout(1300); await t.shot('lost'); assert.match(await page.textContent('#t-title'), /Three gems/);
await page.locator('#t-buttons button').nth(1).tap(); g = await gem(); at = await t.find(g); await page.touchscreen.tap(at.x, at.y); await page.waitForTimeout(300);
assert.equal((await state(page)).broken, 4); assert.equal((await state(page)).panel, false); console.log('ok losing and digging on');

// A gem that one number proves is not dug by a tap, and a tap just beside a number is for the number.
for (const id of ['ferrox', 'riverdale', 'glacia', 'prisma']) {
  let sure = -1, near = null;
  for (let k = 0; k < 12 && (sure < 0 || !near); k++) {
    await page.evaluate((id) => { blocks.choose(id, 'miner'); blocks.start(true); }, id); await page.waitForTimeout(250); await page.touchscreen.tap(195, 400); await page.waitForTimeout(400); await settle(page);
    if (!near) {
      near = await page.evaluate(() => { const v = blocks.view, f = v.free; for (let y = f.y + 30; y < f.y + f.h - 30; y += 3) for (let x = 30; x < innerWidth - 70; x += 3) { const p = v.pick(x, y), a = blocks.aim(x, y); if (a.near && !blocks.rock.open[p.cell]) return { x, y, cell: p.cell, size: v.blockSize() }; } return null; });
      if (near) { const s0 = await state(page), open = () => page.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)), o = await open();
        for (let q = 0; q < 2; q++) { await page.touchscreen.tap(near.x, near.y); await page.waitForTimeout(120); } if (id === 'ferrox') await t.shot('near'); assert.equal(await open(), o, 'a near miss digs nothing'); assert.equal((await state(page)).broken, s0.broken);
        await page.evaluate(() => { blocks.view.setFocus(-1); }); await page.waitForTimeout(100); }
    }
    sure = await page.evaluate(() => { const r = blocks.rock; for (let i = 0; i < r.n; i++) if (!r.open[i] && r.sure(i) && (r.depth?.[i] ?? 0) === (r.now ?? 0)) return i; return -1; });
    if (sure >= 0) { const s = await t.find(sure); await page.touchscreen.tap(s.x, s.y); await page.waitForTimeout(150); await t.shot('sure-' + id); assert.equal((await state(page)).broken, 0); assert.match(await page.textContent('#say'), /Not dug/); await t.hold(s.x, s.y); assert.equal(await page.evaluate((i) => blocks.rock.mark[i], sure), 1); }
  }
  console.log(`${near ? 'ok' : 'not seen:'} a near miss, ${sure >= 0 ? 'ok' : 'not seen:'} a known gem, on ${id}`);
}
await page.evaluate(() => { blocks.choose('riverdale', 'miner'); blocks.start(true); }); await page.waitForTimeout(300); await page.touchscreen.tap(195, 400); await page.waitForTimeout(400); await settle(page);

// A closed page keeps the dig.
const kept = await page.evaluate(() => [...blocks.rock.open].join(''));
await page.reload(); await page.waitForFunction(() => window.blocks); assert.match(await page.textContent('#go'), /^Keep digging/); await page.tap('#go');
assert.equal(await page.evaluate(() => [...blocks.rock.open].join('')), kept); console.log('ok a dig is kept');

// Onyx: a hold that slides on marks more blocks; the big sizes show and answer.
for (const level of ['miner', 'foreman']) {
  await page.evaluate((l) => { blocks.choose('onyx', l); blocks.start(true); }, level); await page.waitForTimeout(500); await t.shot(`onyx-${level}`);
  const s0 = await page.evaluate(() => { blocks.view.reveal([blocks.rock.geo.at(2, 2, blocks.rock.geo.size[2] - 1)], []); const v = blocks.view, r = blocks.rock, z = r.geo.size[2] - 1; return [1, 2, 3, 4].map((x) => v.spot(r.geo.at(x, 4, z))); });
  await t.touch('touchStart', [s0[0].x, s0[0].y]); await page.waitForTimeout(400); for (const q of s0) { await t.touch('touchMove', [q.x, q.y]); await page.waitForTimeout(30); } await t.touch('touchEnd');
  assert.equal(await page.evaluate(() => blocks.rock.mark.reduce((a, b) => a + b, 0)), 4, 'a slide marks four'); await page.evaluate(() => { blocks.rock.mark.fill(0); blocks.view.dirty = true; });
  const ms = await page.evaluate(() => { const t = performance.now(); blocks.hint(true); return performance.now() - t; }); await page.waitForTimeout(700); await t.shot(`onyx-${level}-hint`); assert.ok(ms < 400, 'a hint is quick: ' + ms);
  await page.evaluate(() => { const r = blocks.rock; blocks.view.setFocus(-1); for (let k = 0; k < 60; k++) { const h = r.hint(); if (!h) break; for (const c of h.cells) if (h.kind === 'mark') r.toggle(c); else { r.dig(c); blocks.view.remove(c); } } blocks.view.glow.clear(); blocks.view.dirty = true; }); await page.waitForTimeout(500); await t.shot(`onyx-${level}-half`);
}
console.log('ok big pictures');

// Onyx: the pictures come in order, so a save with the first six goes on with the seventh.
{
  let v; // A new page each time: a page that closes stores its own dig over the save.
  const visit = async (pictures, level) => {
    await v?.page.close(); v = await open(390, 780);
    await v.page.evaluate(([p, l]) => localStorage.setItem('block-sweeper-4', JSON.stringify({ best: {}, site: 'onyx', level: l, sound: false, met: true, rules: true, run: null, pictures: p })), [pictures, level]);
    await v.page.reload(); await v.page.waitForFunction(() => window.blocks); const info = await v.page.textContent('#all'); await v.page.tap('#go'); return [info, await v.page.evaluate(() => blocks.rock.which)];
  };
  const [info, which] = await visit({ foreman: [3, 0, 5, 1, 4, 2], cadet: [0] }, 'foreman');
  assert.match(info, /6 of 1000/); assert.equal(which, 6, 'the seventh is next');
  await v.page.evaluate(() => blocks.start(true)); assert.equal(await v.page.evaluate(() => blocks.rock.which), 6, 'starting again keeps the picture');
  assert.equal((await visit({ miner: [...Array(10).keys()] }, 'miner'))[1], 10); assert.equal((await visit({ cadet: [0, 2] }, 'cadet'))[1], 1);
  assert.equal((await visit({ cadet: [...Array(12).keys()] }, 'cadet'))[1], 12, 'who had found them all goes on with the new ones');
  assert.ok((await visit({ cadet: [...Array(200).keys()] }, 'cadet'))[1] < 200, 'all found: any of them');
  await v.page.close(); console.log('ok pictures in order');
}

// Onyx: with one end marked, a tap on the number marks the rest, in both modes. And a dig from before the models goes on.
{
  const v = await open(390, 780), { page: q } = v;
  await q.evaluate(() => localStorage.setItem('block-sweeper-4', JSON.stringify({ best: {}, site: 'onyx', level: 'foreman', sound: false, met: true, rules: true, run: null, pictures: { foreman: [0, 1, 2] } })));
  await q.reload(); await q.waitForFunction(() => window.blocks); await q.tap('#go'); await q.waitForTimeout(500);
  for (const tool of ['dig', 'mark']) {
    // A number in sight whose piece starts at one end of its line.
    let at = null;
    for (let turn = 0; turn < 8 && !at; turn++) {
      at = await q.evaluate(() => { const r = blocks.rock, w = blocks.view, f = w.free, tried = new Set(); for (let y = f.y + 10; y < f.y + f.h - 10; y += 6) for (let x = 10; x < innerWidth - 10; x += 6) { const p = w.pick(x, y); if (!(p.hole >= 0) || document.elementFromPoint(x, y)?.id !== 'stage') continue; const l = r.line(p.hole, p.axis); if (tried.has(l)) continue; tried.add(l); if (l.kind !== 1 || l.n < 3 || l.n >= l.cells.length || l.cells.some((c) => r.open[c] || r.mark[c])) continue; const cells = r.gem[l.cells[0]] ? l.cells : r.gem[l.cells.at(-1)] ? [...l.cells].reverse() : null; if (!cells) continue; r.mark[cells[0]] = 1; w.dirty = true; return { x, y, n: l.n, cells }; } w.yaw += 0.8; return null; });
      await q.waitForTimeout(80);
    }
    assert.ok(at, 'a number to tap'); if (tool === 'mark') await q.tap('#mode'); await q.waitForTimeout(250); if (tool === 'dig') await v.shot('fill-before');
    await q.touchscreen.tap(at.x, at.y); await q.waitForTimeout(400); if (tool === 'dig') await v.shot('fill-after');
    assert.deepEqual(await q.evaluate((c) => c.map((i) => blocks.rock.mark[i]), at.cells), at.cells.map((_, k) => +(k < at.n)), 'the number marks its blocks'); assert.equal((await state(q)).broken, 0); assert.match(await q.textContent('#say'), /^All \d+ are marked/);
    if (tool === 'dig') { const n = await q.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)); await q.touchscreen.tap(at.x, at.y); await q.waitForTimeout(500); assert.equal(await q.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)) - n, at.cells.length - at.n, 'and the next tap digs the rest'); }
  }
  const old = { seed: 41, open: '1' + '0'.repeat(1124), mark: '0'.repeat(1125), broken: 1 };
  await q.close(); const o = await open(390, 780);
  await o.page.evaluate((r) => localStorage.setItem('block-sweeper-4', JSON.stringify({ best: {}, site: 'onyx', level: 'foreman', sound: false, met: true, rules: true, run: { site: 'onyx', level: 'foreman', rock: r, time: 60, helped: 0, free: false }, pictures: { foreman: [...Array(41).keys()] } })), old);
  await o.page.reload(); await o.page.waitForFunction(() => window.blocks); assert.match(await o.page.textContent('#go'), /^Keep digging/); await o.page.tap('#go');
  assert.deepEqual(await o.page.evaluate(() => { const r = blocks.rock; return [r.n, r.which, r.broken, r.open[0], r.old]; }), [1125, 41, 1, 1, true]); await o.page.waitForTimeout(400); await o.shot('old-dig');
  await o.page.evaluate(() => { const r = blocks.rock; r.open.forEach((_, i) => { if (!r.gem[i]) r.open[i] = 1; }); r.open[r.gem.indexOf(0)] = 0; blocks.view.show(r); blocks.tap({ cell: r.gem.indexOf(0), num: -1, hole: -1, face: 4 }); });
  await o.page.waitForFunction(() => !document.getElementById('panel').hidden, null, { timeout: 12000 }); await o.page.locator('#t-buttons button').first().tap(); await o.page.waitForTimeout(400);
  assert.deepEqual(await o.page.evaluate(() => [blocks.rock.which, blocks.rock.old]), [42, false], 'the next one is a model');
  // So do digs on the flat drawings of the other levels, which were kept with v 2.
  for (const [level, seed, n] of [['cadet', 4, 75], ['miner', 7, 400]]) {
    const rock = { seed, v: 2, open: '1' + '0'.repeat(n - 1), mark: '0'.repeat(n), broken: 0 };
    await o.page.close(); Object.assign(o, await open(390, 780));
    await o.page.evaluate(([level, seed, rock]) => localStorage.setItem('block-sweeper-4', JSON.stringify({ best: {}, site: 'onyx', level, sound: false, met: true, rules: true, runs: { ['onyx' + level + ':' + seed]: { site: 'onyx', level, rock, time: 60, helped: 0, free: false } }, at: { [level]: seed }, marks: {}, seen: { onyx: 1 }, pictures: {} })), [level, seed, rock]);
    await o.page.reload(); await o.page.waitForFunction(() => window.blocks); assert.match(await o.page.textContent('#go'), /^Keep digging/); await o.page.tap('#go');
    assert.deepEqual(await o.page.evaluate(() => { const r = blocks.rock; return [r.n, r.which, r.open[0], r.old]; }), [n, seed, 1, true]);
  }
  // A finished model, in its colours.
  for (const k of [41, 108]) { await o.page.evaluate((k) => { localStorage.clear(); const r = blocks.rock.constructor, s = blocks.rock; const m = new r(s.site, s.level, k); m.gem.forEach((g, i) => { if (!g) m.open[i] = 1; }); blocks.view.show(m); blocks.view.face(); }, k); await o.page.waitForTimeout(1200); await o.shot('model-' + k); }
  await o.page.close(); console.log('ok a number marks from a known end, and an old dig goes on');
}

// Prisma: a tap on a colour shows that colour alone, and its count falls with a mark.
await page.evaluate(() => { blocks.choose('prisma', 'miner'); blocks.start(true); }); await page.waitForTimeout(400); await page.touchscreen.tap(195, 420); await page.waitForTimeout(400); await settle(page);
const hue = await page.evaluate(() => blocks.rock.gem.findIndex((g, i) => g && !blocks.rock.open[i])), k = await page.evaluate((i) => blocks.rock.color[i], hue), button = page.locator('#colors button').nth(k), count = async () => +(await button.textContent());
const before = await count(); await button.tap(); await page.waitForTimeout(200); await t.shot('one-colour');
assert.ok(await page.evaluate((k) => { const v = blocks.view, r = blocks.rock; return [...r.open.keys()].every((i) => !!v.drawn(i) === (!r.open[i] && r.color[i] === k)); }, k));
await button.tap(); assert.equal(await page.evaluate(() => blocks.view.focus), -1);
at = await t.find(hue); await t.hold(at.x, at.y); assert.equal(await count(), before - 1); console.log('ok colours');

// A drag never digs, a pinch zooms, the slider looks in, the lesson runs.
await page.evaluate(() => { localStorage.clear(); blocks.game.over = true; }); await page.reload(); await page.waitForFunction(() => window.blocks);
await page.tap('#go'); await page.locator('#t-buttons button').nth(0).tap();
const yaw = await page.evaluate(() => blocks.view.yaw);
await t.touch('touchStart', [200, 400]); for (let x = 0; x < 8; x++) { await t.touch('touchMove', [200 + x * 12, 400]); await page.waitForTimeout(16); } await t.touch('touchEnd');
assert.equal((await state(page)).dug, false, 'a drag does not dig'); assert.ok(await page.evaluate(() => blocks.view.yaw) - yaw > 0.4);
await page.waitForTimeout(500); await page.touchscreen.tap(195, 400); await page.waitForTimeout(1700); await t.shot('lesson-ferrox'); assert.match(await page.textContent('#say'), /Each side is a minesweeper board/);
await page.evaluate(() => { localStorage.clear(); blocks.game.over = true; }); await page.reload(); await page.waitForFunction(() => window.blocks); await page.evaluate(() => blocks.choose('riverdale', 'cadet')); await page.tap('#go'); await page.locator('#t-buttons button').nth(0).tap();
await page.waitForTimeout(500); await page.touchscreen.tap(195, 400); await page.waitForTimeout(1700); await t.shot('lesson'); assert.match(await page.textContent('#say'), /Every number was a block/);
const die = await page.evaluate(() => { for (let i = 0; i < blocks.rock.n; i++) if (blocks.view.numbered(i)) { const s = blocks.view.numberSpot(i); if (s && s.x < 330) return { ...s, i }; } });
await page.touchscreen.tap(die.x, die.y); await page.waitForTimeout(400); await t.shot('focus'); assert.equal(await page.evaluate(() => blocks.view.focus), die.i); assert.match(await page.textContent('#say'), /^\d+ gems? (is|are) in (these|this)/);
await page.waitForTimeout(5600); await t.shot('lesson-hint'); await page.evaluate(() => blocks.view.setFocus(-1)); await page.waitForTimeout(700);
await t.touch('touchStart', [150, 400], [250, 400]); await t.touch('touchMove', [100, 400], [300, 400]); await t.touch('touchEnd');
assert.ok(await page.evaluate(() => blocks.view.zoom > 1.8)); await page.waitForTimeout(200); await t.shot('zoom'); await page.evaluate(() => { blocks.view.zoom = 1; });
const bar = await page.locator('#track').boundingBox(), bx = bar.x + bar.width / 2;
await t.touch('touchStart', [bx, bar.y + 12]); await t.touch('touchMove', [bx, bar.y + bar.height * 0.5]); await t.touch('touchEnd'); await page.waitForTimeout(250);
assert.ok((await state(page)).cut > 0, 'the slider takes layers off'); await t.shot('look-in'); console.log('ok drag, pinch, slider, lesson');
await t.touch('touchStart', [bx, bar.y + bar.height * 0.5]); await t.touch('touchMove', [bx, bar.y]); await t.touch('touchEnd'); await page.evaluate(() => blocks.view.setCut(0));
// The rock under the slider can still be tapped.
await page.evaluate(() => { blocks.view.zoom = 2.2; }); await page.waitForTimeout(500);
let under = null;
for (let q = 0; q < 12 && !under; q++) { under = await page.evaluate(([x, y, h]) => { for (let k = 0.4; k < 0.95; k += 0.05) { const c = blocks.view.pick(x, y + h * k).cell; if (c >= 0 && !blocks.rock.mark[c]) return { c, y: y + h * k }; } blocks.view.yaw += 0.5; return null; }, [bx, bar.y, bar.height]); await page.waitForTimeout(80); }
assert.ok(under, 'a block lies under the slider'); await t.hold(bx, under.y); assert.equal(await page.evaluate((i) => blocks.rock.mark[i], under.c), 1); assert.equal((await state(page)).cut, 0); await page.evaluate(() => { blocks.view.zoom = 1; }); console.log('ok the rock under the slider');
await page.tap('#menu'); await page.waitForTimeout(250); await t.shot('menu-panel'); assert.ok((await state(page)).panel, 'the menu opens');
await page.locator('#t-buttons button').nth(0).tap();
// A finger that rests on a wall shows what its number counts, and digs nothing if it slides off.
await page.evaluate(() => { blocks.choose('ferrox', 'miner'); blocks.start(true); }); await page.waitForTimeout(300); if ((await state(page)).panel) await page.locator('#t-buttons button').last().tap(); await page.touchscreen.tap(195, 400); await page.waitForTimeout(300); await settle(page);
await page.evaluate(() => { blocks.view.setCut(0); blocks.view.glow.clear(); blocks.view.framed.clear(); });
const wall = await page.evaluate(() => { const v = blocks.view, f = v.free; for (let y = f.y + 60; y < f.y + f.h - 60; y += 9) for (let x = 60; x < 330; x += 9) { const p = v.pick(x, y); if (p.hole >= 0 && blocks.rock.number(p.hole, p.axis)) return [x, y]; } });
if (wall) { const n = await page.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)); await t.touch('touchStart', wall); await page.waitForTimeout(190); assert.ok(await page.evaluate(() => blocks.view.peek)); await t.shot('peek'); await t.touch('touchMove', [wall[0] + 40, wall[1]]); await t.touch('touchEnd'); assert.equal(await page.evaluate(() => blocks.rock.open.reduce((a, b) => a + b, 0)), n); console.log('ok peek'); }
assert.ok(wall, 'a surface number can be touched'); assert.equal(await page.locator('#slice').isVisible(), false);
await page.waitForTimeout(500); await page.touchscreen.tap(...wall); await page.waitForTimeout(300); await t.shot('surface'); assert.match(await page.textContent('#say'), /^\d+ gems? (is|are) in the /); console.log('ok a tap on a surface number');

for (const [w, h] of [[360, 640], [844, 390], [1280, 800]]) {
  const v = await open(w, h, 1); await v.page.waitForTimeout(400); await v.shot(`menu-${w}`); assert.ok(await v.page.evaluate(() => [...document.querySelectorAll('#pick button')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 6; })), 'the whole menu is in view');
  await v.page.evaluate((w) => { blocks.choose(w > 800 ? 'riverdale' : 'ferrox', 'foreman'); blocks.start(true); document.getElementById('panel').hidden = true; blocks.game.paused = false; }, w);
  await v.page.waitForTimeout(300); await v.page.evaluate(() => { const r = blocks.rock; blocks.tap({ cell: [...r.gem.keys()].filter((i) => r.geo.nb[i].length < 6).at(-1), num: -1, face: 2 }); });
  if (w === 360) { await v.page.evaluate(() => { blocks.choose('onyx', 'cadet'); blocks.start(true); }); await v.page.waitForTimeout(200); await v.shot('rules-360'); assert.ok(await v.page.evaluate(() => { return ['.card', '#t-body'].every((k) => { const c = document.querySelector('#panel ' + k); return c.scrollHeight <= c.clientHeight + 1; }) && document.querySelectorAll('#t-body .face').length === 5; }), 'the rules and their pictures fit a small screen'); await v.page.evaluate(() => { const b = document.querySelector('#panel .card'); b.scrollTop = 9999; }); await v.shot('rules-360-end'); await v.page.locator('#t-buttons button').first().tap(); await v.page.waitForTimeout(100); await v.page.locator('#t-buttons button').nth(1).tap(); await v.page.waitForTimeout(900); await v.shot('rules-360-lesson'); continue; }
  await v.page.waitForTimeout(1200); await v.page.evaluate(() => blocks.hint()); await v.page.waitForTimeout(900); await v.shot(`dig-${w}`);
}
await browser.close();
assert.deepEqual(errors, []);
console.log('ok, no errors in the console');
