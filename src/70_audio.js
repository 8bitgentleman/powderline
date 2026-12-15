// ==== 70_audio.js ====
// Everything is synthesised WebAudio. Signal flow:
//   one-shots + continuous layers -> sfx bus ─┐
//   step-sequencer beat            -> mus bus ─┴-> master -> glue compressor -> limiter -> out
// Rules that keep it click-free: every gain starts at 0 and ramps (never jumps), every voice ends on an
// exponential ramp to -80 dB before stop(), continuous layers are loops that never restart (only their
// gains move, via setTargetAtTime), one-shots are throttled per kind and capped globally.
const AU = {
  ctx: null, vol: { mute: false, sfx: 0.65, music: 0.6, voice: 0.65 }, master: null, sfx: null, mus: null,
  noise: null, pink: null, brown: null, L: null, ends: [], last: {}, slip: 0, edge: false,
};
const AU_MAXV = 40; // one-shot voices alive at once

function auNoise(c, kind) {
  const len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, br = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    else if (kind === 'brown') { br = (br + 0.02 * w) / 1.02; d[i] = br * 3.5; }
    else d[i] = w;
  }
  // crossfade the loop seam so looping sources never tick
  const F = 2048;
  for (let i = 0; i < F; i++) { const k = i / F; d[len - F + i] = d[len - F + i] * (1 - k) + d[i] * k; }
  return buf;
}

function auInit() {
  if (AU_HUSH) return;
  if (AU.ctx) { if (AU.ctx.state !== 'running' && AU.ctx.state !== 'closed') AU.ctx.resume(); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  const c = AU.ctx = new Ctx();
  if (c.state !== 'running') c.resume();
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  comp.connect(lim); lim.connect(c.destination);
  AU.master = c.createGain(); AU.master.gain.value = AU.vol.mute ? 0 : 0.8; AU.master.connect(comp);
  AU.sfx = c.createGain(); AU.sfx.gain.value = 0.8 * AU.vol.sfx; AU.sfx.connect(AU.master);
  AU.mus = c.createGain(); AU.mus.gain.value = 0.3 * AU.vol.music; AU.mus.connect(AU.master);
  AU.noise = auNoise(c, 'white'); AU.pink = auNoise(c, 'pink'); AU.brown = auNoise(c, 'brown');
  AU.voice = c.createGain(); AU.voice.gain.value = 1.1 * AU.vol.voice; AU.voice.connect(AU.master);
  AU.L = auLayers(c);
  voiceLoad(c);
}

// announcer clips (src/72_voice_data.js, generated): decoded once, played on their own bus
const VOICE = { buf: {}, src: null };
function voiceLoad(c) {
  if (typeof VOICE_DATA === 'undefined') return;
  for (const id in VOICE_DATA) {
    try {
      const bin = atob(VOICE_DATA[id]), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      c.decodeAudioData(u.buffer).then(b => { VOICE.buf[id] = b; }, () => {});
    } catch (e) { /* bad clip: speech fallback */ }
  }
}

// continuous layers: started once, silent until auRider opens their gains
function auLayers(c) {
  const src = (buf) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * (buf.duration - 0.5)); return s; };
  const flt = (type, f, q) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const g0 = (to) => { const g = c.createGain(); g.gain.value = 0; g.connect(to || AU.sfx); return g; };
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
  const lfo = (f, depth, param) => { const o = c.createOscillator(); o.frequency.value = f; const d = c.createGain(); d.gain.value = depth; o.connect(d); d.connect(param); o.start(); return { o, d }; };
  const L = {};
  // board on snow: the carve hiss (pink, surface-tuned band), edge spray (white, high), body rumble (brown, low)
  L.carveF = flt('bandpass', 1600, 0.8); L.carve = g0(); chain(src(AU.pink), flt('highpass', 250, 0.7), L.carveF, L.carve);
  L.sprayF = flt('bandpass', 4000, 0.9); L.spray = g0(); chain(src(AU.noise), flt('highpass', 1800, 0.7), L.sprayF, L.spray);
  L.rumbleF = flt('lowpass', 150, 0.7); L.rumble = g0(); chain(src(AU.brown), L.rumbleF, L.rumble);
  L.chat = lfo(14, 0, L.rumble.gain); // chatter: amplitude wobble on the rumble, strongest on ice
  // air: wind body with slow gusts, plus a thin whistle at speed
  L.windF = flt('bandpass', 500, 0.6); L.wind = g0(); chain(src(AU.pink), L.windF, L.wind);
  lfo(0.23, 120, L.windF.frequency);
  L.whistleF = flt('bandpass', 1900, 11); L.whistle = g0(); chain(src(AU.noise), L.whistleF, L.whistle);
  lfo(0.37, 260, L.whistleF.frequency);
  // metal grind: bright scrape plus inharmonic ring partials (a struck tube), lightly fluttered
  L.metalF = flt('bandpass', 2600, 2.5); L.metal = g0(); chain(src(AU.noise), L.metalF, L.metal);
  const ring = c.createGain(); ring.gain.value = 0.06; ring.connect(L.metal);
  for (const f of [1243, 1977, 3109]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(ring); o.start(); }
  L.metalWob = lfo(11, 0, L.metal.gain);
  // wood grind: low hollow scrub with slat clatter that follows speed
  L.woodF = flt('bandpass', 650, 1.3); L.wood = g0(); chain(src(AU.brown), L.woodF, L.wood);
  L.woodClat = lfo(10, 0, L.wood.gain);
  // boost: a jet roar (noise band) over a low triangle drone
  L.boostF = flt('bandpass', 900, 0.9); L.boost = g0(); chain(src(AU.pink), L.boostF, L.boost);
  L.droneO = c.createOscillator(); L.droneO.type = 'triangle'; L.droneO.frequency.value = 70; L.droneO.start();
  L.drone = g0(); chain(L.droneO, flt('lowpass', 400, 0.7), L.drone);
  return L;
}

