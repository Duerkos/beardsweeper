// A save as text, to move it by hand: every site and every browser keeps its own.
// What comes in may be anything, so it is built anew from the parts that make sense.
import { SITES, LEVELS } from './sites.js';
import { PICTURES } from './pictures.js';

const PLAIN = 'BEARD0.', PACKED = 'BEARD1.';
const pipe = async (bytes, by) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer());

export async function encode(saved) {
  const { best, pictures, marks, runs, at, seen, met, rules } = saved;
  let bytes = new TextEncoder().encode(JSON.stringify({ best, pictures, marks, runs, at, seen, met, rules })), sign = PLAIN;
  if (globalThis.CompressionStream) try { bytes = await pipe(bytes, new CompressionStream('deflate-raw')); sign = PACKED; } catch { /* as it is */ }
  let s = '';
  for (let k = 0; k < bytes.length; k += 8192) s += String.fromCharCode(...bytes.subarray(k, k + 8192));
  return sign + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/** The save in a text, or null when there is none. */
export async function decode(text) {
  try {
    const t = text.replace(/\s/g, ''), sign = t.slice(0, PLAIN.length);
    if (sign !== PLAIN && sign !== PACKED) return null;
    let bytes = Uint8Array.from(atob(t.slice(sign.length).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    if (sign === PACKED) bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    return clean(JSON.parse(new TextDecoder().decode(bytes)));
  } catch { return null; }
}

const object = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const time = (t) => typeof t === 'number' && t >= 0 && t < 1e9;
const star = (n) => [1, 2, 3].includes(n);
const count = (n) => Number.isInteger(n) && n >= 0;
/** Only numbers, yes and no, and lists of them: the pieces of a rock. */
const simple = (v) => v === null || ['number', 'boolean'].includes(typeof v) || (typeof v === 'string' && /^\w*$/.test(v)) || (typeof v === 'object' && Object.values(v).every(simple));
const digOf = (r) => {
  const k = object(r.rock);
  return count(k.seed) && /^[01]+$/.test(k.open) && /^[01]+$/.test(k.mark) && k.open.length === k.mark.length && count(k.broken) && simple(k)
    && (k.pieces === undefined || (Array.isArray(k.pieces) && k.pieces.every((p) => Array.isArray(p?.cells) && p.cells.every((i) => count(i) && i < k.open.length)))) && time(r.time) && count(r.helped);
};

function clean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const s = { best: {}, pictures: {}, marks: {}, runs: {}, at: {}, seen: {}, met: !!o.met, rules: !!o.rules };
  for (const site of SITES) {
    if (object(o.seen)[site.id]) s.seen[site.id] = 1;
    for (const { id } of LEVELS) {
      const key = site.id + id, b = object(object(o.best)[key]);
      if (star(b.stars) && time(b.time)) s.best[key] = { stars: b.stars, time: b.time };
      for (const k of site.rows ? PICTURES[id].map((_, j) => key + ':' + j) : [key]) {
        const r = object(object(o.runs)[k]);
        if (digOf(r) && (site.rows || r.rock.pieces)) s.runs[k] = { site: site.id, level: id, rock: r.rock, time: r.time, helped: r.helped, free: !!r.free };
      }
    }
  }
  for (const { id } of LEVELS) {
    const all = PICTURES[id].length, list = object(o.pictures)[id], m = object(object(o.marks)[id]), k = object(o.at)[id];
    if (Array.isArray(list)) s.pictures[id] = [...new Set(list.filter((j) => count(j) && j < all))];
    for (let j = 0; j < all; j++) if (Array.isArray(m[j]) && star(m[j][0]) && time(m[j][1])) (s.marks[id] ||= {})[j] = [m[j][0], m[j][1]];
    if (count(k) && k < all) s.at[id] = k;
  }
  return s;
}

/** Puts a save into this one. Nothing here is lost: the best of both stays, and of two digs the longer one. */
export function join(saved, more) {
  const better = (a, b) => (!a ? b : !b ? a : [Math.max(a[0], b[0]), Math.min(a[1], b[1])]);
  for (const [k, b] of Object.entries(more.best)) { const a = saved.best[k], [stars, t] = better(a && [a.stars, a.time], [b.stars, b.time]); saved.best[k] = { stars, time: t }; }
  for (const [l, list] of Object.entries(more.pictures)) saved.pictures[l] = [...new Set([...(saved.pictures[l] || []), ...list])];
  for (const [l, m] of Object.entries(more.marks)) for (const [k, b] of Object.entries(m)) (saved.marks[l] ||= {})[k] = better(saved.marks[l]?.[k], b);
  for (const [k, r] of Object.entries(more.runs)) if (!(saved.runs[k]?.time >= r.time)) saved.runs[k] = r;
  // The nonogram that comes next: the chosen one, unless it is found now and nobody digs it.
  for (const { id } of LEVELS) {
    const idle = (k) => saved.pictures[id]?.includes(k) && !saved.runs['onyx' + id + ':' + k];
    if (saved.at[id] === undefined || idle(saved.at[id])) saved.at[id] = more.at[id];
    if (saved.at[id] === undefined || idle(saved.at[id])) delete saved.at[id];
  }
  Object.assign(saved.seen, more.seen);
  saved.met ||= more.met; saved.rules ||= more.rules;
  return saved;
}
