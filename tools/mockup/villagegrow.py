# Organic village layout, "built over time by different people":
#  1. old cores (a chapel square, a hamlet, a mill corner)
#  2. streets grown by walker agents (momentum + noise, pulled through cores, branch, merge on contact)
#  3. buildings in eras: old houses round the cores, then builders who each own a stretch of frontage
#     with their own style, setback, spacing and orientation habit, then back-lot infill
#  4. the rooftop line is one builder's row of flat-roofed blocks, chained by planks where the gaps are wide
import math, random
S0, S1, HW = 26480, 28700, 262
def grow(seed=11):
    R = random.Random(seed)
    cores = [(26700, -95), (27380, 135), (28150, -40)]
    paths = []          # each: dict(pts=[(s,lat)], w)
    def near_path(s, lat, skip=None):
        best = (1e9, None, 0)
        for pi, p in enumerate(paths):
            if pi == skip: continue
            pts = p['pts']
            for k in range(len(pts) - 1):
                (a0, b0), (a1, b1) = pts[k], pts[k + 1]
                if a1 < s - 40 and a0 < s - 40: continue
                if a0 > s + 40 and a1 > s + 40: continue
                ds, dl = a1 - a0, b1 - b0; L2 = ds * ds + dl * dl or 1
                t = max(0, min(1, ((s - a0) * ds + (lat - b0) * dl) / L2))
                d = math.hypot(s - (a0 + t * ds), lat - (b0 + t * dl)) - p['w'] / 2
                if d < best[0]: best = (d, pi, math.atan2(dl, ds))
        return best
    # ---- streets ----
    walkers = [dict(s=S0, lat=l, a=R.uniform(-.25, .25), w=w) for l, w in [(-175, 20), (-10, 24), (165, 18)]]
    step = 10
    while walkers and len(paths) < 14:
        wk = walkers.pop(0); me = len(paths); paths.append(dict(pts=[(wk['s'], wk['lat'])], w=wk['w']))
        s, lat, a, n = wk['s'], wk['lat'], wk['a'], 0
        while s < S1:
            # pull through the nearest core ahead, keep inside the village, noise with momentum
            cs, cl = min(cores, key=lambda c: abs(c[0] - s) + abs(c[1] - lat) * .5 if c[0] > s else 1e9)
            pull = 0
            if cs > s and cs - s < 320: pull = .25 * math.atan2(cl - lat, cs - s) - .25 * a
            a += R.gauss(0, .07) + pull * .3 - .0009 * lat * (abs(lat) > HW - 70)
            a = max(-.95, min(.95, a))
            s += step * math.cos(a); lat += step * math.sin(a); n += 1
            lat = max(-HW + 12, min(HW - 12, lat))
            paths[me]['pts'].append((s, lat))
            if n > 18:
                d, pi, _ = near_path(s, lat, skip=me)
                if d < 2 and pi is not None and pi < me: break      # merged into an older street
            if n > 8 and R.random() < .022 and len(walkers) + len(paths) < 14:
                walkers.append(dict(s=s, lat=lat, a=a + R.choice([-1, 1]) * R.uniform(.55, .9), w=R.choice([12, 14, 16])))
    # ---- buildings ----
    placed = []  # (s, lat, r)
    out = []
    def free(s, lat, r, gap=3):
        if abs(lat) > HW - r - 4 or s < S0 + 40 or s > S1 - 30: return False
        for (ps, pl, pr) in placed:
            if abs(ps - s) < pr + r + gap and math.hypot(ps - s, pl - lat) < pr + r + gap: return False
        return True
    def put(m, s, lat, r, rot, **k):
        placed.append((s, lat, r)); out.append(dict(type='obj', s=s, lat=lat, m=m, rot=rot, **k))
    # styles: model, radius, depth from street to centre
    OLD = [('mk_h_stone', 14), ('mk_h_stone2', 11), ('mk_h_chapel', 18)]
    BUILDERS = [
        dict(ms=[('mk_h_chalet', 13), ('mk_h_chalet2', 15)], set=4, gap=(2, 6), turn=0, jit=.05),       # the chalet boom, tidy rows
        dict(ms=[('cottage_snow', 12), ('cottage_blue', 10)], set=7, gap=(4, 12), turn=.3, jit=.18),    # cottages, gable ends turned
        dict(ms=[('mk_h_barn', 15), ('woodpile', 7), ('icehut', 6)], set=10, gap=(6, 18), turn=.5, jit=.3),  # farm folk
        dict(ms=[('mk_h_modern', 12), ('mk_h_modern2', 10)], set=3, gap=(1, 4), turn=0, jit=.02),      # newer builds
    ]
    # rooftop line first: one builder's row of flat roofs, a wobbly line of its own
    s, lat, a = 26640, 55, .1
    put('mk_roofkick', s - 40, lat - 4, 10, a)
    prev = None
    while s < 28450:
        L = R.choice([44, 44, 36]); m = 'mk_chalettop' if L == 44 else 'mk_chalettop2'
        a += R.gauss(0, .1) - .004 * (lat - 40); a = max(-.5, min(.5, a))
        dp, _, _ = near_path(s, lat)
        if dp > 8 and free(s, lat, 16, 0):
            put(m, s, lat, 16, a + R.gauss(0, .06))
            if prev:
                gs, gl = (prev[0] + s) / 2, (prev[1] + lat) / 2
                gap = math.hypot(s - prev[0], lat - prev[1]) - (prev[2] + L) / 2
                if gap > 6: out.append(dict(type='obj', s=gs, lat=gl, m='mk_plank', rot=math.atan2(lat - prev[1], s - prev[0]), fl=20, oz0=14))
            prev = (s, lat, L)
        d = L / 2 + R.choice([8, 14, 22, 30]) + 22
        s += d * math.cos(a); lat += d * math.sin(a)
    # era 1: old houses round the cores, packed, facing whatever street is nearest
    for cs, cl in cores:
        put('mk_flag', cs, cl, 3, 0)
        for _ in range(70):
            r_ = R.uniform(18, 120); th = R.uniform(0, 2 * math.pi)
            s, lat = cs + r_ * math.cos(th), cl + r_ * math.sin(th) * .8
            m, rad = R.choice(OLD)
            d, _, ang = near_path(s, lat)
            if d < rad * .7 or d > 45: continue
            if free(s, lat, rad, 1): put(m, s, lat, rad, ang + math.pi / 2 + R.gauss(0, .07))
    # era 2: builders take stretches of street frontage
    for p in paths:
        pts = p['pts']; k = 0
        while k < len(pts) - 1:
            B = R.choice(BUILDERS); run = R.randint(8, 22); side = R.choice([-1, 1, 0])
            for j in range(k, min(len(pts) - 1, k + run)):
                (s0, l0), (s1, l1) = pts[j], pts[j + 1]; ang = math.atan2(l1 - l0, s1 - s0)
                for sd in ([-1, 1] if side == 0 else [side]):
                    if R.random() < .2: continue
                    m, rad = R.choice(B['ms'])
                    off = p['w'] / 2 + B['set'] + rad + R.uniform(0, B['gap'][1] * .3)
                    s, lat = s0 - sd * off * math.sin(ang), l0 + sd * off * math.cos(ang)
                    d, _, _ = near_path(s, lat)
                    if d < rad * .75: continue
                    rot = ang + math.pi / 2 + (math.pi / 2 if R.random() < B['turn'] else 0) + R.gauss(0, B['jit'])
                    if free(s, lat, rad, R.uniform(*B['gap'])): put(m, s, lat, rad, rot)
            k += run
    # era 3: back-lot infill (sheds, huts, woodpiles, a few trees and snowmen in yards)
    for _ in range(1600):
        s, lat = R.uniform(S0, S1), R.uniform(-HW, HW)
        d, _, ang = near_path(s, lat)
        if d < 12 or d > 95: continue
        m, rad = R.choice([('icehut', 6), ('woodpile', 7), ('snowspruce1', 6), ('snowspruce2', 7), ('mk_h_modern2', 10), ('cottage_blue', 10), ('snowman', 3)])
        if free(s, lat, rad, 2): put(m, s, lat, rad, ang + math.pi / 2 + R.gauss(0, .5))
    # trail signs at junction-ish points
    for p in paths[3:]:
        s, lat = p['pts'][0]; out.append(dict(type='obj', s=s + 8, lat=lat + 14, m='prop_trailsign'))
    return out, [dict(pts=[[round(a, 1), round(b, 1)] for a, b in p['pts']], w=p['w']) for p in paths]
if __name__ == '__main__':
    o, P = grow(); print(len(o), 'objects', len(P), 'paths', [len(p['pts']) for p in P])