// vol: { mute, sfx, music, voice }, each level 0..1
// `mute` in the link's hash (#dev&mute&...) silences this page only, without touching the saved setting: for test pages
const AU_HUSH = typeof location !== 'undefined' && /[#&]mute\b/.test(location.hash || '');
function auSet(vol) {
  if (AU_HUSH) vol = Object.assign({}, vol, { mute: true });
  AU.vol = vol;
  if ((vol.mute || !vol.voice) && window.speechSynthesis) speechSynthesis.cancel();
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime;
  AU.master.gain.setTargetAtTime(vol.mute ? 0 : 0.8, t, 0.05);
  AU.sfx.gain.setTargetAtTime(0.8 * vol.sfx, t, 0.05);
  AU.mus.gain.setTargetAtTime(0.3 * vol.music, t, 0.05);
  if (AU.voice) AU.voice.gain.setTargetAtTime(1.1 * vol.voice, t, 0.05);
}

// a hidden tab stops rAF, so nothing would close the layer gains: suspend instead of droning on
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', () => {
    if (!AU.ctx) return;
    if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume();
  });
}

// per-surface voicing of the board layers
const AU_SURF = {
  pack: { cf: 1500, cfv: 1.6, cq: 0.8, carve: 0.16, rum: 0.2, rf: 140, chat: 0.25, spray: 1, sf: 3800 },
  pow: { cf: 650, cfv: 0.5, cq: 0.6, carve: 0.13, rum: 0.09, rf: 110, chat: 0.08, spray: 0.7, sf: 2200 },
  deep: { cf: 420, cfv: 0.3, cq: 0.5, carve: 0.15, rum: 0.07, rf: 90, chat: 0.05, spray: 0.5, sf: 1600 },
  ice: { cf: 3400, cfv: 1.2, cq: 1.6, carve: 0.17, rum: 0.26, rf: 220, chat: 0.7, spray: 1.3, sf: 6000 },
};

