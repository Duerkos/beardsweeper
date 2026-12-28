// The dwarf, out of boxes: Borin of Astro Beards, with his white beard, his lamp,
// his jetpack and his pick.
import * as THREE from 'three';

const mats = new Map();
const mat = (c, glow) => { const k = c + glow; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, emissive: glow ? c : 0, emissiveIntensity: glow || 0 })); return mats.get(k); };
const cube = new THREE.BoxGeometry(1, 1, 1);
function box(parent, color, [w, h, d], [x, y, z], glow = 0) {
  const m = new THREE.Mesh(cube, mat(color, glow)); m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m;
}
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const NAVY = '#35507d', DARK = '#22334f', GOLD = '#f0b52c', SKIN = '#d98e5f', WHITE = '#f3f1ea', STEEL = '#5b667c', CYAN = '#5fe3ff', GLOVE = '#7a4c2c';

export class Dwarf extends THREE.Group {
  constructor() { // He looks to +z and is about 1 high.
    super();
    const b = this.body = joint(this, 0, 0, 0);
    box(b, NAVY, [0.46, 0.34, 0.34], [0, 0.32, 0]); box(b, GOLD, [0.48, 0.07, 0.36], [0, 0.19, 0]); box(b, GOLD, [0.13, 0.11, 0.05], [0, 0.19, 0.18]);
    this.head = joint(b, 0, 0.5, 0.02);
    const h = this.head;
    box(h, SKIN, [0.36, 0.24, 0.32], [0, 0.12, 0]);
    box(h, SKIN, [0.09, 0.09, 0.08], [0, 0.11, 0.19]);
    for (const s of [-1, 1]) { box(h, '#161821', [0.05, 0.06, 0.02], [s * 0.09, 0.16, 0.165]); box(h, WHITE, [0.11, 0.035, 0.04], [s * 0.09, 0.205, 0.17]); box(h, SKIN, [0.07, 0.11, 0.07], [s * 0.21, 0.13, -0.02]); }
    box(h, WHITE, [0.4, 0.13, 0.12], [0, 0.03, 0.14]); box(h, WHITE, [0.32, 0.15, 0.1], [0, -0.08, 0.17]); box(h, WHITE, [0.2, 0.12, 0.08], [0, -0.2, 0.18]);
    box(h, WHITE, [0.28, 0.05, 0.06], [0, 0.065, 0.2]);
    box(h, DARK, [0.42, 0.06, 0.4], [0, 0.25, 0.01]); box(h, NAVY, [0.38, 0.13, 0.34], [0, 0.33, -0.01]); box(h, DARK, [0.36, 0.04, 0.12], [0, 0.24, 0.24]);
    box(h, GOLD, [0.15, 0.15, 0.05], [0, 0.34, 0.17]); box(h, '#fff3c4', [0.1, 0.1, 0.04], [0, 0.34, 0.2], 1);
    box(b, STEEL, [0.36, 0.36, 0.17], [0, 0.36, -0.25]); box(b, CYAN, [0.12, 0.12, 0.03], [0, 0.4, -0.345], 0.8);
    this.jets = [-1, 1].map((s) => { box(b, '#39435a', [0.12, 0.2, 0.13], [s * 0.13, 0.15, -0.26]); return box(b, '#ffb03d', [0.09, 0.2, 0.09], [s * 0.13, -0.04, -0.26], 1); });
    this.legs = [-1, 1].map((s) => { const l = joint(b, s * 0.12, 0.16, 0); box(l, DARK, [0.17, 0.1, 0.2], [0, -0.04, 0]); box(l, '#1a2233', [0.18, 0.08, 0.27], [0, -0.12, 0.03]); return l; });
    this.arms = [-1, 1].map((s) => { const a = joint(b, s * 0.28, 0.45, 0.02); box(a, NAVY, [0.14, 0.24, 0.16], [0, -0.09, 0]); box(a, GOLD, [0.15, 0.04, 0.17], [0, -0.16, 0]); box(a, GLOVE, [0.13, 0.11, 0.15], [0, -0.24, 0.02]); return a; });
    const p = this.pick = joint(this.arms[1], 0, -0.25, 0.05);
    box(p, '#6a4426', [0.05, 0.05, 0.62], [0, 0, 0.2]); box(p, STEEL, [0.1, 0.16, 0.12], [0, 0, 0.5]); box(p, GOLD, [0.11, 0.05, 0.13], [0, 0, 0.5]);
    box(p, CYAN, [0.06, 0.2, 0.08], [0, 0.17, 0.48], 0.35); box(p, CYAN, [0.05, 0.12, 0.06], [0, 0.3, 0.42], 0.35); box(p, CYAN, [0.06, 0.18, 0.08], [0, -0.16, 0.48], 0.35); box(p, CYAN, [0.05, 0.1, 0.06], [0, -0.27, 0.42], 0.35);
    this.t = 0; this.swing = 0; this.fly = 0; this.cheer = 0;
  }
  hit() { this.swing = 1; }
  update(dt) {
    this.t += dt; this.swing = Math.max(0, this.swing - dt * 4.2);
    const t = this.t, s = this.swing, up = Math.min(1, this.fly);
    const blow = s > 0 ? (s > 0.6 ? -2.4 + (1 - s) * 2 : -1.6 + (0.6 - s) * 3.6) : -0.5 + Math.sin(t * 2) * 0.05;
    const joy = this.cheer ? Math.abs(Math.sin(t * 7)) : 0;
    this.arms[1].rotation.x = joy ? -2.6 : Math.min(-0.3, blow); this.arms[0].rotation.x = joy ? -2.6 : -0.35 - up * 0.3 + Math.sin(t * 2 + 1) * 0.05;
    this.arms[0].rotation.z = joy ? -0.3 : -0.12; this.arms[1].rotation.z = 0.12;
    this.legs.forEach((l, k) => { l.rotation.x = up * (0.5 + Math.sin(t * 6 + k * 2) * 0.15); });
    this.head.rotation.y = up ? 0 : Math.sin(t * 0.7) * 0.25; this.head.rotation.x = s > 0 ? 0.2 : Math.sin(t * 2) * 0.03;
    this.body.position.y = joy * 0.16 + Math.sin(t * 2) * 0.008; this.body.rotation.x = up * 0.18;
    this.jets.forEach((j) => { j.visible = up > 0.05; j.scale.y = 0.2 * up * (0.7 + Math.random() * 0.6); });
  }
}
