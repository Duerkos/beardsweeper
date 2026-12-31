// Sounds: Kenney's from the files, and a crumble of rock made on the spot. And Clement Panchout's music.
let ctx, all, out, tune, noise;
const buffers = {}, VOLUME = { chain: 0.5, flag: 0.35, wrong: 0.35, hot: 0.4, ready: 0.35, win: 0.6, gas: 0.7, boom: 0.8, rumble: 0.9, jet: 0.35, metal: 0.4 };
let on = true, levels = { volume: 1, music: 1, effects: 1 };
/** The music stays well under the sounds. */
function mix() {
  if (!ctx) return;
  all.gain.value = on ? levels.volume : 0; out.gain.value = 0.7 * levels.effects; tune.gain.value = 0.55 * levels.music;
  follow();
}

/** Browsers only allow sound after a touch. */
export async function wake(files) {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    all = ctx.createGain(); all.connect(ctx.destination); out = ctx.createGain(); out.connect(all); tune = ctx.createGain(); tune.connect(all);
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.resume(); mix();
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
    for (const [k, src] of Object.entries(files)) {
      const raw = Uint8Array.from(atob(src.split(',')[1]), (c) => c.charCodeAt(0));
      ctx.decodeAudioData(raw.buffer, (b) => { buffers[k] = b; }, () => {});
    }
  } catch { ctx = null; }
}
/** The sliders in the options, each 0 to 1. */
export function setSound(v, to = levels) { on = v; levels = { volume: to.volume, music: to.music, effects: to.effects }; mix(); }

// --- Music ---------------------------------------------------------------------
// music/<name>.mp3 beside the page, fetched when it is first heard. Each file has PAD seconds more
// of its own loop at both ends (tools/music.sh), so the marks lie inside the sound and the loop has no gap.
const PAD = 0.2, FADE = 1.6, LENGTH = { menu: 64, ferrox: 106.613878, prisma: 132.923084, riverdale: 158.896576, onyx: 191.999932, glacia: 180.799683 };
const tracks = {};
let wanted = null, now = null; // now: { name, source, gain }
/** A page opened from a file can't fetch: no music there. */
const can = location.protocol !== 'file:';

/** At 32 kHz a track takes a third less memory. Only the menu's and the last one are kept. */
function track(name) {
  for (const k of Object.keys(tracks)) if (k !== name && k !== 'menu') delete tracks[k];
  return tracks[name] ||= fetch(`music/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => new Promise((yes, no) => { new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000).decodeAudioData(b, yes, no); }))
    .catch(() => { delete tracks[name]; return null; });
}
/** Fades to the track that is wanted, or to silence while nobody would hear it. */
async function follow() {
  const name = can && on && levels.volume > 0 && levels.music > 0 ? wanted : null;
  if (!ctx || (now?.name || null) === name) return;
  if (now) { const { source, gain } = now, t = ctx.currentTime; now = null; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, FADE / 4); source.stop(t + FADE); }
  if (!name) return;
  const mine = now = { name, source: { stop() {} }, gain: ctx.createGain() };
  const buffer = await track(name);
  if (now !== mine) return; // Another one is wanted by now.
  if (!buffer) { now = null; return; } // No network: the next touch of a slider or screen tries again.
  const s = mine.source = ctx.createBufferSource(), t = ctx.currentTime;
  s.buffer = buffer; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LENGTH[name];
  mine.gain.gain.setValueAtTime(0, t); mine.gain.gain.linearRampToValueAtTime(1, t + FADE);
  s.connect(mine.gain).connect(tune); s.start(t, PAD);
}
export function music(name) { wanted = name; follow(); }
/** For the tests. */
export const playing = () => ({ name: now?.name, on: !!now?.source.buffer, state: ctx?.state });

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