// called every frame with the rider state; gz = ground height under the rider (for height above it in the air)
function auRider(r, live, gz) {
  const c = AU.ctx; if (!c || !AU.L) return;
  const L = AU.L, t = c.currentTime, set = (p, v, tc) => p.setTargetAtTime(v, t, tc);
  const sp = live ? (r.speed || 0) : 0, v = clamp(sp / 520, 0, 1);
  const ground = live && !r.air && !r.rail && r.bail <= 0;
  const S = AU_SURF[r.surf] || AU_SURF.pack;
  // slip is jumpy step to step: smooth it before it drives anything
  AU.slip += ((ground ? (r.slip || 0) : 0) - AU.slip) * 0.2;
  const edge = clamp((AU.slip + (r.brake ? sp * 0.5 : 0)) / 600, 0, 1);
  // board on snow (fast close when leaving the ground, so the pop reads)
  const gtc = ground ? 0.06 : 0.025;
  const carve = ground ? v * S.carve * (0.75 + edge * 0.6) : 0;
  set(L.carve.gain, carve, gtc);
  set(L.carveF.frequency, S.cf + sp * S.cfv + edge * 600, 0.1); set(L.carveF.Q, S.cq, 0.2);
  set(L.spray.gain, ground ? edge * S.spray * 0.2 * (0.4 + v) : 0, gtc);
  set(L.sprayF.frequency, S.sf, 0.15);
  const rum = ground ? clamp(sp / 400, 0, 1) * S.rum : 0;
  set(L.rumble.gain, rum, gtc);
  set(L.rumbleF.frequency, S.rf + sp * 0.15, 0.15);
  set(L.chat.d.gain, rum * S.chat * 0.6, 0.1);
  set(L.chat.o.frequency, 8 + sp * 0.04, 0.2);
  // edge bite: a short "kssh" when the edge digs in (hard slip or a brake press), with hysteresis
  const bite = ground && sp > 120 && (AU.slip > 150 || r.brake);
  if (bite && !AU.edge) SFX.edge(v, r.surf);
  AU.edge = ground && (AU.slip > 90 || r.brake);
  // wind: speed on the ground; height and speed in the air
  const h = r.air && gz != null ? Math.max(0, r.z - gz) : 0;
  const windV = live ? clamp((sp - 120) / 450, 0, 1) * 0.1 + (r.air ? 0.03 + clamp(h / 120, 0, 1) * 0.1 : 0) + (r.boosting ? 0.04 : 0) : 0;
  set(L.wind.gain, windV, 0.12);
  set(L.windF.frequency, 260 + sp * 0.9 + h * 3, 0.2);
  set(L.whistle.gain, live ? clamp((sp - 360) / 260, 0, 1) * 0.025 + (r.air ? clamp(h / 160, 0, 1) * 0.03 : 0) : 0, 0.2);
  set(L.whistleF.frequency, 1500 + sp * 1.2, 0.3);
  // rail grind loops, chosen by rail material; balance wobble makes the metal screech
  const q = live ? r.rail : null, wood = q && q.mat === 'wood', bal = q ? Math.min(1, Math.abs(r.bal || 0)) : 0;
  const mg = q && !wood ? 0.2 * (0.8 + bal * 0.6) : 0, wg = wood ? 0.22 : 0;
  set(L.metal.gain, mg, 0.02); set(L.metalWob.d.gain, mg * 0.35, 0.05);
  set(L.metalF.frequency, 1900 + sp * 2 + bal * 1500, 0.05); set(L.metalF.Q, 2.5 + bal * 5, 0.1);
  set(L.wood.gain, wg, 0.02); set(L.woodClat.d.gain, wg * 0.7, 0.05);
  set(L.woodClat.o.frequency, clamp(sp / 22, 6, 20), 0.1);
  // boost roar
  const bv = live && r.boosting ? 1 : 0;
  set(L.boost.gain, bv * 0.09, bv ? 0.05 : 0.15); set(L.boostF.frequency, 700 + sp * 1.2, 0.1);
  set(L.drone.gain, bv * 0.07, bv ? 0.08 : 0.2); set(L.droneO.frequency, 60 + sp * 0.08, 0.1);
}

