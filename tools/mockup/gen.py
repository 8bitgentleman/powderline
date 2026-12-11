import json, random, math
R=random.Random(7)
TREES=['snowspruce0','snowspruce1','snowspruce2','snowpine']
ROCKS=['snowrock0','snowrock1','snowrock2']
first_rooms=[
 dict(s0=0,col='#eef4fb',tint=.5,pat='cord',offPat='powder',offTint=.15),
 dict(s0=3300,col='#e6edf5',tint=.5,pat='half'),
 dict(s0=8400,col='#dde8f2',tint=.55,pat='powder',offTint=.3),
 dict(s0=12700,col='#fbfcff',tint=.3,pat='powder'),
 dict(s0=15900,col='#f2f5fa',tint=.3,pat='powder'),
 dict(s0=18270,col='#e4ecf6',tint=.5,pat='race'),
 dict(s0=21130,col='#d8e8f2',tint=.5,pat='cord',creeks=[23310,24400]),
 dict(s0=26300,col='#f0e8e0',tint=.5,pat='plaza',offPat='plaza',offTint=.6),
]
glass_rooms=[
 dict(s0=0,col='#f6eaf0',tint=.5,pat='sastrugi',amb='#ffe6dc'),
 dict(s0=4500,col='#f0e0ea',tint=.5,pat='sastrugi',amb='#ffd8d4'),
 dict(s0=7800,col='#c8dce6',tint=.6,pat='ice',amb='#f8b8b0'),
 dict(s0=14500,col='#e8bca8',tint=.5,pat='cord',amb='#f0b0b0',light='#ffb060',lightStep=390,lightA=.6),
 dict(s0=22400,col='#d8b0b8',tint=.5,pat='sastrugi',amb='#e0a8c0'),
 dict(s0=30200,col='#a8c8e8',tint=.6,pat='glass',amb='#c8a8d8'),
 dict(s0=36500,col='#c0b0e0',tint=.55,pat='powder',amb='#b8a0e0'),
]
coul_rooms=[
 dict(s0=0,col='#9aa6cc',tint=.3,pat='cord',light='#ffa040',lightStep=260,lightA=.85),
 dict(s0=6600,col='#8090b8',tint=.3,pat='cord',light='#ffc070',lightStep=520),
 dict(s0=12500,col='#c4cce6',tint=.4,pat='ice',light='#f4f8ff',lightStep=260,lightA=1,lightSize=1.3),
 dict(s0=18200,col='#7690b0',tint=.4,pat='ice',light='#40e0c8',lightStep=520),
 dict(s0=23600,col='#8a86b8',tint=.3,pat='cord',light=['#ff3fa4','#ffb347','#9a6bff'],lightStep=260,lightLats=[-0.62,0,0.62],lightA=.9),
 dict(s0=29100,col='#a49aac',tint=.35,pat='sawdust',light='#ff9a30',lightStep=260,lightA=.9),
 dict(s0=39000,col='#5a6c96',tint=.4,pat='ice',light='#60c8ff',lightStep=780,lightA=.5),
 dict(s0=47980,col='#a090c8',tint=.3,pat='cord',light=['#ff3fa4','#9a6bff','#ffb347'],lightStep=130,lightLats=[-0.9,0.9],lightA=.9),
]
shots=[]
def pair(name,course,s,rooms,**kw):
    shots.append(dict(name=name+'_before',course=course,s=s))
    shots.append(dict(name=name+'_after',course=course,s=s,after=True,rooms=rooms,**kw))
# ---- First Tracks ----
pair('first_1_summit_park','first',1150,first_rooms,
 replace=[['w250 g0.18','w220 g0.18'],['Plift@-165:5','Plift@-122:5'],['g0.24 R700@-30,0,30^b','g0.24 h R700@-30,0,30^b']],
 clear=[[0,3400]],
 extra=[dict(type='row',s0=200,s1=3300,step=46,lats=['L','R'],m=['mk_flag'],d=6),
        dict(type='row',s0=230,s1=3300,step=46,lats=['L','R'],m=['mk_snowbank'],d=14),
        dict(type='wall',s0=200,s1=3300,m=TREES,d0=40,rows=2,gap=14,skip=.35),
        dict(type='obj',s=1500,lat=150,m='icehut'),dict(type='clump',s=2100,lat=165,n=6,r=26,m=TREES)])
