// Sounds: Kenney's from the files, and a crumble of rock made on the spot.
let ctx, out, noise;
const buffers = {}, VOLUME = { chain: 0.5, flag: 0.35, wrong: 0.35, hot: 0.4, ready: 0.35, win: 0.6, gas: 0.7, boom: 0.8, rumble: 0.9, jet: 0.35, metal: 0.4 };
let on = true, level = 1;
const loud = () => (on ? 0.7 * level : 0);

/** Browsers only allow sound after a touch. */
export async function wake(files) {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = loud(); out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.resume();
    for (const [k, src] of Object.entries(files)) {
      const raw = Uint8Array.from(atob(src.split(',')[1]), (c) => c.charCodeAt(0));
      ctx.decodeAudioData(raw.buffer, (b) => { buffers[k] = b; }, () => {});
    }
  } catch { ctx = null; }
}
/** volume: 0 to 1, the slider in the options. */
export function setSound(v, volume = level) { on = v; level = volume; if (out) out.gain.value = loud(); }

export function play(name, rate = 1, delay = 0, volume = 1) {
  if (!ctx || !buffers[name]) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buffers[name]; s.playbackRate.value = rate; g.gain.value = (VOLUME[name] || 0.5) * volume;
  s.connect(g).connect(out); s.start(ctx.currentTime + delay);
}
export function crumble(delay = 0, volume = 1) {
  if (!ctx) return;
  for (let k = 0; k < 3; k++) {
    const t = ctx.currentTime + delay + k * (0.02 + Math.random() * 0.03);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 1300; f.Q.value = 1.4;
    g.gain.setValueAtTime(0.5 * volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07 + Math.random() * 0.06);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.3, 0.2);
  }
}