// ---- one-shots ----
// throttle per kind (sim events can fire many times in one frame: up to 24 steps of 120 Hz)
// voices still sounding, counted from their scheduled end times (onended is not reliable enough to count on)
function auBusy() {
  const t = AU.ctx.currentTime;
  if (AU.ends.length) AU.ends = AU.ends.filter(e => e > t);
  return AU.ends.length;
}
function auGate(kind, gap) {
  const c = AU.ctx; if (!c || c.state === 'closed' || auBusy() >= AU_MAXV) return false;
  if (typeof document !== 'undefined' && document.hidden) return false;
  const t = c.currentTime, last = AU.last[kind];
  if (last != null && t - last < gap) return false;
  AU.last[kind] = t; return true;
}
// linear attack from 0, exponential decay to -80 dB, stop after: no step anywhere
function auEnv(g, t, peak, a, d) {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return t + a + d + 0.01;
}
function auEnd(s, nodes, end) {
  AU.ends.push(end);
  s.onended = () => { for (const n of nodes) n.disconnect(); };
}
// oscillator voice: o = { type, f1 (end pitch), a (attack), when, dest }
function tone(f, dur, peak, o) {
  o = o || {};
  const c = AU.ctx, t = c.currentTime + (o.when || 0);
  const s = c.createOscillator(), g = c.createGain();
  s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t);
  if (o.f1) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + dur);
  const end = auEnv(g, t, peak, o.a || 0.004, dur);
  s.connect(g); g.connect(o.dest || AU.sfx); s.start(t); s.stop(end);
  auEnd(s, [s, g], end);
}
// filtered-noise voice: o = { buf, ft (filter type), f, f1 (end cutoff), q, a, when, dest }
function noiseHit(dur, peak, o) {
  o = o || {};
  const c = AU.ctx, t = c.currentTime + (o.when || 0), buf = o.buf || AU.noise;
  const s = c.createBufferSource(); s.buffer = buf;
  const fl = c.createBiquadFilter(); fl.type = o.ft || 'lowpass'; fl.Q.value = o.q || 0.8;
  fl.frequency.setValueAtTime(o.f || 1000, t);
  if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
  const g = c.createGain();
  const end = auEnv(g, t, peak, o.a || 0.003, dur);
  s.connect(fl); fl.connect(g); g.connect(o.dest || AU.sfx);
  s.start(t, Math.random() * (buf.duration - dur - 0.1)); s.stop(end);
  auEnd(s, [s, fl, g], end);
}
const bell = (f, dur, peak, when) => { tone(f, dur, peak, { type: 'triangle', when }); tone(f * 2, dur * 0.6, peak * 0.35, { when }); };

