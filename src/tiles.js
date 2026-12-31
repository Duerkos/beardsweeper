// The small pictures on the blocks, drawn once per rock on one texture.
import * as THREE from 'three';
import { DIGITS, HUES } from './look.js';

const P = 16, COLS = 8;
export const TILE = { crust: 0, inner: 2, mark: 4, hue: COLS };
export const tileUV = (t) => [(t % COLS) / COLS, 1 - (Math.floor(t / COLS) + 1) / 2, 1 / COLS, 1 / 2];

function dots(g, image, tint, x, y, rim) {
  const c = Object.assign(document.createElement('canvas'), { width: P, height: P }), d = c.getContext('2d', { willReadFrequently: true });
  d.imageSmoothingQuality = 'high'; d.drawImage(image, 0, 0, P, P);
  const px = d.getImageData(0, 0, P, P), a = px.data;
  for (let i = 0; i < P * P; i++) {
    const u = i % P, v = Math.floor(i / P);
    // A light edge above and a dark one below, so that every block can be told apart.
    const k = v === 0 || u === 0 ? 1.28 : v === P - 1 || u === P - 1 ? 0.62 : 1;
    for (let ch = 0; ch < 3; ch++) a[i * 4 + ch] = Math.min(255, (a[i * 4 + ch] * 1.05 + rim) * tint[ch] * k);
  }
  g.putImageData(px, x, y);
}
/** A marked block: one big cut ruby, whatever rock it is in. */
function ruby(g, x, y) {
  for (let v = 0; v < P; v++) for (let u = 0; u < P; u++) {
    const a = u - 7.5, b = v - 7.5, d = Math.abs(a) + Math.abs(b), edge = Math.min(u, v, 15 - u, 15 - v);
    g.fillStyle = edge === 0 ? (u + v < 15 ? '#ff8fa6' : '#7a0022') : d < 5 ? (b < 0 && a < 0 ? '#ffd0da' : '#ff5c7c') : a + b < 0 ? (a < b ? '#ff2a55' : '#ff1744') : a < b ? '#d40034' : '#b8002c';
    g.fillRect(x + u, y + v, 1, 1);
  }
}
/** A block of Prisma in one of its colours, with the sign of that colour. */
function hue(g, image, k, x, y) {
  const { css, sign } = HUES[k], c = new THREE.Color().setStyle(css, THREE.LinearSRGBColorSpace);
  dots(g, image, [1, 1, 1], x, y, 14);
  const px = g.getImageData(x, y, P, P), a = px.data;
  for (let i = 0; i < P * P; i++) {
    const u = i % P, v = Math.floor(i / P), l = Math.min(1.25, 0.72 + (a[i * 4] + a[i * 4 + 1] + a[i * 4 + 2]) / 765 * 0.8);
    const s = u > 2 && v > 2 && u < 13 && v < 13 && sign[(v - 3) >> 1][(u - 3) >> 1] === '#' ? 0.66 : 1;
    [c.r, c.g, c.b].forEach((q, ch) => { a[i * 4 + ch] = Math.min(255, q * 255 * l * s); });
  }
  g.putImageData(px, x, y);
}

export function blockTexture(look, images, colors) {
  const c = Object.assign(document.createElement('canvas'), { width: P * COLS, height: P * 2 }), g = c.getContext('2d', { willReadFrequently: true });
  for (let k = 0; k < 2; k++) {
    if (colors) hue(g, images[look.crust[k]], k * 4, k * P, 0); else dots(g, images[look.crust[k]], look.crustTint, k * P, 0, 22);
    dots(g, images[look.inner[k]], look.tint, (2 + k) * P, 0, 14);
  }
  ruby(g, TILE.mark * P, 0);
  if (colors) HUES.forEach((_, k) => hue(g, images[look.crust[k % 2]], k, k * P, P));
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** The numbers 0 to 26, FRAME, which goes around one that is pointed at, the signs of
 *  a nonogram number: in two pieces, and in three or more, and ASK, for no number. */
export const FRAME = 31, RING = 30, BOX = 29, ASK = 28;
const colorOf = (n) => DIGITS[Math.min(n, DIGITS.length - 1)];
function digitSheet() {
  const S = 128, c = Object.assign(document.createElement('canvas'), { width: S * 8, height: S * 4 }), g = c.getContext('2d');
  g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#090c14'; g.lineWidth = 22;
  // The letters are 5/8 of the font's size high: this puts their middle in the middle of the tile.
  const write = (text, k, size, color) => { const x = (k % 8 + 0.5) * S, y = (Math.floor(k / 8) + 0.5) * S + size * 0.3125; g.font = `${size}px Future, sans-serif`; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); };
  for (let n = 0; n < 27; n++) {
    write(n, n, n > 9 ? 78 : 104, colorOf(n));
  }
  write('?', ASK, 92, '#c3cde4');
  g.strokeStyle = '#fff'; g.lineWidth = 11; g.strokeRect(7 * S + 7, 3 * S + 7, S - 14, S - 14);
  for (const [color, wide] of [['#090c14', 19], ['#fff', 8]]) {
    g.strokeStyle = color; g.lineWidth = wide;
    g.beginPath(); g.arc(6.5 * S, 3.5 * S, S / 2 - 12, 0, 7); g.stroke(); g.strokeRect(5 * S + 13, 3 * S + 13, S - 26, S - 26);
  }
  return c;
}
export function digitTexture() {
  const t = new THREE.CanvasTexture(digitSheet()); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  return t;
}
export const digitUV = (k) => [(k % 8) / 8 + 0.001, 1 - (Math.floor(k / 8) + 1) / 4 + 0.002, 0.123, 0.246];

/** A little cube for the buttons, with a gem in one side. */
export function cubeIcon(look, images, colors) {
  const src = blockTexture(look, images, colors).image, c = Object.assign(document.createElement('canvas'), { width: 96, height: 100 }), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const side = (t, m, dark) => { g.setTransform(...m); g.drawImage(src, (t % COLS) * P, Math.floor(t / COLS) * P, P, P, 0, 0, 1, 1); g.fillStyle = `rgba(5,8,20,${dark})`; g.fillRect(0, 0, 1, 1); };
  const [a, b, d] = colors ? [TILE.hue, TILE.mark, TILE.hue + 2] : [0, TILE.mark, 1];
  side(a, [44, 22, -44, 22, 48, 4], 0); side(b, [44, 22, 0, 48, 4, 26], 0.05); side(d, [44, -22, 0, 48, 48, 48], 0.42);
  return c.toDataURL();
}
/** One face of a block just as it looks in a nonogram, for the rules: its number with its sign, or ASK. */
export function faceIcons(look, images, faces) {
  const src = blockTexture(look, images).image, sheet = digitSheet(), S = 128;
  return faces.map(([k, sign]) => {
    const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d');
    g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, P, P, 0, 0, S, S); g.imageSmoothingEnabled = true;
    const put = (n, size) => g.drawImage(sheet, (n % 8) * S, Math.floor(n / 8) * S, S, S, S / 2 - size, S / 2 - size, size * 2, size * 2);
    put(k, S * (sign ? 0.32 : 0.42)); if (sign) put(sign, S * 0.48);
    return c.toDataURL();
  });
}
/** A whole ruby block, for the mark button. */
export function rubyIcon() {
  const src = Object.assign(document.createElement('canvas'), { width: P, height: P }); ruby(src.getContext('2d'), 0, 0);
  return src.toDataURL();
}
