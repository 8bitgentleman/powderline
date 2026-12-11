// ==== 85_touch.js ====
// Two-thumb touch controls for a snowboard. Each half of the screen is one thumb, read as a drag from
// where it landed (a floating stick), so the slope in the middle stays clear. The grammar:
//   hold still / slide sideways  = lean onto that edge (carve on snow, spin in the air, balance on a rail)
//   push up / pull down          = the verb for where you are: boost / scrub on snow, front / back flip in the air
//   both thumbs                  = crouch on snow (lift one to pop the ollie), grab in the air
//   let go                       = ride flat / ease out of the spin and flip to stomp the landing
// touchGesture() is pure (no DOM), so test/touch.js can drive it headless.
const THUMB = { R: 58, DEAD: 10, LEAN: 0.55, RAIL: 0.3, VERT: 0.5 };
const TP = { L: null, R: null };

// A thumb's drag as -1..1 on each axis (y up is +). The origin follows the thumb past the rim,
// so pulling back always answers at once.
function thumbVec(t) {
  let dx = t.x - t.ox, dy = t.y - t.oy;
  const d = Math.hypot(dx, dy), rim = THUMB.R * 1.25;
  if (d > rim) { const k = (d - rim) / d; t.ox += dx * k; t.oy += dy * k; dx = t.x - t.ox; dy = t.y - t.oy; }
  const n = (v) => Math.abs(v) < THUMB.DEAD ? 0 : clamp((v - Math.sign(v) * THUMB.DEAD) / (THUMB.R - THUMB.DEAD), -1, 1);
  return { x: n(dx), y: -n(dy) };
}

// st: { air, rail }. Returns the input fields plus `any` (a thumb is down) and `tag` (what the thumbs mean right now).
function touchGesture(T, st) {
  const o = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false, any: false, tag: '' };
  const L = T.L && thumbVec(T.L), R = T.R && thumbVec(T.R);
  if (!L && !R) return o;
  o.any = true;
  if (L && R) {
    const ax = (L.x + R.x) / 2, ay = (L.y + R.y) / 2;
    o.steer = clamp(ax * 1.2, -1, 1);
    if (st.air) {
      o.grab = true; o.up = ay > THUMB.VERT; o.down = ay < -THUMB.VERT;
      o.tag = o.up ? 'NOSE GRAB' : o.down ? 'TAIL GRAB' : 'GRAB';
    } else if (!T.L.air && !T.R.air) {
      // a thumb pressed in the air must lift before it can crouch, or a held grab would pop on landing
      o.jump = true; o.tag = st.rail ? 'CROUCH · LIFT TO HOP' : 'CROUCH · LIFT TO POP';
    }
    return o;
  }
  const v = L || R, side = L ? -1 : 1;
  const vert = Math.abs(v.y) >= THUMB.VERT && Math.abs(v.y) > Math.abs(v.x);
  if (vert) {
    o.steer = clamp(v.x, -1, 1);
    if (st.air) { o.up = v.y > 0; o.down = v.y < 0; o.tag = o.up ? 'FRONT FLIP' : 'BACK FLIP'; }
    else if (v.y > 0) { o.boost = true; o.tag = 'BOOST'; }
    else if (!st.rail) { o.down = true; o.tag = 'SCRUB'; }
  } else if (st.air) {
    o.steer = side; o.tag = side < 0 ? 'SPIN LEFT' : 'SPIN RIGHT';
  } else {
    o.steer = clamp(side * (st.rail ? THUMB.RAIL : THUMB.LEAN) + v.x * (st.rail ? 0.9 : 0.6), -1, 1);
    o.tag = st.rail ? 'BALANCE' : 'CARVE';
  }
  return o;
}
