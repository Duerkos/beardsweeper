// The dwarves, out of boxes: the three of Astro Beards, each with his beard, his
// headgear and his armour, and all with a lamp, a jetpack and a pick.
import * as THREE from 'three';

const mats = new Map();
const mat = (c, glow) => { const k = c + glow; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, emissive: glow ? c : 0, emissiveIntensity: glow || 0 })); return mats.get(k); };
const cube = new THREE.BoxGeometry(1, 1, 1);
function box(parent, color, [w, h, d], [x, y, z], glow = 0) {
  const m = new THREE.Mesh(cube, mat(color, glow)); m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m;
}
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const SKIN = '#d98e5f', STEEL = '#5b667c', INK = '#1a2233', CYAN = '#5fe3ff', GLOVE = '#7a4c2c', LAMP = '#fff3c4', GOLD = '#f0b52c';
// The three of Astro Beards. The red of the blaster is a brick one: ruby red is for marks.
const CREW = {
  leader: { suit: '#35507d', trim: GOLD, belt: GOLD, legs: '#22334f', boots: INK, beard: '#f3f1ea', brows: '#f3f1ea', arm: GOLD },
  blaster: { suit: '#8e3b2a', trim: '#5c241c', belt: '#c3cad6', legs: '#374b6e', boots: '#6a4426', beard: '#e8762a', brows: '#c85c18', arm: '#5c241c' },
  grumpy: { suit: '#dcdcd4', trim: '#4a525e', belt: GOLD, legs: '#48453a', boots: '#2c3036', beard: '#6f4527', brows: '#553319', arm: '#4a525e' },
};
export const DWARVES = Object.keys(CREW);
/** Dark stripes over something gold: the hazard paint. */
const stripes = (p, [w, h], [x, y, z], n = 3) => { for (let k = 0; k < n; k++) box(p, '#23262e', [w / n * 0.42, h, 0.012], [x + ((k + 0.5) / n - 0.5) * w, y, z]).rotation.z = -0.35; };

const BEARDS = {
  leader(h, c) { // Bushy, down to the belt.
    box(h, c, [0.4, 0.13, 0.12], [0, 0.03, 0.14]); box(h, c, [0.32, 0.15, 0.1], [0, -0.08, 0.17]); box(h, c, [0.2, 0.12, 0.08], [0, -0.2, 0.18]);
  },
  blaster(h, c) { // Two braids, each with a steel ring.
    box(h, c, [0.4, 0.13, 0.12], [0, 0.03, 0.14]); box(h, c, [0.34, 0.07, 0.1], [0, -0.05, 0.16]);
    for (const s of [-1, 1]) { box(h, c, [0.12, 0.1, 0.1], [s * 0.1, -0.12, 0.18]); box(h, '#dfe4ec', [0.11, 0.035, 0.1], [s * 0.1, -0.185, 0.18]); box(h, c, [0.09, 0.08, 0.08], [s * 0.1, -0.24, 0.18]); }
  },
  grumpy(h, c) { // Wide and square.
    box(h, c, [0.42, 0.15, 0.13], [0, 0.02, 0.14]); box(h, c, [0.38, 0.14, 0.11], [0, -0.1, 0.16]); box(h, c, [0.3, 0.05, 0.1], [0, -0.19, 0.16]);
  },
};
const HATS = {
  leader(h) { // The miner's helmet with its peak.
    box(h, '#22334f', [0.42, 0.06, 0.4], [0, 0.25, 0.01]); box(h, '#35507d', [0.38, 0.13, 0.34], [0, 0.33, -0.01]); box(h, '#22334f', [0.36, 0.04, 0.12], [0, 0.24, 0.24]);
    box(h, GOLD, [0.15, 0.15, 0.05], [0, 0.34, 0.17]); box(h, LAMP, [0.1, 0.1, 0.04], [0, 0.34, 0.2], 1);
  },
  blaster(h) { // A beret that hangs to one side, with a badge and a lamp.
    box(h, '#4a2e1c', [0.4, 0.05, 0.36], [0, 0.25, 0]);
    const t = joint(h, 0.03, 0.32, -0.01); t.rotation.z = -0.14;
    box(t, '#2e3b54', [0.52, 0.1, 0.44], [0.02, 0, 0]); box(t, '#3a4a68', [0.38, 0.05, 0.32], [0, 0.07, 0]); box(t, '#2e3b54', [0.05, 0.04, 0.05], [0, 0.11, 0]);
    box(t, GOLD, [0.09, 0.09, 0.03], [-0.13, 0, 0.225]);
    box(h, STEEL, [0.12, 0.12, 0.05], [0.12, 0.3, 0.22]); box(h, LAMP, [0.08, 0.08, 0.04], [0.12, 0.3, 0.25], 1);
  },
  grumpy(h) { // The horned helmet, with green goggles under it.
    const plate = '#747e8c', dark = '#4b5563', horn = '#d9cba6';
    box(h, dark, [0.42, 0.07, 0.38], [0, 0.26, 0]); box(h, plate, [0.38, 0.13, 0.34], [0, 0.34, -0.01]); box(h, dark, [0.08, 0.15, 0.36], [0, 0.35, 0]);
    for (const s of [-1, 1]) {
      box(h, dark, [0.06, 0.13, 0.13], [s * 0.21, 0.34, 0]); box(h, horn, [0.13, 0.1, 0.1], [s * 0.29, 0.35, 0]); box(h, horn, [0.08, 0.12, 0.08], [s * 0.36, 0.43, 0]); box(h, '#efe6cc', [0.05, 0.09, 0.05], [s * 0.37, 0.52, 0]);
      box(h, plate, [0.05, 0.14, 0.2], [s * 0.205, 0.17, 0.04]);
      box(h, '#2b3038', [0.15, 0.12, 0.05], [s * 0.09, 0.165, 0.175]); box(h, '#8dff3f', [0.1, 0.075, 0.03], [s * 0.09, 0.165, 0.2], 0.6);
    }
    box(h, STEEL, [0.11, 0.11, 0.05], [0, 0.31, 0.19]); box(h, LAMP, [0.075, 0.075, 0.04], [0, 0.31, 0.215], 1);
  },
};

