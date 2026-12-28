// The small pictures on the blocks, drawn once per rock on one texture.
import * as THREE from 'three';
import { DIGITS } from './look.js';

const P = 16, COLS = 8;
export const TILE = { crust: 0, inner: 2, crustOre: 4, innerOre: 6 };
export const tileUV = (t) => [(t % COLS) / COLS, 1 - (Math.floor(t / COLS) + 1) / 2, 1 / COLS, 1 / 2];

const ORE = ['................', '................', '...##...........', '..#oo#....##....', '..#ooo#..#oo#...', '...#oo#..#o#....', '....##....#.....', '................', '.......##.......', '..##..#oo#......', '.#oo#.#ooo#.##..', '.#o#...#oo##oo#.', '..#.....##.#oo#.', '............##..', '................', '................'];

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
function ore(g, x, y, color) {
  const c = new THREE.Color(color), light = '#' + c.clone().lerp(new THREE.Color('#fff'), 0.45).getHexString();
  for (let v = 0; v < P; v++) for (let u = 0; u < P; u++) {
    const s = ORE[v][u];
    if (s === '.') continue;
    g.fillStyle = s === '#' ? '#10131f' : (u + v) % 3 === 0 ? light : color;
    g.fillRect(x + u, y + v, 1, 1);
  }
}

export function blockTexture(look, images) {
  const c = Object.assign(document.createElement('canvas'), { width: P * COLS, height: P * 2 }), g = c.getContext('2d');
  for (let k = 0; k < 2; k++) {
    dots(g, images[look.crust[k]], look.crustTint, k * P, 0, 22); dots(g, images[look.inner[k]], look.tint, (2 + k) * P, 0, 14);
    dots(g, images[look.crust[k]], look.crustTint, (4 + k) * P, 0, 22); ore(g, (4 + k) * P, 0, look.gem);
    dots(g, images[look.inner[k]], look.tint, (6 + k) * P, 0, 14); ore(g, (6 + k) * P, 0, look.gem);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** The numbers 0 to 26, and FRAME, which goes around one that is pointed at. */
export const FRAME = 31;
export const colorOf = (n) => DIGITS[Math.min(n, DIGITS.length - 1)];
export function digitTexture() {
  const S = 128, c = Object.assign(document.createElement('canvas'), { width: S * 8, height: S * 4 }), g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#090c14'; g.lineWidth = 22;
  for (let n = 0; n < 27; n++) {
    const x = (n % 8 + 0.5) * S, y = (Math.floor(n / 8) + 0.5) * S - 1;
    g.font = `${n > 9 ? 78 : 104}px Future, sans-serif`; g.strokeText(n, x, y); g.fillStyle = colorOf(n); g.fillText(n, x, y);
  }
  g.strokeStyle = '#fff'; g.lineWidth = 11; g.strokeRect(7 * S + 7, 3 * S + 7, S - 14, S - 14);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  return t;
}
export const digitUV = (k) => [(k % 8) / 8 + 0.001, 1 - (Math.floor(k / 8) + 1) / 4 + 0.002, 0.123, 0.246];

/** A little cube for the buttons. */
export function cubeIcon(look, images) {
  const src = blockTexture(look, images).image, c = Object.assign(document.createElement('canvas'), { width: 96, height: 100 }), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const side = (t, m, dark) => { g.setTransform(...m); g.drawImage(src, (t % COLS) * P, Math.floor(t / COLS) * P, P, P, 0, 0, 1, 1); g.fillStyle = `rgba(5,8,20,${dark})`; g.fillRect(0, 0, 1, 1); };
  side(0, [44, 22, -44, 22, 48, 4], 0); side(TILE.crustOre, [44, 22, 0, 48, 4, 26], 0.18); side(1, [44, -22, 0, 48, 48, 48], 0.42);
  return c.toDataURL();
}