pair('first_2_cannon_line','first',11600,first_rooms,
 replace=[['o8 s300 w250 s250 K3','o8 s300 w200 s250 Ppipe@-88:1 Ppipe@88:1 K3']],
 clear=[[10200,12700]],
 extra=[dict(type='wall',s0=10200,s1=12900,m=TREES,d0=2,rows=4,gap=8,rowGap=12,skip=.08),
        dict(type='row',s0=10300,s1=12700,step=34,lats=['L'],m=['prop_snowpipe'],d=2),
        dict(type='obj',s=11420,lat=-128,m='prop_watertank'),dict(type='obj',s=11900,lat=125,m='prop_pumphut'),
        dict(type='obj',s=11760,lat=-104,m='prop_snowgun'),dict(type='obj',s=11760,lat=104,m='prop_snowgun',rot=3.14)])
VREP=[['D20 s300 l22:900 s200','D20 s300 w560 l22:900 s200 Proad@0:500'],['g0.32 r30:900 s500 K2 s800 V800','g0.32 r30:900 s300 Pbridge@0:500 s400 Pcarpet@-170:2 s200 K2@70 s800 w220 V800']]
village=[]
# street grid: each row has blocks of houses with 2-3 lanes between; lanes shift row to row so paths loop
rowsL=[[(-230,-120),(-40,60),(140,230)],[(-230,-150),(-70,20),(100,230)],[(-230,-90),(10,90),(170,230)],[(-230,-170),(-100,-10),(70,160)],[(-230,-120),(-40,60),(140,230)],[(-230,-60),(30,230)],[(-230,-140),(-60,40),(120,230)]]
for k,row in enumerate(rowsL):
    sc=26650+k*170
    for (a0,a1) in row:
        n=max(1,int((a1-a0)/30))
        for j in range(n):
            lat=a0+15+j*30
            for i in range(2):
                village.append(dict(type='obj',s=sc+i*28,lat=lat,m=R.choice(['cottage_snow','cottage_blue','cottage_snow']),rot=1.5708))
    village.append(dict(type='clump',s=sc+85,lat=R.uniform(-180,180),n=3,r=12,m=['snowman','woodpile','snowspruce1','prop_trailsign']))
village+= [dict(type='row',s0=26400,s1=30800,step=48,lats=['L','R'],m=['cottage_snow','cottage_blue'],d=22,rot=1.5708),
           dict(type='row',s0=26420,s1=30800,step=96,lats=['L','R'],m=['mk_flag'],d=4)]
pair('first_3_village_maze','first',27150,first_rooms,replace=VREP,clear=[[26000,31200]],extra=village)
pair('first_4_rooftop_gap','first',29260,first_rooms,replace=VREP,clear=[[26000,31200]],extra=village+[dict(type='obj',s=29900,lat=150,m='prop_liftstation')])
# ---- Glasswing ----
pair('glass_1_crest_leap','glass',300,glass_rooms,
 replace=[['M8:1400 K3','M8:1400 Pfin@0:150 K3']],
 clear=[[0,1600]],
 extra=[dict(type='obj',s=470,lat=-78,m='mk_wing'),dict(type='obj',s=460,lat=78,m='mk_wing',rot=3.14159),dict(type='obj',s=280,lat=-112,m='mk_wing'),dict(type='obj',s=270,lat=112,m='mk_wing',rot=3.14159),
        dict(type='row',s0=0,s1=1500,step=60,lats=['L','R'],m=['mk_flag'],d=4),
        dict(type='wall',s0=0,s1=1600,m=ROCKS,d0=6,rows=3,gap=10,skip=.2,sides=[-1]),
        dict(type='row',s0=0,s1=1600,step=20,lats=['R'],m=['mk_snowbank'],d=2)],
 flagA=0xff7ab0,flagB=0x7fd6e0)
pair('glass_2_pylon_icefall','glass',11600,glass_rooms,
 replace=[['s700 w260 s300 br30:650','s700 w260 s300 br30:650'],['K2@-30 s800 R140@0^k s450','K2@-30 w210 s800 R140@0^k s450']],
 clear=[[9000,14600]],
 extra=[dict(type='wall',s0=9000,s1=14400,m=['mk_serac','mk_serac','snowrock2'],d0=0,rows=3,gap=16,rowGap=18,skip=.25),
        dict(type='clump',s=11300,lat=-60,n=3,r=12,m=['mk_serac']),
        dict(type='row',s0=9100,s1=14400,step=420,lats=[-150],m=['prop_pylon'])])
