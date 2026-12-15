#!/usr/bin/env python3
# Course markup sheet: a course map poster (tools/course-map.js) with a lettered grid, room names and feature tags laid
# over it, so Matt can play a course and send back every change at once ("C4: move this rail left", or drawn on).
#   node tools/course-map.js --lab coast --out build/maps     # poster + lab_coast.layout.json
#   node tools/pl.js list lab:coast --json > build/maps/lab_coast.list.json
#   python3 tools/course-markup.py build/maps/lab_coast [--row 600] [--scale 1.5] [--out f.png]
# Grid: one letter per poster column (A, B, ...), rows numbered down each column every --row units of s, so a cell is
# named like a chess square (B7). Tags: red K1-K4 kickers, lemon R rails, blue W holes/water, violet D drops,
# green CP checkpoints; room names on a band at each room's door.
import json, sys, argparse
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('base'); ap.add_argument('--row', type=float, default=600); ap.add_argument('--scale', type=float, default=1.5)
ap.add_argument('--out')
a = ap.parse_args()
L = json.load(open(a.base + '.layout.json')); T = json.load(open(a.base + '.list.json'))['T']
im = Image.open(a.base + '.png').convert('RGB')
S = a.scale
im = im.resize((int(im.width * S), int(im.height * S)), Image.NEAREST)
TOPX = 100  # room for the legend band
out = Image.new('RGB', (im.width, im.height + TOPX), (20, 20, 30)); out.paste(im, (0, TOPX))
d = ImageDraw.Draw(out, 'RGBA')
def font(sz, bold=True):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''), sz)
    except OSError: return ImageFont.load_default()
F, Fs, Fl = font(int(13 * S)), font(int(9 * S)), font(int(16 * S))
K, colS, ncol = L['K'], L['colS'], L['ncol']
def xy(s, lat):
    c = min(ncol - 1, int(s // colS))
    x = L['X0'] + c * (L['colW'] + L['GAP']) + (L['LW'] - lat) / K
    y = L['TOP'] + (s - c * colS) / K
    return x * S, y * S + TOPX, c
def col_x(c): return (L['X0'] + c * (L['colW'] + L['GAP'])) * S
W = L['colW'] * S
# grid
nrow = int(colS // a.row) + 1
for c in range(ncol):
    x0 = col_x(c)
    d.text((x0 + W / 2, TOPX - 2), chr(65 + c), font=font(int(22 * S)), fill=(255, 216, 74), anchor='md')
    for r in range(nrow):
        s0 = c * colS + r * a.row
        if s0 >= L['len']: break
        y = (L['TOP'] + r * a.row / K) * S + TOPX
        d.line([(x0, y), (x0 + W, y)], fill=(20, 20, 40, 110), width=max(1, int(S)))
        lab = '%s%d' % (chr(65 + c), r + 1)
        d.rectangle([x0 + 2, y + 2, x0 + 2 + 14 * S * len(lab) / 2 + 6, y + 15 * S], fill=(20, 20, 40, 170))
        d.text((x0 + 5, y + 2), lab, font=F, fill=(255, 255, 255))
# rooms: a band at each door with the name
for t in T:
    if t['type'] != 'room' or t['id'] == 'link': continue
    x, y, c = xy(t['s'], 0); x0 = col_x(c)
    d.line([(x0, y), (x0 + W, y)], fill=(255, 216, 74, 230), width=int(3 * S))
    tw = d.textlength(t['id'].upper(), font=Fl)
    d.rectangle([x0 + W - tw - 14, y, x0 + W - 2, y + 22 * S], fill=(255, 216, 74, 235))
    d.text((x0 + W - tw - 8, y + 2), t['id'].upper(), font=Fl, fill=(26, 22, 38))
# features
COL = {'kick': (255, 60, 70), 'rail': (255, 216, 74), 'crack': (60, 170, 255), 'drop': (180, 120, 255), 'gate': (90, 230, 120)}
for t in T:
    k = t['type']
    if k not in COL: continue
    x, y, c = xy(t['s'], t.get('lat') or 0)
    if k == 'kick': lab = 'K' + str(t.get('size', '') or (t.get('tok', '')[1:2] if t.get('tok') else ''))
    elif k == 'rail': lab = 'R'
    elif k == 'crack': lab = 'W'
    elif k == 'drop': lab = 'D'
    else: lab = 'CP'
    if k == 'gate':
        d.line([(col_x(c), y), (col_x(c) + W, y)], fill=COL[k] + (200,), width=int(2 * S)); d.text((col_x(c) + W - 30 * S, y - 13 * S), 'CP', font=Fs, fill=COL[k]); continue
    r = 8 * S
    d.ellipse([x - r, y - r, x + r, y + r], fill=COL[k] + (225,), outline=(20, 20, 30), width=max(1, int(S)))
    d.text((x, y), lab[:2], font=font(int(8 * S)), fill=(20, 20, 30), anchor='mm')
# legend
d.text((10, 8), '%s: markup map (grid cell = column letter + row, every %d units)' % (L['name'], a.row), font=Fl, fill=(255, 255, 255))
x = 10; y = 36
for k, lab in (('kick', 'K kicker'), ('rail', 'R rail start'), ('crack', 'W hole / water'), ('drop', 'D drop'), ('gate', 'CP checkpoint')):
    d.ellipse([x, y, x + 14 * S, y + 14 * S], fill=COL[k]); d.text((x + 18 * S, y), lab, font=F, fill=(230, 230, 240)); x += 160 * S
d.text((x, y), 'Read each column top to bottom, columns left to right. Downhill is down.', font=F, fill=(200, 200, 215))
o = a.out or a.base + '_markup.png'
out.save(o); print(o, out.size)