const SFX = {
  // ollie pop: tail snap (click + wooden tock) and the board leaving the snow
  jump: (big) => {
    if (!auGate('jump', 0.08)) return;
    tone(200, 0.07, 0.2, { type: 'triangle', f1: 95, a: 0.002 });
    noiseHit(0.05, 0.16, { ft: 'bandpass', f: 2600, q: 0.9, a: 0.001 });
    noiseHit(0.22, 0.08, { buf: AU.pink, ft: 'bandpass', f: 700, f1: 1900, q: 0.8, a: 0.01 });
    if (big) noiseHit(0.5, 0.09, { buf: AU.pink, ft: 'lowpass', f: 400, f1: 1600, a: 0.08 });
  },
  // landing: low body thud + snow crunch; hard adds a sub drop, sketchy adds an edge scrape
  land: (hard, sketchy) => {
    if (!auGate('land', 0.1)) return;
    if (hard) {
      tone(95, 0.3, 0.45, { f1: 38, a: 0.003 });
      noiseHit(0.4, 0.5, { buf: AU.brown, ft: 'lowpass', f: 380, f1: 120, a: 0.003 });
      noiseHit(0.25, 0.18, { buf: AU.pink, ft: 'bandpass', f: 1100, q: 0.8, a: 0.004 });
    } else {
      tone(120, 0.12, 0.22, { f1: 60, a: 0.003 });
      noiseHit(0.2, 0.3, { buf: AU.brown, ft: 'lowpass', f: 520, f1: 200, a: 0.003 });
      noiseHit(0.12, 0.12, { buf: AU.pink, ft: 'bandpass', f: 1500, q: 0.8, a: 0.004 });
    }
    if (sketchy) noiseHit(0.3, 0.1, { ft: 'bandpass', f: 3200, f1: 1800, q: 1, a: 0.02 });
  },
  // a stomped landing: a deep punch under the land thud and a bright snow shimmer rising after it
  stomp: (tier) => {
    if (!auGate('stomp', 0.2)) return;
    tone(70, 0.35, 0.3 + 0.08 * tier, { f1: 34, a: 0.002 });
    noiseHit(0.35 + 0.1 * tier, 0.08 + 0.03 * tier, { buf: AU.pink, ft: 'bandpass', f: 900, f1: 4200, q: 0.7, a: 0.02, when: 0.03 });
    if (tier > 1) bell(1175, 0.35, 0.05 * tier, 0.08);
  },
  // edge digging in on a hard carve or a brake
  edge: (v, surf) => {
    if (!auGate('edge', 0.3)) return;
    const f = surf === 'ice' ? 5200 : surf === 'pow' || surf === 'deep' ? 1700 : 3000;
    noiseHit(0.18, 0.05 + 0.12 * v, { ft: 'bandpass', f, f1: f * 0.7, q: 1.1, a: 0.012 });
  },
  trick: (mult) => {
    if (!auGate('trick', 0.05)) return;
    const b = 587 * Math.pow(2, Math.min(mult || 0, 8) / 12);
    bell(b, 0.3, 0.12); bell(b * 1.5, 0.4, 0.1, 0.07);
  },
  bank: () => {
    if (!auGate('bank', 0.3)) return;
    [0, 4, 7, 12].forEach((n, i) => bell(523 * Math.pow(2, n / 12), 0.35, 0.11, i * 0.06));
    noiseHit(0.5, 0.03, { ft: 'highpass', f: 6500, a: 0.15, when: 0.1 });
  },
  // wipeout: body slam, then a tumble of snow
  bail: () => {
    if (!auGate('bail', 0.4)) return;
    tone(110, 0.35, 0.4, { f1: 40, a: 0.003 });
    noiseHit(0.6, 0.5, { buf: AU.brown, ft: 'lowpass', f: 600, f1: 140, a: 0.003 });
    noiseHit(0.8, 0.22, { buf: AU.pink, ft: 'bandpass', f: 1200, f1: 350, q: 0.7, a: 0.03, when: 0.05 });
  },
  // ignition whoosh; the roar itself is the boost layer in auRider
  boost: () => {
    if (!auGate('boost', 0.6)) return;
    noiseHit(0.45, 0.18, { buf: AU.pink, ft: 'bandpass', f: 400, f1: 2600, q: 1, a: 0.04 });
    tone(110, 0.4, 0.08, { type: 'triangle', f1: 330, a: 0.02 });
  },
  // rail lock-on: struck metal tube, or a hollow wooden thock
  grindOn: (mat) => {
    if (!auGate('grindOn', 0.1)) return;
    if (mat === 'wood') {
      tone(210, 0.09, 0.18, { type: 'triangle', f1: 160, a: 0.002 });
      noiseHit(0.08, 0.3, { buf: AU.brown, ft: 'bandpass', f: 700, q: 2, a: 0.002 });
    } else {
      tone(1243, 0.5, 0.07, { a: 0.002 }); tone(1977, 0.35, 0.05, { a: 0.002 }); tone(3109, 0.25, 0.03, { a: 0.002 });
      noiseHit(0.04, 0.14, { ft: 'bandpass', f: 3500, q: 1, a: 0.001 });
    }
  },
  knock: () => {
    if (!auGate('knock', 0.06)) return;
    tone(320, 0.08, 0.12, { type: 'triangle', f1: 200, a: 0.002 });
    noiseHit(0.1, 0.18, { buf: AU.pink, ft: 'bandpass', f: 900, q: 1, a: 0.002 });
  },
  gate: () => { if (!auGate('gate', 0.15)) return; bell(880, 0.2, 0.11); bell(1320, 0.3, 0.1, 0.08); },
  count: (go) => {
    if (!auGate(go ? 'go' : 'count', 0.3)) return;
    if (go) { bell(880, 0.6, 0.14); tone(1760, 0.4, 0.05, { a: 0.01 }); } else bell(440, 0.22, 0.13);
  },
  finish: () => { if (!auGate('finish', 1)) return; [0, 4, 7, 12, 16].forEach((n, i) => bell(392 * Math.pow(2, n / 12), 0.5, 0.11, i * 0.1)); },
  ui: () => { if (!auGate('ui', 0.03)) return; tone(700, 0.05, 0.06, { type: 'triangle', a: 0.002 }); },
};