export class Dwarf extends THREE.Group {
  constructor(who = 'leader') { // He looks to +z and is about 1 high.
    super();
    this.who = who;
    const c = CREW[who], b = this.body = joint(this, 0, 0, 0);
    box(b, c.suit, [0.46, 0.34, 0.34], [0, 0.32, 0]); box(b, c.trim, [0.48, 0.07, 0.36], [0, 0.19, 0]); box(b, c.belt, [0.15, 0.11, 0.05], [0, 0.19, 0.18]);
    if (who === 'grumpy') stripes(b, [0.14, 0.1], [0, 0.19, 0.208], 2);
    this.head = joint(b, 0, 0.5, 0.02);
    const h = this.head;
    box(h, SKIN, [0.36, 0.24, 0.32], [0, 0.12, 0]);
    box(h, SKIN, [0.09, 0.09, 0.08], [0, 0.11, who === 'grumpy' ? 0.21 : 0.19]);
    for (const s of [-1, 1]) {
      if (who !== 'grumpy') box(h, '#161821', [0.05, 0.06, 0.02], [s * 0.09, 0.16, 0.165]);
      box(h, c.brows, [0.11, 0.035, 0.04], [s * 0.09, who === 'grumpy' ? 0.235 : 0.205, who === 'grumpy' ? 0.2 : 0.17]).rotation.z = who === 'leader' ? 0 : s * 0.3; // The young ones frown.
      box(h, SKIN, [0.07, 0.11, 0.07], [s * 0.21, 0.13, -0.02]);
    }
    BEARDS[who](h, c.beard); box(h, c.beard, [0.28, 0.05, 0.06], [0, 0.065, 0.2]);
    HATS[who](h);
    box(b, STEEL, [0.36, 0.36, 0.17], [0, 0.36, -0.25]); box(b, CYAN, [0.12, 0.12, 0.03], [0, 0.4, -0.345], 0.8);
    this.jets = [-1, 1].map((s) => { box(b, '#39435a', [0.12, 0.2, 0.13], [s * 0.13, 0.15, -0.26]); return box(b, '#ffb03d', [0.09, 0.2, 0.09], [s * 0.13, -0.04, -0.26], 1); });
    this.legs = [-1, 1].map((s) => { const l = joint(b, s * 0.12, 0.16, 0); box(l, c.legs, [0.17, 0.1, 0.2], [0, -0.04, 0]); box(l, c.boots, [0.18, 0.08, 0.27], [0, -0.12, 0.03]); return l; });
    this.arms = [-1, 1].map((s) => { const a = joint(b, s * 0.28, 0.45, 0.02); box(a, c.suit, [0.14, 0.24, 0.16], [0, -0.09, 0]); box(a, c.arm, [0.15, 0.04, 0.17], [0, -0.16, 0]); if (who === 'grumpy') { box(a, GOLD, [0.15, 0.09, 0.17], [0, 0, 0]); stripes(a, [0.15, 0.09], [0, 0, 0.09]); } else if (who === 'blaster') box(a, LAMP, [0.07, 0.07, 0.02], [0, -0.03, 0.085], 0.7); box(a, GLOVE, [0.13, 0.11, 0.15], [0, -0.24, 0.02]); return a; });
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
