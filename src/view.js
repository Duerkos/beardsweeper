// The 3D stage: the rock of blocks that turns under the finger, its numbers, the
// dwarf, the gems and the chips. It holds no rules.
import * as THREE from 'three';
import { LOOKS, RUBY } from './look.js';
import { TILE, tileUV, digitUV, digitTexture, blockTexture, FRAME, RING, BOX, ASK } from './tiles.js';
import { PAINT } from './pictures.js';
import { Dwarf } from './dwarf.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t);
const FOV = 26, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
// Each face: where it looks, and its two edges, with u x v = n.
const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const back = (d) => d ^ 1; // The face on the other side.
const REST = { yaw: -0.62, pitch: 0.5 };

export class View {
  constructor(canvas, images) {
    this.images = images;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200);
    this.scene.add(new THREE.HemisphereLight('#dfe9ff', '#5a5470', 2.1));
    const sun = new THREE.DirectionalLight('#fff3dc', 2.2); sun.position.set(-3, 6, 7); this.scene.add(sun);
    this.turn = new THREE.Group(); this.scene.add(this.turn);
    this.yaw = REST.yaw; this.pitch = REST.pitch; this.spin = new THREE.Vector2(); this.idleSpin = 0;
    this.zoom = 1; this.pan = new THREE.Vector2(); this.time = 0; this.menu = false; this.free = { x: 0, y: 0, w: 100, h: 100 };
    this.cut = { axis: 0, side: 1, depth: 0 };
    this.glow = new Map(); this.framed = new Set(); this.pressed = -1; this.peek = null; this.focus = -1;
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, time: { value: 0 } },
      vertexShader: `attribute vec3 shade; attribute vec4 mark; varying vec2 vUv; varying vec3 vN; varying vec3 vS; varying vec4 vM;
        void main(){ vUv=uv; vS=shade; vM=mark; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform float time; varying vec2 vUv; varying vec3 vN; varying vec3 vS; varying vec4 vM;
        void main(){ vec3 c=texture2D(map,vUv).rgb;
          float l=.52+.5*max(0.,dot(normalize(vN),normalize(vec3(-.35,.75,.62))));
          c*=l*vS.x*vS.y; float p=.62+.38*sin(time*5.);
          if(vS.z>1.5) c=vM.rgb*l*vS.x*(.95+.5*dot(texture2D(map,vUv).rgb,vec3(.33))); else c=mix(c,vM.rgb*(.72+.6*dot(c,vec3(.33))),vM.a*mix(1.,p,vS.z)); gl_FragColor=vec4(c,1.); }`,
    }));
    this.digits = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: { map: { value: digitTexture() } }, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      // off: a number in a hole is drawn around the middle of it, facing the eye.
      vertexShader: 'attribute vec2 off; attribute float dim; varying vec2 vUv; varying float a; void main(){ vUv=uv; a=dim; vec4 m=modelViewMatrix*vec4(position,1.); m.xy+=off; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float a; void main(){ vec4 c=texture2D(map,vUv); if(c.a<.08) discard; gl_FragColor=vec4(c.rgb,c.a*a); }',
    }));
    this.digits.renderOrder = 1; this.mesh.frustumCulled = this.digits.frustumCulled = false;
    this.cage = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#8fb4ff', transparent: true, opacity: 0.35 }));
    this.ghost = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#a9c4ff', transparent: true, opacity: 0.13, depthWrite: false }));
    this.ghost.renderOrder = 3; this.ghost.frustumCulled = false;
    this.turn.add(this.mesh, this.digits, this.cage, this.ghost);
    this.dwarf = new Dwarf(); this.scene.add(this.dwarf); this.dwarf.visible = false; this.job = null; this.dwarfAt = V(0, 0, 0);
    this.perch = new THREE.Group(); this.scene.add(this.perch); this.perch.visible = false;
    this.gems = []; this.puffs = []; this.tasks = []; this.waits = [];
    this.flare = new THREE.Texture(images.flare); this.flare.colorSpace = THREE.SRGBColorSpace; this.flare.needsUpdate = true;
    this.shine = new THREE.Texture(images.glow); this.shine.colorSpace = THREE.SRGBColorSpace; this.shine.needsUpdate = true;
    this._chips(); this._stars(); this._gemShapes();
  }

  _stars() {
    const pos = [], size = [];
    for (let i = 0; i < 380; i++) { const v = V(0, 0, 0).randomDirection().multiplyScalar(90); pos.push(v.x, v.y, v.z); size.push(1.5 + Math.random() ** 4 * 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { dpr: { value: 1 } },
      vertexShader: 'attribute float size; uniform float dpr; varying float s; void main(){ s=size; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=size*dpr; }',
      fragmentShader: 'varying float s; void main(){ gl_FragColor=vec4(.85,.92,1.,min(1.,s*.28)); }',
    }));
    this.stars.renderOrder = -5; this.stars.frustumCulled = false; this.scene.add(this.stars);
  }

  // --- Chips of rock ---------------------------------------------------------------

  _chips() {
    const n = this.chipCount = 420;
    this.chipMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#fff' }), n);
    this.chipMesh.frustumCulled = false;
    this.chip = Array.from({ length: n }, () => ({ life: 0, p: V(0, 0, 0), v: V(0, 0, 0), r: new THREE.Euler(), w: 0, size: 0 }));
    const c = new THREE.Color(), m = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) { this.chipMesh.setColorAt(i, c); this.chipMesh.setMatrixAt(i, m); }
    this.scene.add(this.chipMesh); this.nextChip = 0;
  }
  /** Small cubes fly off a block. */
  burst(cell, colors, n = 8, force = 1) {
    const at = this.world(cell), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const k = this.nextChip++ % this.chipCount, s = this.chip[k], d = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      s.p.copy(at).addScaledVector(d, 0.8); s.v.copy(d).multiplyScalar(5 * force); s.v.y += 1.6 * force; s.v.z += 1.2;
      s.life = s.full = 0.5 + Math.random() * 0.45; s.size = 0.1 + Math.random() * 0.17; s.w = (Math.random() - 0.5) * 14; s.r.set(Math.random() * 6, Math.random() * 6, 0);
      this.chipMesh.setColorAt(k, c.set(colors[i % colors.length]));
    }
    this.chipMesh.instanceColor.needsUpdate = true;
  }
  _moveChips(dt) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = V(0, 0, 0);
    this.chip.forEach((s, k) => {
      if (s.life <= 0) return;
      s.life -= dt; s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w * dt; s.r.y += s.w * 0.7 * dt;
      m.compose(s.p, q.setFromEuler(s.r), z.setScalar(s.life > 0 ? s.size * Math.min(1, s.life / s.full * 2.5) : 0)); this.chipMesh.setMatrixAt(k, m);
    });
    this.chipMesh.instanceMatrix.needsUpdate = true;
  }

  // --- Gems ---------------------------------------------------------------------------

  _gemShapes() {
    // A cut stone: a flat top, a wide belt and a point below.
    const pts = [], idx = [], ring = (r, y, n, o = 0) => { const s = pts.length; for (let i = 0; i < n; i++) { const a = (i + o) / n * Math.PI * 2; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return s; };
    const N = 8, top = ring(0.3, 0.34, N, 0.5), belt = ring(0.5, 0.12, N), tip = pts.push([0, -0.5, 0]) - 1, cap = pts.push([0, 0.34, 0]) - 1;
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(cap, top + j, top + i, top + i, belt + j, belt + i, top + i, top + j, belt + j, belt + i, belt + j, tip); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => pts[i]), 3)); g.computeVertexNormals();
    this.gemShape = g;
  }
  _gemMaterial(color) {
    return new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace) } }, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform vec3 color; varying vec3 vN; varying vec3 vP;
        void main(){ vec3 n=normalize(vN), e=normalize(-vP); float d=abs(dot(n,normalize(vec3(-.4,.8,.5)))); float s=pow(max(0.,dot(reflect(-e,n),normalize(vec3(-.3,.7,.65)))),10.);
          float f=fract(sin(dot(floor(n*9.),vec3(12.9,78.2,37.7)))*43758.5); gl_FragColor=vec4(color*(.38+.62*d+.22*f)+s*.9+pow(1.-abs(dot(n,e)),3.)*.25,1.); }`,
    });
  }
  _gem([i]) {
    const m = new THREE.Mesh(this.gemShape, this.gemMat);
    m.userData.size = V(0.88, 0.88, 0.88); m.position.copy(this.local(i));
    return m;
  }
  /** A gem comes loose: it turns once in its hole and flies to the counter. */
  loose(cells, goal, done) {
    const m = this._gem(cells), at = m.position.clone();
    this.turn.add(m); m.scale.setScalar(0.001);
    const s = this._sprite(this.shine, RUBY, at, 2.6, 0.7, this.turn); s.keep = false;
    this._sprite(this.flare, '#ffffff', at, 2, 0.5, this.turn);
    this.gems.push({ m, t: 0, goal, done, from: null });
  }
  _moveGems(dt) {
    this.gems = this.gems.filter((g) => {
      g.t += dt;
      const { m } = g, size = m.userData.size;
      if (g.t < 0.55) {
        const k = Math.min(1, g.t / 0.2); m.scale.copy(size).multiplyScalar(k * (1 + 0.18 * Math.sin(k * Math.PI)));
        m.rotateY(dt * 5);
      } else {
        if (!g.from) { this.scene.attach(m); g.from = m.position.clone(); g.big = m.scale.clone(); g.to = this.unproject(g.goal.x, g.goal.y, 0.55); }
        const k = Math.min(1, (g.t - 0.55) / 0.55), e = k * k * (2.2 - 1.2 * k);
        m.position.lerpVectors(g.from, g.to, e); m.position.y += Math.sin(k * Math.PI) * 0.6; m.rotation.y += dt * 9; m.scale.copy(g.big).multiplyScalar(1 - 0.75 * e);
        if (k === 1) { this.scene.remove(m); g.done?.(); return false; }
      }
      return true;
    });
    if (this.haul) { this.haul.rotation.y += dt * 0.5; this.haul.children.forEach((m, i) => { m.rotation.y += dt * 1.6; m.position.y = m.userData.y + Math.sin(this.time * 1.4 + i) * 0.12; const k = Math.max(0.001, Math.min(1, (this.time - this.haul.userData.t) * 3 - i * 0.12)); m.scale.copy(m.userData.size).multiplyScalar(k); }); }
  }
  /** All the gems of a dig, turning where the rock was. */
  showHaul(pieces) {
    this.haul = new THREE.Group(); this.haul.userData.t = this.time; this.scene.add(this.haul);
    pieces.forEach((p, i) => {
      const m = this._gem(p.cells), n = pieces.length, y = n < 2 ? 0 : 1 - (i + 0.5) / n * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y), R = this.radius * (n < 4 ? 0.35 : 0.72);
      m.position.set(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R); m.userData.y = m.position.y; m.scale.setScalar(0.001); m.rotation.set(0.25, i, 0); this.haul.add(m);
    });
  }

  _sprite(map, color, at, size, life, parent = this.turn) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, rotation: Math.random() }));
    s.position.copy(at); s.renderOrder = 7; parent.add(s);
    const p = { s, size, life, full: life, parent }; this.puffs.push(p); return p;
  }
  puff(cell, color, size, life) { this._sprite(this.shine, color, this.local(cell), size, life); }

  // --- The rock --------------------------------------------------------------------------

  show(rock) {
    this.rock = rock; this.look = LOOKS[rock.site.id];
    const { geo } = rock;
    this.solid = new Uint8Array(geo.n); for (let i = 0; i < geo.n; i++) this.solid[i] = (rock.site.flat ? rock.depth[i] < rock.now : rock.open[i]) ? 0 : 1;
    this.bare = rock.site.flat ? rock.open.slice() : null; // Opened blocks that stay, with a number.
    this.mesh.material.uniforms.map.value?.dispose();
    this.mesh.material.uniforms.map.value = blockTexture(this.look, this.images, !!rock.color);
    this.gemMat = this._gemMaterial(RUBY);
    this.cut.depth = 0; this.only = null; this.glow.clear(); this.framed.clear(); this.pressed = this.focus = -1; this.peek = null; this.waits = []; this.tasks = [];
    for (const g of this.gems) g.m.removeFromParent();
    this.gems = []; if (this.haul) { this.scene.remove(this.haul); this.haul = null; }
    this.half = V(...geo.size).multiplyScalar(0.5); this.radius = this.half.length();
    const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(...geo.size)); this.cage.geometry.dispose(); this.cage.geometry = e;
    const tex = this.mesh.material.uniforms.map.value;
    this.perch.clear();
    const m = new THREE.MeshLambertMaterial({ map: tex.clone() }); m.map.repeat.set(1 / 8, 0.5); m.map.offset.set(0, 0.5); m.map.colorSpace = THREE.SRGBColorSpace; m.map.needsUpdate = true;
    for (const [x, y, z, s] of [[0, -0.22, 0, 0.44], [0.4, -0.2, 0.05, 0.4], [-0.38, -0.2, -0.02, 0.4], [0.1, -0.52, 0, 0.3], [-0.2, -0.46, 0.05, 0.22]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s + 0.2), m); b.position.set(x, y, z); this.perch.add(b); }
    this.dice = new Uint8Array(geo.n); this.dirty = true; this.zoom = 1; this.pan.set(0, 0);
  }

  local(i) { const p = this.rock.geo.pos[i], h = this.half; return V(p[0] + 0.5 - h.x, p[1] + 0.5 - h.y, p[2] + 0.5 - h.z); }
  world(i) { this.turn.updateMatrixWorld(); return this.local(i).applyMatrix4(this.turn.matrixWorld); }
  /** Is this block in a layer that the slider took away? */
  isCut(i, cut = this.cut) {
    if (!cut.depth) return false;
    const p = this.rock.geo.pos[i][cut.axis], n = this.rock.geo.size[cut.axis];
    return cut.side > 0 ? p >= n - cut.depth : p < cut.depth;
  }
  drawn(i, cut) { return i >= 0 && this.solid[i] && !this.isCut(i, cut) && (!this.only || this.only.has(i)); }
  /** Shows one number with nothing but the blocks it counts; -1 shows all again, and
   *  -2 - k the blocks of colour k alone. axis: for a line of blocks. */
  setFocus(i, axis) {
    if (i === this.focus && axis === undefined) return;
    this.focus = i; this.only = i === -1 ? null : new Set(i < 0 ? this.rock.ofColor(-2 - i) : this.rock.around(i, axis)); this.dirty = true;
  }
  /** Is there something left to do among the blocks that are shown alone? */
  axisLeft() { return !!this.only && [...this.only].some((i) => !this.rock.open[i] && !this.rock.mark[i]); }
  /** Does this hole show a numbered block? */
  numbered(i) { return !this.rock.site.flat && !this.rock.site.rows && !this.solid[i] && this.rock.open[i] && !this.isCut(i) && (this.focus === -1 || i === this.focus) && this.rock.number(i) > 0; }

  /** Takes a block away after a while, or only its crust. */
  remove(i, delay = 0, then, crust = false) { this.waits.push({ i, t: this.time + delay, then, crust }); }

  _build() {
    const { geo } = this.rock, r = this.rock, pos = [], nor = [], uv = [], shade = [], mark = [], idx = [], AO = [0.5, 0.7, 0.86, 1];
    const WHITE = [1, 1, 1, 0.45], SOFT = [0.6, 0.92, 1, 0.3], near = new Set(this.peek ? r.zone(this.peek.at, this.peek.axis) : []), ghost = [];
    for (let i = 0; i < geo.n; i++) {
      if (!this.drawn(i)) {
        if (this.only && this.solid[i] && !this.isCut(i)) FACES.forEach(({ n, u, v }, d) => {
          const s = geo.side[i][d]; if (s >= 0 && this.solid[s] && !this.isCut(s)) return;
          const c = this.local(i), q = CORNERS.map(([a, b]) => ['x', 'y', 'z'].map((k, j) => c[k] + (n[j] + u[j] * a + v[j] * b) / 2));
          for (const k of [0, 1, 2, 0, 2, 3]) ghost.push(...q[k]);
        });
        continue;
      }
      const [x, y, z] = geo.pos[i], c = this.local(i), g = this.glow.get(i), flip = (x * 7 + y * 13 + z * 5) % 3 === 0 ? 1 : 0;
      let h = i === this.pressed ? WHITE : g || (near.has(i) ? SOFT : [0, 0, 0, 0]);
      const ruby = r.mark[i], paint = r.site.rows && r.done; // A finished picture shows its colours.
      if (paint) { const q = new THREE.Color().setStyle(PAINT[r.paint[i]] || '#fff', THREE.LinearSRGBColorSpace); h = [q.r, q.g, q.b, 1]; }
      const there = (dx, dy, dz) => (this.drawn(geo.at(x + dx, y + dy, z + dz)) ? 1 : 0);
      FACES.forEach(({ n, u, v }, d) => {
        if (there(...n)) return;
        const out = this.bare ? !this.bare[i] : geo.side[i][d] < 0;
        const t = ruby ? TILE.mark : r.color ? TILE.hue + r.color[i] : (out ? TILE.crust : TILE.inner) + flip;
        const [tx, ty, tw, th] = tileUV(t), s = pos.length / 3, ao = [], e = 0.002;
        for (const [a, b] of CORNERS) {
          pos.push(c.x + (n[0] + u[0] * a + v[0] * b) / 2, c.y + (n[1] + u[1] * a + v[1] * b) / 2, c.z + (n[2] + u[2] * a + v[2] * b) / 2);
          nor.push(...n); uv.push(tx + tw * (a > 0 ? 1 - e : e), ty + th * (b > 0 ? 1 - e : e));
          const s1 = there(n[0] + u[0] * a, n[1] + u[1] * a, n[2] + u[2] * a), s2 = there(n[0] + v[0] * b, n[1] + v[1] * b, n[2] + v[2] * b);
          const k = s1 && s2 ? 0 : 3 - s1 - s2 - there(n[0] + u[0] * a + v[0] * b, n[1] + u[1] * a + v[1] * b, n[2] + u[2] * a + v[2] * b);
          ao.push(k); shade.push(ruby ? 0.6 + AO[k] * 0.55 : AO[k], this.bare?.[i] ? 0.5 : r.color && !out && !ruby ? 0.85 : 1, paint ? 2 : g && i !== this.pressed ? 1 : 0); mark.push(...h);
        }
        if (ao[0] + ao[2] >= ao[1] + ao[3]) idx.push(s, s + 1, s + 2, s, s + 2, s + 3); else idx.push(s + 1, s + 2, s + 3, s + 1, s + 3, s);
      });
    }
    const g = this.mesh.geometry; g.dispose();
    const n = this.mesh.geometry = new THREE.BufferGeometry();
    for (const [k, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['shade', shade, 3], ['mark', mark, 4]]) n.setAttribute(k, new THREE.Float32BufferAttribute(a, w));
    n.setIndex(idx);
    this.ghost.geometry.dispose(); this.ghost.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ghost, 3)); this.ghost.visible = ghost.length > 0;
    this.cage.visible = this.cut.depth > 0;
    this.dice = Uint8Array.from({ length: geo.n }, (_, i) => (this.numbered(i) ? 1 : 0));
    this.dirty = false; this.look2 = 0;
  }

  /** Nothing between a point of the rock and the eye? eye: a place in the rock's own space. */
  _clear(p, eye, cut, from = -1) {
    const { geo } = this.rock, d = eye.clone().sub(p).normalize(), q = p.clone().addScaledVector(d, 0.06), h = this.half;
    for (let s = 0; s < 60; s++) {
      const x = q.x + h.x, y = q.y + h.y, z = q.z + h.z;
      if (x < 0 || y < 0 || z < 0 || x >= geo.size[0] || y >= geo.size[1] || z >= geo.size[2]) return true;
      const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), i = geo.at(a, b, c);
      if (this.drawn(i, cut)) return false;
      if (i >= 0 && i !== from && this.dice[i] && !this.isCut(i, cut) && Math.max(Math.abs(x - a - 0.5), Math.abs(y - b - 0.5), Math.abs(z - c - 0.5)) < 0.28) return false;
      q.addScaledVector(d, 0.2);
    }
    return true;
  }
  /** The share of a face that shows, from its middle and near its corners. */
  _share(p, d, eye, cut) {
    const { u, v } = FACES[d]; let k = this._clear(p, eye, cut) ? 2 : 0;
    for (const [a, b] of CORNERS) { const q = p.clone(); q.x += (u[0] * a + v[0] * b) * 0.3; q.y += (u[1] * a + v[1] * b) * 0.3; q.z += (u[2] * a + v[2] * b) * 0.3; if (this._clear(q, eye, cut)) k++; }
    return (k / 6) ** 2;
  }
  /** How well the face of a block on side d can be seen: 0 is not at all. */
  _seenFace(i, d, eye, cut) {
    const s = this.rock.geo.side[i][d];
    if (!this.drawn(i, cut) || (s >= 0 && this.drawn(s, cut))) return 0;
    const n = FACES[d].n, p = this.local(i); p.x += n[0] / 2; p.y += n[1] / 2; p.z += n[2] / 2;
    const e = eye.clone().sub(p).normalize(), k = e.x * n[0] + e.y * n[1] + e.z * n[2];
    return k > 0.12 ? k * this._share(p, d, eye, cut) : 0;
  }
  eye() { this.turn.updateMatrixWorld(); return this.camera.position.clone().applyMatrix4(this.turn.matrixWorld.clone().invert()); }

  /** Can the number at this place be seen? */
  _seenNumber({ at, axis }, eye, cut) {
    if (axis < 0) return this.isCut(at, cut) ? 0 : this._clear(this.local(at), eye, cut, at) ? 1 : 0;
    const { rock } = this, ends = rock.site.rows ? rock.zone(at, axis) : [at];
    return Math.max(...ends.flatMap((i) => [axis * 2, axis * 2 + 1].filter((d) => rock.outer(i, d)).map((d) => this._seenFace(i, d, eye, cut))));
  }

  /** Draws the numbers: one where each block was dug, facing the eye, or on the rock with
   *  surface numbers one on each outer face of an opened block, the right way up. */
  _digits() {
    const { geo } = this.rock, r = this.rock, up = V(0, 1, 0).applyQuaternion(this.turn.quaternion.clone().invert()), pos = [], uv = [], off = [], dim = [], idx = [];
    const quad = (points, offs, k, a) => {
      const s = pos.length / 3, [tx, ty, tw, th] = digitUV(k);
      CORNERS.forEach(([x, y], j) => { pos.push(...points[j]); off.push(...offs[j]); uv.push(tx + tw * (x + 1) / 2, ty + th * (y + 1) / 2); dim.push(a); });
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    };
    const onFace = (c, d, k, size, lift, a) => {
      const { n } = FACES[d];
      let best = null, top = -2;
      for (const t of [FACES[d].u, FACES[d].v]) for (const s of [1, -1]) { const w = t.map((x) => x * s), k2 = w[0] * up.x + w[1] * up.y + w[2] * up.z; if (k2 > top + 0.02) { top = k2; best = w; } }
      const v = V(...best), u = v.clone().cross(V(...n)), o = 0.5 + lift;
      quad(CORNERS.map(([x, y]) => [c.x + n[0] * o + (u.x * x + v.x * y) * size, c.y + n[1] * o + (u.y * x + v.y * y) * size, c.z + n[2] * o + (u.z * x + v.z * y) * size]), [[0, 0], [0, 0], [0, 0], [0, 0]], k, a);
    };
    const marked = (i, axis) => r.zone(i, axis).reduce((s, j) => s + r.mark[j], 0);
    const pointed = (i, axis) => this.framed.has(i + ':' + axis) || i === this.focus || (this.peek && this.peek.at === i && this.peek.axis === axis);
    if (r.site.rows && !r.done) for (const l of r.lines) { // A number at both ends of a line, or a ? if it has none, until it is settled.
      const here = l.cells.filter((i) => !r.open[i]);
      if (!here.length || here.every((i) => r.mark[i])) continue;
      const a = !l.shown ? 0.6 : here.reduce((k, i) => k + r.mark[i], 0) === l.n && l.n ? 0.45 : 1;
      for (const [i, d] of [[here[0], l.axis * 2 + 1], [here.at(-1), l.axis * 2]]) {
        if (!this.drawn(i)) continue;
        const c = this.local(i); if (!l.shown) { onFace(c, d, ASK, 0.36, 0.01, a); continue; }
        onFace(c, d, l.n, l.kind > 1 ? 0.32 : 0.42, 0.01, a);
        if (l.kind > 1) onFace(c, d, l.kind === 2 ? RING : BOX, 0.48, 0.012, a);
      }
    }
    for (let i = 0; i < (r.site.rows ? 0 : geo.n); i++) {
      const c = this.local(i);
      if (this.bare) {
        if (!this.bare[i] || !this.drawn(i)) continue;
        for (const axis of r.planes(i)) for (const d of [axis * 2, axis * 2 + 1]) {
          const n = r.number(i, axis);
          if (!n || !r.outer(i, d)) continue;
          const on = pointed(i, axis);
          onFace(c, d, n, 0.4, 0.01, marked(i, axis) === n && !on ? 0.4 : 1); if (on) onFace(c, d, FRAME, 0.46, 0.015, 1);
        }
        continue;
      }
      if (!this.numbered(i)) continue;
      const n = r.number(i), on = pointed(i, -1), full = marked(i, -1) === n && !on, size = on ? 0.33 : full ? 0.19 : 0.29;
      quad([[c.x, c.y, c.z], [c.x, c.y, c.z], [c.x, c.y, c.z], [c.x, c.y, c.z]], CORNERS.map(([x, y]) => [x * size, y * size]), n, on ? 1 : full ? 0.35 : 0.7);
    }
    const fill = (mesh, list) => { mesh.geometry.dispose(); mesh.geometry = new THREE.BufferGeometry(); for (const [k, a, w] of list) mesh.geometry.setAttribute(k, new THREE.Float32BufferAttribute(a, w)); };
    fill(this.digits, [['position', pos, 3], ['uv', uv, 2], ['off', off, 2], ['dim', dim, 1]]); this.digits.geometry.setIndex(idx);
  }

  /** Turns the front to the eye, a little from the side. */
  face() { const t = Math.PI * 2; this.spin.set(0, 0); this.target = { yaw0: this.yaw, pitch0: this.pitch, yaw: Math.round((this.yaw + 0.4) / t) * t - 0.4, pitch: 0.25, t: 0 }; }

  // --- Turning -------------------------------------------------------------------------------

  drag(dx, dy) { const k = 0.0095; this.target = null; this._turn(dx * k, dy * k); this.spin.set(dx * k, dy * k).multiplyScalar(60); }
  _turn(a, b) { this.yaw += a; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + b)); }
  _pose(yaw = this.yaw, pitch = this.pitch) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'XYZ')); }

  /** Turns until these blocks and these numbers can be seen; takes
   *  layers off if there is no other way. */
  reveal(cells, clues) {
    if (this.dirty) this._build();
    const dist = this.camera.position.length();
    const rate = (yaw, pitch, cut) => {
      const eye = V(0, 0, dist).applyQuaternion(this._pose(yaw, pitch).invert());
      const cell = cells.map((i) => Math.max(...FACES.map((_, d) => this._seenFace(i, d, eye, cut))));
      const hole = clues.map((f) => this._seenNumber(f, eye, cut));
      let turn = Math.abs(yaw - this.yaw) + Math.abs(pitch - this.pitch);
      return { ok: cell[0] > 0.2 && hole.every((h) => h > 0.2), score: cell.reduce((s, k) => s + Math.min(k, 0.5) * 2, 0) * (cells.length > 1 ? 0.6 : 1) + hole.reduce((s, k) => s + Math.min(k, 0.6) * 2, 0) + (cell[0] ? 1 : 0) - turn * 0.16 };
    };
    if (rate(this.yaw, this.pitch, this.cut).ok) return;
    let best = null;
    const look = (cut, cost) => {
      for (let a = 0; a < 16; a++) for (const p of [0.45, -0.45, 0.95, -0.95, 0.05]) {
        const yaw = this.yaw + (a - 8) * Math.PI / 8, s = rate(yaw, p, cut); s.score -= cost;
        if (!best || (s.ok && !best.ok) || (s.ok === best.ok && s.score > best.score)) best = { ...s, yaw, pitch: p, cut };
      }
    };
    look({ ...this.cut, depth: 0 }, 0);
    for (let k = 1; k < Math.max(...this.rock.geo.size) && !best.ok; k++) for (let axis = 0; axis < 3; axis++) for (const side of [1, -1]) if (k < this.rock.geo.size[axis] && !best.ok) look({ axis, side, depth: k }, k * 0.3);
    this.setCut(best.cut.depth, best.cut);
    this.spin.set(0, 0); this.target = { yaw0: this.yaw, pitch0: this.pitch, yaw: best.yaw, pitch: best.pitch, t: 0 };
  }

  /** Takes layers off the side that looks at the screen. */
  setCut(depth, as) {
    if (this.bare) depth = 0;
    if (as) Object.assign(this.cut, as);
    else if (!this.cut.depth) {
      const e = this.eye(), a = [e.x, e.y, e.z], axis = [0, 1, 2].reduce((b, k) => (Math.abs(a[k]) > Math.abs(a[b]) ? k : b), 0);
      this.cut.axis = axis; this.cut.side = Math.sign(a[axis]) || 1;
    }
    this.cut.depth = Math.max(0, Math.min(this.rock.geo.size[this.cut.axis] - 1, depth)); this.dirty = true;
    this.oncut?.(this.cut.depth);
  }

  // --- Where things are on the screen -----------------------------------------------------------

  /** What is under a point of the screen: num, the hole of a numbered block, or cell,
   *  a block; then hole and axis are the surface number that it shows there, if any. */
  pick(x, y) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.camera);
    this.turn.updateMatrixWorld(); const r = ray.ray.applyMatrix4(this.turn.matrixWorld.clone().invert());
    let near = Infinity; const at = { cell: -1, num: -1, hole: -1, axis: -1, face: 0 }, box = new THREE.Box3(), hit = V(0, 0, 0), one = V(1, 1, 1), small = V(0.6, 0.6, 0.6);
    for (let i = 0; i < this.rock.n; i++) {
      const solid = this.drawn(i);
      if (!solid && !this.numbered(i)) continue;
      const c = this.local(i);
      if (!r.intersectBox(box.setFromCenterAndSize(c, solid ? one : small), hit)) continue;
      const d = hit.distanceTo(r.origin);
      if (d >= near) continue;
      near = d; at.cell = solid ? i : -1; at.num = solid ? -1 : i;
      const o = hit.clone().sub(c), a = [o.x, o.y, o.z], k = [0, 1, 2].reduce((b, j) => (Math.abs(a[j]) > Math.abs(a[b]) ? j : b), 0);
      at.face = k * 2 + (a[k] < 0 ? 1 : 0);
    }
    if (at.cell >= 0 && (this.bare?.[at.cell] || this.rock.site.rows) && this.rock.outer(at.cell, at.face)) { at.hole = at.cell; at.axis = at.face >> 1; }
    return at;
  }
  project(v) { const p = v.clone().project(this.camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }
  /** How wide a block in the middle of the rock is on the screen, in pixels. */
  blockSize() { const a = this.project(V(0, 0, 0).applyMatrix4(this.turn.matrixWorld)), b = this.project(V(0, 0, 0).applyMatrix4(this.turn.matrixWorld).add(V(1, 0, 0).applyQuaternion(this.camera.quaternion))); return Math.hypot(a.x - b.x, a.y - b.y); }
  /** Where a block shows on the screen, on a face that can be tapped, or null. */
  spot(i) {
    const eye = this.eye();
    for (const [d, k] of FACES.map((_, d) => [d, this._seenFace(i, d, eye)]).sort((a, b) => b[1] - a[1])) {
      if (!k) return null;
      const { n, u, v } = FACES[d];
      for (const [a, b] of [[0, 0], ...CORNERS]) {
        const p = this.local(i); ['x', 'y', 'z'].forEach((c, j) => { p[c] += n[j] / 2 + (u[j] * a + v[j] * b) * 0.3; });
        const s = this.project(p.applyMatrix4(this.turn.matrixWorld));
        if (this.pick(s.x, s.y).cell === i) return s;
      }
    }
    return null;
  }
  /** Where a numbered block shows on the screen, or null. */
  numberSpot(i) {
    const c = this.local(i);
    for (const [a, b, e] of [[0, 0, 0], ...[1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => [x, y, z])))]) {
      const s = this.project(c.clone().add(V(a, b, e).multiplyScalar(0.2)).applyMatrix4(this.turn.matrixWorld));
      if (this.pick(s.x, s.y).num === i) return s;
    }
    return null;
  }
  /** near: 1 is the depth of the rock, less is closer to the eye. */
  unproject(x, y, near = 1) {
    const v = V(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    return v.multiplyScalar(this.camera.position.z * near / -v.z).add(this.camera.position);
  }

  /** Which of the three digs. The new one stands where the other did. */
  crew(who) {
    const old = this.dwarf;
    if (old.who === who) return;
    const d = this.dwarf = new Dwarf(who); d.visible = old.visible; d.position.copy(old.position); d.scale.copy(old.scale); d.rotation.copy(old.rotation);
    old.removeFromParent(); this.scene.add(d);
  }

  // --- The dwarf ------------------------------------------------------------------------------------

  /** He flies to the block, hits it, and goes back to his ledge. */
  send(cell, face) { this.job = { at: this.world(cell), n: V(...FACES[face].n).applyQuaternion(this.turn.quaternion), t: 0 }; this.dwarf.hit(); }
  _moveDwarf(dt) {
    const d = this.dwarf, u = this.unit, f = this.free;
    if (!d.visible) return;
    const s = Math.max(0.75, Math.min(64 / u, this.menu ? 6 : 2.2)), home = this.unproject(f.x + 46, f.y + f.h - 48 + Math.max(0, this.zoom - 1.15) * 500, 0.9); // Out of the way when zoomed in.
    this.perch.position.copy(home); this.perch.scale.setScalar(s * 0.9); this.perch.rotation.set(0.12, 0.5, 0);
    let goal = home, face = 0.6;
    if (this.job) {
      const j = this.job; j.t += dt;
      goal = j.at.clone().addScaledVector(j.n, 1.0); goal.z += 0.9; goal.x += goal.x < 0 ? -0.75 : 0.75; goal.y -= 0.35;
      const to = j.at.clone().sub(goal); face = Math.atan2(to.x, to.z);
      if (j.t > 0.5) this.job = null;
    }
    if (!Number.isFinite(this.dwarfAt.lengthSq())) this.dwarfAt.copy(goal); // Never lost for good.
    const far = this.dwarfAt.distanceTo(goal);
    this.dwarfAt.lerp(goal, 1 - Math.exp(-dt * (this.job ? 22 : 7)));
    d.position.copy(this.dwarfAt); d.scale.setScalar(this.job ? 1.05 : THREE.MathUtils.lerp(s, 1.05, Math.min(1, far / 4)));
    d.fly = this.job ? 1 : Math.min(1, far * 1.4) > 0.08 ? Math.min(1, far * 1.4) : 0;
    d.rotation.y += Math.atan2(Math.sin(face - d.rotation.y), Math.cos(face - d.rotation.y)) * Math.min(1, dt * 14);
    d.rotation.x = 0.1;
    d.update(dt);
  }
  dwarfTop() { return this.project(this.dwarf.position.clone().add(V(0, 1.02 * this.dwarf.scale.y, 0))); }

  // --- Layout and drawing --------------------------------------------------------------------------------

  /** free: the part of the window that no panel covers. */
  layout(free) {
    this.free = { ...free, w: Math.max(40, free.w), h: Math.max(40, free.h) }; // With no room at all, nothing has a place.
    const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.stars.material.uniforms.dpr.value = dpr;
    this.camera.aspect = w / h; this._aim();
  }
  _aim() {
    const w = innerWidth, h = innerHeight, f = this.free, c = this.camera, s = this.rock.geo.size, flat = Math.hypot(s[0], s[2]) / 2;
    // Points per block at the middle of the rock.
    const u = this.unit = Math.min(f.w * 0.445 / flat, f.h * 0.41 / this.radius) * this.zoom;
    c.position.z = h / 2 / (u * TAN);
    const lim = (this.zoom - 1) * this.radius * u * 0.9 / this.zoom; this.pan.clampScalar(-lim, lim);
    c.setViewOffset(w, h, w / 2 - (f.x + f.w / 2) - this.pan.x, h / 2 - (f.y + f.h / 2) - this.pan.y, w, h);
    c.near = Math.max(0.5, c.position.z - this.radius * 2.6); c.far = c.position.z + 120; c.updateProjectionMatrix(); c.updateMatrixWorld();
  }

  frame(dt) {
    this.time += dt;
    if (this.target) {
      const g = this.target; g.t = Math.min(1, g.t + dt * 1.8); const k = ease(g.t);
      this.yaw = g.yaw0 + (g.yaw - g.yaw0) * k; this.pitch = g.pitch0 + (g.pitch - g.pitch0) * k;
      if (g.t === 1) this.target = null;
    } else if (!this.held) {
      if (this.spin.lengthSq() > 1e-4) { this._turn(this.spin.x * dt, this.spin.y * dt); this.spin.multiplyScalar(Math.exp(-dt * 4.5)); } else if (this.idleSpin) this._turn(this.idleSpin * dt, 0);
    }
    this.turn.quaternion.copy(this._pose()); this.stars.quaternion.setFromEuler(new THREE.Euler(this.pitch * 0.2, this.yaw * 0.2, 0));
    this._aim();
    const due = this.waits.filter((w) => w.t <= this.time);
    if (due.length) { this.waits = this.waits.filter((w) => w.t > this.time); for (const w of due) { if (w.crust) this.bare[w.i] = 1; else this.solid[w.i] = 0; w.then?.(); } this.dirty = true; }
    if (this.dirty) this._build();
    if ((this.look2 -= dt) <= 0) { this._digits(); this.look2 = 0.1; }
    this.mesh.material.uniforms.time.value = this.time;
    this._moveChips(dt); this._moveGems(dt); this._moveDwarf(dt);
    this.puffs = this.puffs.filter((e) => {
      e.life -= dt; const t = 1 - e.life / e.full;
      if (e.life <= 0) { e.s.removeFromParent(); e.s.material.dispose(); return false; }
      e.s.scale.setScalar(e.size * (0.5 + 0.7 * t)); e.s.material.opacity = 1 - t; return true;
    });
    this.renderer.render(this.scene, this.camera);
  }
}