// a small step-sequenced loop, 128 bpm
const BEAT = { on: false, next: 0, step: 0, bar: 0 };
const BASS = [0, 0, 7, 0, 5, 5, 3, 5];
function auMusic(on) {
  if (!AU.ctx) return;
  if (on && !BEAT.on) { BEAT.on = true; BEAT.next = AU.ctx.currentTime + 0.05; BEAT.step = 0; }
  if (!on) BEAT.on = false;
}
function auTick() {
  if (!AU.ctx || !BEAT.on || auBusy() >= AU_MAXV) return;
  const c = AU.ctx, spb = 60 / 128 / 4, out = AU.mus;
  // after a stall (hidden tab, long frame) jump ahead instead of firing every missed step at once
  if (BEAT.next < c.currentTime) BEAT.next = c.currentTime + 0.02;
  while (BEAT.next < c.currentTime + 0.12) {
    const t = BEAT.next - c.currentTime, s = BEAT.step & 15, bar = (BEAT.step >> 4) & 7;
    const kick = s % 4 === 0, hat = s % 2 === 1, snare = s === 4 || s === 12;
    if (kick) tone(140, 0.18, 0.8, { f1: 40, a: 0.002, when: t, dest: out });
    if (snare) noiseHit(0.16, 0.4, { ft: 'bandpass', f: 1800, a: 0.001, when: t, dest: out });
    else if (hat) noiseHit(0.04, 0.1, { ft: 'highpass', f: 7000, a: 0.001, when: t, dest: out });
    if (s % 2 === 0) {
      const n = BASS[(s >> 1)] + (bar >= 4 ? -2 : 0), T = c.currentTime + t;
      const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 55 * Math.pow(2, n / 12);
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, T); f.frequency.exponentialRampToValueAtTime(200, T + 0.2);
      const end = auEnv(g, T, 0.28, 0.005, 0.22);
      o.connect(f); f.connect(g); g.connect(out); o.start(T); o.stop(end);
      auEnd(o, [o, f, g], end);
    }
    if (bar % 2 === 1 && (s === 0 || s === 6 || s === 10)) {
      const n = [12, 10, 7][s === 0 ? 0 : s === 6 ? 1 : 2] + (bar >= 4 ? -2 : 0);
      tone(220 * Math.pow(2, n / 12), 0.3, 0.07, { type: 'triangle', a: 0.005, when: t, dest: out });
    }
    BEAT.next += spb; BEAT.step++;
  }
}
// where the music is in its bar, for things that dance to it: beat index (one per kick, 4 steps)
// and pulse, 1 on the kick decaying to 0. Falls back to a free-running 128 bpm clock when silent.
function auBeat(tFallback) {
  let pos;
  if (AU.ctx && BEAT.on) pos = (BEAT.step - (BEAT.next - AU.ctx.currentTime) / (60 / 128 / 4)) / 4;
  else pos = tFallback * 128 / 60;
  const f = pos - Math.floor(pos);
  return { i: Math.floor(pos), pulse: Math.pow(1 - f, 3) };
}
// the announcer: say(id) plays a generated clip; unknown ids or undecoded clips fall back to speechSynthesis.
// force cuts in over anything; otherwise a line within 2.5 s of the last is dropped, unless queue (ms) is given:
// then it waits for the current line to end and is dropped only if that takes longer than queue ms.
let _sayT = 0, _sayQ = null;
const pickOne = a => a[(Math.random() * a.length) | 0];
function sayTick() {
  if (_sayQ && performance.now() > _sayQ.until) _sayQ = null;
  if (_sayQ && !VOICE.src && performance.now() - _sayT > 900) { const id = _sayQ.id; _sayQ = null; say(id, true); }
}
function say(id, force, queue) {
  if (!id || AU.vol.mute || !AU.vol.voice) return;
  const now = performance.now();
  if (!force && now - _sayT < 2500) { if (queue) _sayQ = { id, until: now + queue }; return; }
  _sayQ = null;
  const b = VOICE.buf[id], c = AU.ctx;
  if (b && c && c.state === 'running') {
    _sayT = now;
    if (VOICE.src) { try { VOICE.src.stop(); } catch (e) { /* already ended */ } }
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
    s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.01);
    s.connect(g); g.connect(AU.voice); s.start(t); VOICE.src = s;
    // duck the music under the line
    const m = 0.3 * AU.vol.music;
    AU.mus.gain.setTargetAtTime(m * 0.45, t, 0.03); AU.mus.gain.setTargetAtTime(m, t + b.duration, 0.15);
    s.onended = () => { try { s.disconnect(); g.disconnect(); } catch (e) { /* gone */ } if (VOICE.src === s) VOICE.src = null; };
    return;
  }
  const text = (typeof VOICE_TEXT !== 'undefined' && VOICE_TEXT[id]) || id;
  if (!window.speechSynthesis) return;
  _sayT = now;
  try { const u = new SpeechSynthesisUtterance(text); u.rate = 1; u.pitch = 1; u.volume = 0.8 * AU.vol.voice; speechSynthesis.speak(u); } catch (e) { /* no voice */ }
}
