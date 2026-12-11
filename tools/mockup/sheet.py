import json,sys
from PIL import Image,ImageDraw,ImageFont
shots=json.load(open('shots.json'))
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
def sheet(prefix,title,captions,out):
    names=[s['name'][:-6] for s in shots if s['name'].startswith(prefix) and s['name'].endswith('_after')]
    S=2; tw,th=236*S,509*S
    W=len(names)*(tw*2+30)+40; H=th+170
    im=Image.new('RGB',(W,H),(27,32,48)); d=ImageDraw.Draw(im)
    d.text((20,14),title,font=F,fill='white')
    for i,n in enumerate(names):
        x=20+i*(tw*2+30)
        for j,k in enumerate(['before','after']):
            a=Image.open(f'out/{n}_{k}.png').resize((tw,th),Image.NEAREST)
            im.paste(a,(x+j*(tw+6),70))
            d.text((x+j*(tw+6)+6,76),'NOW' if k=='before' else 'PROPOSED',font=F,fill=(255,63,108) if k=='after' else (200,200,200),stroke_width=3,stroke_fill=(20,20,30))
        d.text((x,48),captions[i][0],font=F,fill=(255,210,90))
        y=70+th+10
        for line in captions[i][1:]: d.text((x,y),line,font=f,fill=(200,208,224)); y+=22
    im.save(out); print(out,im.size)
sheet('first','First Tracks: opening morning (portrait phone view, in-engine mock-up)',[
 ['1. Summit Park: First Chair Box Line','corduroy, park flags and banks at a 220 u width,','lift line along the edge, park arch banner'],
 ['2. Snowmaking Woods: The Cannon Line','200 u neck, tree wall, snowmaking pipe run,','tank, pump hut, two snow guns at the K3'],
 ['3. Base Village: the village maze','560 u wide: terraces of chalets as islands,','braided lanes, footbridge, road, rooftop box'],
 ['4. Base Village: Rooftop Gap','lanes rejoin into a 220 u chute between chalets,','K3 over the plaza to the base station']],'/tmp/mock/first_mock.png')
sheet('glass','Glasswing Ridge: last light on the ridge (portrait, in-engine mock-up)',[
 ['1. Crest & Cornice: Crest Leap','first glass-wing pair at the K3, sastrugi,','rock teeth left, cornice right, gold light'],
 ['2. Pylon Icefall','blue sheet ice with cracks, serac walls,','210 u neck, rose light'],
 ['3. Glass Pipe','glowing glass ice, serac lips,','lilac light'],
 ['4. Wingspan','giant wing pair at the K4, smaller wings','lead in, violet dusk']],'/tmp/mock/glass_mock.png')
sheet('couloir','Neon Couloir: night shift (portrait, in-engine mock-up)',[
 ['1. Lantern Switchbacks','lantern strings across the berms,','amber pools, tree walls'],
 ['2. The Trident','three lanes, each lit its own colour,','light gantries overhead'],
 ['3. Mill Row','a log-yard trick park: trunks everywhere,','sheds and mill houses in the run, sodium lights'],
 ['4. Into the Lights','the town glows below the K4,','neon signs and houses either side']],'/tmp/mock/couloir_mock.png')
