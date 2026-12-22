// ==== 64_paint_worker.js ====
// Paints the ground on a second thread, so a frame never waits for it. The worker runs this same script up to
// 70_audio.js (course building and the painter; no page, no sound), builds the course on screen from its def and
// paints with the same chunkJob, so a patch comes out identical whichever thread painted it.
//
//   to the worker    { build: n, id, script, gores }   build this course (script: the dev lab's tweak mode can change it)
//                    { build: n, cx, cy }       paint this patch of course n
//   from the worker  { ready: n } or { none: n } (it doesn't know the course), { n, cx, cy, px } (the pixels)
//
// Only a few patches are asked for at a time, so what is painted next is always decided from where the camera is now.
// paintAway returns false whenever the worker can't help (no workers here, still starting, broken): renderFrame
// then paints on the main thread within its time limit (paintAhead, 60_render.js).
const PW = { on: true, w: null, dead: false, C: null, script: '', n: 0, ready: false, out: new Map(), wait: 0 };
const PW_OUT = 3, PW_WAIT = 600; // patches asked for at once; frames without an answer before giving up on the worker
const PW_SRC = typeof document !== 'undefined' && document.currentScript ? document.currentScript.textContent : '';

// some models make a canvas as the script loads, and a worker has no document to make one with
const PW_PRE = "var document = { createElement: () => new OffscreenCanvas(1, 1) };\n";

function pwStart() {
  const end = PW_SRC.indexOf('// ==== ' + '70_audio.js ====');
  if (end < 0 || typeof Worker === 'undefined' || typeof Blob === 'undefined') { PW.dead = true; return; }
  try {
    const url = URL.createObjectURL(new Blob([PW_PRE + PW_SRC.slice(0, end) + '\npwServe();\n'], { type: 'text/javascript' }));
    PW.w = new Worker(url);
    PW.w.onmessage = (e) => pwGot(e.data);
    PW.w.onerror = (e) => { e.preventDefault(); pwStop('error: ' + e.message); };
  } catch (e) { pwStop(String(e)); }
}
function pwStop(why) {
  if (PW.w) PW.w.terminate();
  PW.w = null; PW.dead = true; PW.ready = false; PW.out.clear();
  console.warn('Powderline: ground painter back on the main thread (' + why + ')');
}
function pwGot(m) {
  PW.wait = 0;
  if (m.ready === PW.n) PW.ready = true;
  if (!m.px || m.n !== PW.n) return;
  const k = chunkKey(m.cx, m.cy), G = PW.out.get(k); PW.out.delete(k);
  if (!G || G.C !== PW.C) return;
  let ch = G.chunks.get(k);
  if (ch && !ch.job) return;
  if (!ch) G.chunks.set(k, ch = chunkMake(m.cx, m.cy));
  ch.ctx.putImageData(new ImageData(new Uint8ClampedArray(m.px), CS, CS), 0, 0); ch.job = null;
}
// one frame's asking. show: the patches on screen; ahead: those about to be
function paintAway(G, show, ahead) {
  if (!PW.on || PW.dead) return false;
  if (!PW.w) { pwStart(); if (PW.dead) return false; }
  const def = G.C.def;
  if (PW.C !== G.C) {
    PW.C = G.C; PW.n++; PW.ready = false; PW.out.clear(); PW.wait = 0;
    PW.w.postMessage({ build: PW.n, id: def.id, script: def.script, gores: G.C.gores });
  }
  if (!PW.ready) return false;
  if (PW.out.size && ++PW.wait > PW_WAIT) { pwStop('no answer'); return false; }
  // a patch on screen the worker hasn't got to (a start, a jump): a rough one now, the worker's replaces it
  const t0 = performance.now(), at = (p) => G.chunks.get(chunkKey(p.cx, p.cy));
  show.sort((p, q) => p.d - q.d); ahead.sort((p, q) => p.d - q.d);
  let behind = false;
  for (const p of show) {
    const ch = at(p); if (ch) { if (ch.job) behind = true; continue; }
    if (performance.now() - t0 > 24) break;
    behind = true; G.chunks.set(chunkKey(p.cx, p.cy), chunkJob(G, p.cx, p.cy).rough());
  }
  if (behind) { const p = ahead.find(p => !at(p)); if (p) G.chunks.set(chunkKey(p.cx, p.cy), chunkJob(G, p.cx, p.cy).rough()); }
  for (const L of [show, ahead]) for (const p of L) {
    if (PW.out.size >= PW_OUT) return true;
    const k = chunkKey(p.cx, p.cy), ch = G.chunks.get(k);
    if ((ch && !ch.job) || PW.out.has(k)) continue;
    PW.out.set(k, G); PW.w.postMessage({ build: PW.n, cx: p.cx, cy: p.cy });
  }
  return true;
}

// ----- in the worker -----
function pwServe() {
  let G = null, n = 0;
  self.onmessage = ({ data: m }) => {
    if (m.id) {
      n = m.build;
      const def = [...COURSES, ...Object.values(LAB)].find(c => c.id === m.id);
      if (!def) { G = null; self.postMessage({ none: n }); return; }
      G = { C: buildCourse(Object.assign({}, def, { script: m.script })) };
      G.C.gores = m.gores; // it builds no world, so the gores (58_cues.js) come from the page
      depthInit(G.C);
      self.postMessage({ ready: n });
    } else if (G && m.build === n) {
      const px = chunkJob(G, m.cx, m.cy).pixels().buffer;
      self.postMessage({ n, cx: m.cx, cy: m.cy, px }, [px]);
    }
  };
}
