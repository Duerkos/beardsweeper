// Models written as text, one a line: name | hint | pieces. Files are <level>*.txt.
// A piece is a shape, a colour of PAINT and the box it fills: x, x, y, y, z, z, a digit
// each (a to e are 10 to 14), both ends included. x goes right, y up, z to the player.
//   R040104   a box                     oR040104  an egg            x y z  a round bar that way
//   c v       a cone, point up or down  p         a pyramid         t u    half an egg, up or down
//   i j k     a ring around x, y or z   ~R040104  repaints blocks   .040104 takes blocks away (o.040104 an egg of them)
//   /R000444  a thin line from x y z to x y z     =R000444 a thick one
//   fK1224    paints the blocks in front at x 1 to 2, y 2 to 4      bK1224 those at the back
// m at the end adds its mirror image left and right, d front and back, q both. x8 or z6 on
// its own sets where the mirror is: the sum of two places that face each other.
// In a file with the line %centre a box is its middle x, lowest y, middle z, width, height
// and length instead: R707395 is 3 wide around x 7. f and b are middle x, lowest y, width, height.
// A line %soft takes the hard edges off every box of 5 blocks or more, but for the bottom ones.
// A line $man pieces, with #1 #2 for colours, is a part that others use as man:RB.
// A model that comes out a little too long or short is stretched to its length.
export const LONG = { cadet: 5, miner: 10, foreman: 15 };
const PIECE = /^([oxyzcvptuijk~/=fb]?)([A-Z.])([0-9a-f]{4}|[0-9a-f]{6})([mdq]?)$/;

