// The kit that the hard models of Onyx are built with: solids on a grid of blocks.
// x goes to the right, y up, z to the front (to the player). Places can be anything:
// the empty space around a model is cut off at the end. A colour is a letter of PAINT
// (src/pictures.js); with ~ in front it only repaints blocks that are there, and '.'
// takes blocks away.
let grid = new Map(), named = [];
const key = (x, y, z) => x + ',' + y + ',' + z, R = Math.round;
const put = (c, x, y, z) => { const k = key(R(x), R(y), R(z)); if (c === '.') grid.delete(k); else if (c[0] !== '~') grid.set(k, c); else if (grid.has(k)) grid.set(k, c[1]); };
const each = (x0, x1, y0, y1, z0, z1, f) => { for (let x = Math.ceil(x0); x <= x1; x++) for (let y = Math.ceil(y0); y <= y1; y++) for (let z = Math.ceil(z0); z <= z1; z++) f(x, y, z); };

/** One block. */
export const D = put;
/** A box. */
export const B = (c, x0, x1, y0, y1, z0, z1) => each(x0, x1, y0, y1, z0, z1, (x, y, z) => put(c, x, y, z));
/** An egg, by its middle and its radii. */
export const E = (c, a, b, d, rx, ry = rx, rz = rx) => each(a - rx, a + rx, b - ry, b + ry, d - rz, d + rz, (x, y, z) => { if (((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 + ((z - d) / rz) ** 2 <= 1) put(c, x, y, z); });
const AX = { x: (t, a, b) => [t, a, b], y: (t, a, b) => [a, t, b], z: (t, a, b) => [a, b, t] };
/** A round bar or cone along an axis: a, b is its middle on the other two (in the order x, y, z). */
export const C = (c, axis, a, b, from, to, r, r2 = r) => { for (let t = from; t <= to; t++) { const q = to === from ? r : r + (r2 - r) * (t - from) / (to - from); for (let i = Math.ceil(a - q); i <= a + q; i++) for (let j = Math.ceil(b - q); j <= b + q; j++) if ((i - a) ** 2 + (j - b) ** 2 <= q * q) put(c, ...AX[axis](t, i, j)); } };
/** A bar between two places. */
export const L = (c, p, q, r = 0.6, r2 = r) => { const n = Math.ceil(Math.max(...p.map((v, i) => Math.abs(q[i] - v))) * 2) || 1; for (let k = 0; k <= n; k++) { const m = p.map((v, i) => v + (q[i] - v) * k / n), s = r + (r2 - r) * k / n; if (s < 0.8) put(c, ...m); else E(c, ...m, s); } };
/** A ring around an axis. */
export const T = (c, axis, x, y, z, big, small) => { const o = big + small, m = { x, y, z }; each(x - o, x + o, y - o, y + o, z - o, z + o, (i, j, k) => { const q = { x: i - m.x, y: j - m.y, z: k - m.z }, h = q[axis]; q[axis] = 0; if ((Math.hypot(q.x, q.y, q.z) - big) ** 2 + h * h <= small * small) put(c, i, j, k); }); };
/** Turned on a lathe, from the bottom up: a radius for each layer, and one colour or one for each. */
export const V = (c, x, z, y0, radii) => radii.forEach((r, k) => C(c.length > 1 && c[0] !== '~' ? c[Math.min(k, c.length - 1)] : c, 'y', x, z, y0 + k, y0 + k, r));
/** A drawing with the same depth everywhere, by its top left corner. */
export const S = (z0, z1, x0, y1, rows) => rows.forEach((t, j) => [...t].forEach((c, i) => { if (c !== '.' && c !== ' ') B(c === '_' ? '.' : c, x0 + i, x0 + i, y1 - j, y1 - j, z0, z1); }));
/** Paints the first block that is met from one side: front, back, right, left or top. */
export const P = (side, a0, b1, rows) => rows.forEach((t, j) => [...t].forEach((c, i) => {
  if (c === '.' || c === ' ') return;
  const a = a0 + i, b = b1 - j;
  for (let q = 40; q > -40; q--) { const p = { front: [a, b, q], back: [a, b, -q], right: [q, b, a], left: [-q, b, a], top: [a, q, b] }[side].map(R); if (grid.has(key(...p))) { put(c, ...p); return; } }
}));
/** Mirrors what is there, left and right (X) or front and back (Z), around a middle. */
export const X = (m = 7) => { for (const [k, c] of [...grid]) { const [x, y, z] = k.split(',').map(Number); if (!grid.has(key(2 * m - x, y, z))) put(c, 2 * m - x, y, z); } };
export const Z = (m = 0) => { for (const [k, c] of [...grid]) { const [x, y, z] = k.split(',').map(Number); if (!grid.has(key(x, y, 2 * m - z))) put(c, x, y, 2 * m - z); } };
/** Names what was built, and starts the next one. */
export const M = (name, build) => named.push([name, build]);

/** All of them: name, size and a letter for each block, in the order of the game. */
export const built = () => named.map(([name, build]) => {
  grid = new Map(); build();
  const p = [...grid.keys()].map((k) => k.split(',').map(Number)), lo = [0, 1, 2].map((a) => Math.min(...p.map((q) => q[a]))), hi = [0, 1, 2].map((a) => Math.max(...p.map((q) => q[a]))), size = lo.map((v, a) => hi[a] - v + 1), cells = [];
  for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) cells.push(grid.get(key(x, y, z)) || '.');
  return { name, size, cells };
});