pair('glass_3_glass_pipe','glass',32000,glass_rooms,
 clear=[[30000,36600]],
 extra=[dict(type='wall',s0=30200,s1=36400,m=['mk_serac','mk_serac','snowrock1'],d0=6,rows=2,gap=14,skip=.3),
        dict(type='row',s0=31220,s1=32600,step=140,lats=['L','R'],m=['mk_flag'],d=2)],
 flagA=0x7fd6e0,flagB=0xffffff)
pair('glass_4_wingspan','glass',37050,glass_rooms,
 replace=[['c Pstand@225 r20:1000 s300 K4','c Pstand@225 w250 r20:1000 s300 K4']],
 clear=[[36000,40400]],
 extra=[dict(type='obj',s=37290,lat=-132,m='mk_wingbig'),dict(type='obj',s=37270,lat=132,m='mk_wingbig',rot=3.14159),
        dict(type='row',s0=36300,s1=37200,step=110,lats=['L','R'],m=['mk_wing'],d=10)])
# ---- Couloir ----
pair('couloir_1_lantern_switchbacks','couloir',1500,coul_rooms,
 clear=[[0,6700]],
 extra=[dict(type='wall',s0=300,s1=6600,m=TREES,d0=2,rows=3,gap=10,skip=.15),
        dict(type='string',s=900),dict(type='string',s=1350),dict(type='string',s=1800),dict(type='string',s=2250),dict(type='string',s=2700)])
pair('couloir_2_trident','couloir',23950,coul_rooms,
 extra=[dict(type='gantry',s=24200,l0=-180,l1=-100),dict(type='gantry',s=24200,l0=-20,l1=20),dict(type='gantry',s=24200,l0=100,l1=180)],
 gantryCol=0xff3fa4)
pair('couloir_3_mill_row','couloir',30150,coul_rooms,
 replace=[['c w260 g0.32 Pstand@200 s200 Pfence@-50:3 s550 Pmill@-55:-1','c w340 g0.32 Pstand@200 s200 Pfence@-50:3 Plog@70 s250 Pmill@95:1 Plog@-110 s300 Pmill@-55:-1 Pflume@60:3']],
 clear=[[29000,39100]],
 extra=[dict(type='row',s0=29300,s1=38800,step=110,lats=['L','R'],m=['prop_sawmill','cottage_snow','cottage_blue','prop_sawmill'],d=30,rot=1.5708),
        dict(type='row',s0=29355,s1=38800,step=110,lats=['L','R'],m=['prop_logpile','woodpile','prop_logpile'],d=6),
        *[dict(type='clump',s=29300+k*95+R.uniform(-30,30),lat=R.uniform(-125,125),n=R.choice([1,1,2,3]),r=22,m=['prop_deadfall','prop_deadfall','prop_logpile']) for k in range(100)],
        *[dict(type='obj',s=29500+k*520+R.uniform(-60,60),lat=R.choice([-1,1])*R.uniform(20,80),m=R.choice(['prop_sawmill','cottage_snow','cottage_blue']),rot=R.uniform(0,6.28)) for k in range(18)],
        dict(type='clump',s=29900,lat=-128,n=5,r=18,m=['prop_logpile','woodpile']),
        dict(type='clump',s=30450,lat=130,n=5,r=18,m=['prop_logpile','woodpile']),
        dict(type='row',s0=29320,s1=38800,step=130,lats=['L','R'],m=['mk_floodmast'],d=2)])
pair('couloir_4_into_the_lights','couloir',47900,coul_rooms,
 clear=[[47000,52500]],
 extra=[dict(type='row',s0=48600,s1=52400,step=60,lats=[-260,260,-330,330],m=['mk_neonsign','cottage_snow','cottage_blue']),
        dict(type='row',s0=47600,s1=48300,step=50,lats=['L','R'],m=['mk_lanternpost'],d=4)],
 lightsAt=[dict(s=49200,lat=-150,c='#ff3fa4',r=160),dict(s=49200,lat=150,c='#9a6bff',r=160),dict(s=49600,lat=0,c='#ffb347',r=200)])
json.dump(shots,open('shots.json','w'))
print(len(shots))