function draw(pieces, k, long, centre, soft) {
  const grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z; let mx = long - 1, mz = long - 1;
  const put = (c, x, y, z, over) => { const at = key(x, y, z); if (c === '.') grid.delete(at); else if (!over || grid.has(at)) grid.set(at, c); };
  const fill = (op, c, a) => {
    if (op === 'f' || op === 'b') {
      const s = op === 'f' ? 1 : -1, [x0, x1, y0, y1] = a.map((v, i) => (i % 2 ? Math.max(Math.round((v + 1) * k) - 1, Math.round(a[i - 1] * k)) : Math.round(v * k)));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = 30 * s; z !== -30 * s; z -= s) if (grid.has(key(x, y, z))) { put(c, x, y, z); break; }
      return;
    }
    if (op === '/' || op === '=') {
      const p = a.slice(0, 3).map((v) => (v + 0.5) * k - 0.5), q = a.slice(3).map((v) => (v + 0.5) * k - 0.5), n = Math.ceil(Math.max(...p.map((v, i) => Math.abs(q[i] - v)))) * 2 || 1, r = op === '=' ? 1 : 0;
      for (let s = 0; s <= n; s++) { const m = p.map((v, i) => Math.round(v + (q[i] - v) * s / n)); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 2) put(c, m[0] + x, m[1] + y, m[2] + z); }
      return;
    }
    const lo = [], hi = []; for (let i = 0; i < 3; i++) { lo[i] = Math.round(a[i * 2] * k); hi[i] = Math.max(lo[i], Math.round((a[i * 2 + 1] + 1) * k) - 1); }
    const mid = lo.map((v, i) => (v + hi[i]) / 2), rad = lo.map((v, i) => (hi[i] - v + 1) / 2), high = hi[1] - lo[1] + 1;
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const u = (x - mid[0]) / rad[0], v = (y - mid[1]) / rad[1], w = (z - mid[2]) / rad[2], up = (y - lo[1] + 0.5) / high, E = 1.02;
      const ring = (p, q, rp, rq) => p * p + q * q <= E && (rp <= 1 || rq <= 1 || (p * rp / (rp - 1)) ** 2 + (q * rq / (rq - 1)) ** 2 > 1);
      const edge = (x === lo[0] || x === hi[0]) + (y === hi[1]) + (z === lo[2] || z === hi[2]), box = !(soft && edge > 1 && Math.min(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) > 3 && c !== '.');
      const on = { '': box, '~': true, o: u * u + v * v + w * w <= E, x: v * v + w * w <= E, y: u * u + w * w <= E, z: u * u + v * v <= E,
        c: Math.hypot(u, w) <= Math.max(1.06 - up, 0.75 / Math.max(rad[0], rad[2])), v: Math.hypot(u, w) <= Math.max(up + 0.06, 0.75 / Math.max(rad[0], rad[2])), p: Math.max(Math.abs(u), Math.abs(w)) <= Math.max(1.02 - up, 0.6 / Math.min(rad[0], rad[2])),
        t: u * u + (up - 0.5 / high) ** 2 + w * w <= E, u: u * u + (1 - up - 0.5 / high) ** 2 + w * w <= E, i: ring(v, w, rad[1], rad[2]), j: ring(u, w, rad[0], rad[2]), k: ring(u, v, rad[0], rad[1]) }[op];
      if (on) put(c, x, y, z, op === '~');
    }
  };
  for (const t of pieces) {
    const at = /^([xz])(\d+)$/.exec(t); if (at) { if (at[1] === 'x') mx = +at[2]; else mz = +at[2]; continue; }
    const m = PIECE.exec(t); if (!m) throw new Error('what is ' + t);
    const [, op, c, digits, by] = m, line = op === '/' || op === '='; let a = [...digits].map((d) => parseInt(d, 16));
    if ((a.length === 4) !== (op === 'f' || op === 'b')) throw new Error('what is ' + t);
    if (centre && !line) { const [x, y] = a; if (a.length === 4) { const [, , w, h] = a; a = [x - (w >> 1), x - (w >> 1) + w - 1, y, y + h - 1]; } else { const [, , z, w, h, l] = a; a = [x - (w >> 1), x - (w >> 1) + w - 1, y, y + h - 1, z - (l >> 1), z - (l >> 1) + l - 1]; } }
    if (a.length === 6 && !line && (a[0] > a[1] || a[2] > a[3] || a[4] > a[5])) throw new Error('turned around: ' + t);
    const X = (b) => (line ? [mx - b[0], b[1], b[2], mx - b[3], b[4], b[5]] : [mx - b[1], mx - b[0], ...b.slice(2)]), Z = (b) => (line ? [b[0], b[1], mz - b[2], b[3], b[4], mz - b[5]] : [...b.slice(0, 4), mz - b[5], mz - b[4]]);
    const l = [a]; if (by === 'm' || by === 'q') l.push(X(a)); if (by === 'd' || by === 'q') l.push(...l.map(Z)); for (const b of l) fill(op, c, b);
  }
  // A part that floats moves to the nearest block of the rest, or goes when it is a scrap.
  const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], at3 = (at) => at.split(',').map(Number);
  for (let turn = 0; turn < 60; turn++) {
    const seen = new Set(), parts = [];
    for (const at of grid.keys()) { if (seen.has(at)) continue; const part = [at]; seen.add(at); for (const b of part) { const [x, y, z] = at3(b); for (const [i, j, l] of SIDES) { const n = key(x + i, y + j, z + l); if (grid.has(n) && !seen.has(n)) { seen.add(n); part.push(n); } } } parts.push(part); }
    if (parts.length < 2) break;
    parts.sort((a, b) => b.length - a.length); const part = parts.pop(), held = part.map((at) => [at3(at), grid.get(at)]); part.forEach((at) => grid.delete(at));
    const fits = (dx, dy, dz) => held.some(([[x, y, z]]) => SIDES.some(([i, j, l]) => grid.has(key(x + dx + i, y + dy + j, z + dz + l))));
    let move = null;
    for (let far = 0; far < 7 && !move; far++) for (const d of [[0, -far, 0], [0, far, 0], [far, 0, 0], [-far, 0, 0], [0, 0, far], [0, 0, -far]]) if (fits(...d)) { move = d; break; }
    if (move) for (const [[x, y, z], c] of held) put(c, x + move[0], y + move[1], z + move[2]);
    else if (held.length > 3) throw new Error(held.length + ' loose blocks, at ' + part[0]);
  }
  const p = [...grid.keys()].map((q) => q.split(',').map(Number)), lo = [0, 1, 2].map((a) => Math.min(...p.map((q) => q[a]))), hi = [0, 1, 2].map((a) => Math.max(...p.map((q) => q[a]))), cells = [];
  for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) cells.push(grid.get(key(x, y, z)) || '.');
  return { size: lo.map((v, a) => hi[a] - v + 1), cells };
}

/** Reads one file of models. */
export function read(text, level) {
  const centre = /^%centre/m.test(text), soft = /^%soft/m.test(text), short = new Map([...text.matchAll(/^\$(\w+) (.*)/gm)].map(([, n, p]) => [n, p]));
  text = text.replace(/ (\w+):([A-Z]+)/g, (t, n, c) => ' ' + short.get(n).replace(/#(\d)/g, (q, i) => c[i - 1]));
  return text.replace(/^[%$].*/gm, '').split('\n').filter((t) => t.trim() && t[0] !== '#').map((t) => {
    const [name, hint, pieces] = t.split('|').map((q) => q.trim()), list = pieces.split(/\s+/), long = LONG[level];
    try {
      let best = null;
      for (let d = 0; d < 40 && !best; d++) for (const k of d ? [1 + d / 50, 1 - d / 50] : [1]) { const m = draw(list, k, long, centre, soft); if (Math.max(...m.size) === long) { best = m; break; } }
      if (!best) throw new Error('is not ' + long + ' long');
      return { name, hint, ...best };
    } catch (e) { throw new Error(`${name}: ${e.message}`); }
  });
}
