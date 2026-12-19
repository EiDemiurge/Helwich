"""Round 9 figures. A mask is drawn flat and symmetrical, then bent over a dome and turned, so every one sits at the same oblique angle."""
import math,re
CARD='#130c1a'; CREAM='#f6e3bb'; LILAC='#a58ac0'; INK='#130c1a'
HUE=dict(red='#a0625f',blue='#66749f',green='#6d917b')
ESS=dict(P=dict(l='red',r='blue',sh='#7a2fae',lit='#f0cfff',rim='#b162e6'),C=dict(l='green',r='blue',sh='#1b8396',lit='#d2fbff',rim='#48c4d4'),Y=dict(l='red',r='green',sh='#b0950f',lit='#fff8b0',rim='#e2cc2c'))
def samp(d,n=14):
    t=re.findall(r'[MLQCZ]|-?\d*\.?\d+',d); o=[];i=0;c=None;cmd=None
    while i<len(t):
        if t[i] in 'MLQCZ': cmd=t[i]; i+=1
        if cmd=='Z': continue
        k={'M':1,'L':1,'Q':2,'C':3}[cmd]; P=[(float(t[i+2*j]),float(t[i+2*j+1])) for j in range(k)]; i+=2*k
        if cmd=='M': o.append(P[0]); cmd='L'
        else:
            q=[o[-1]]+P; m=4 if k==1 else n
            for s in range(1,m+1):
                u=s/m; w=q
                while len(w)>1: w=[((1-u)*a[0]+u*b[0],(1-u)*a[1]+u*b[1]) for a,b in zip(w,w[1:])]
                o.append(w[0])
    return o
fl=lambda P: [(-x,y) for x,y in P]
poly=lambda P,z=True: 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in P)+('Z' if z else '')
class Turn:
    def __init__(s,yaw=27,roll=-9,W=52,D=40,nose=None,cx=0,cy=0,k=1,pitch=6): s.y,s.r,s.p=[math.radians(a) for a in (yaw,roll,pitch)]; s.W,s.D,s.n,s.cx,s.cy,s.k=W,D,nose or (lambda x,y:0),cx,cy,k
    def pt(s,p,z=None):
        x,y=p; h=s.D*math.sqrt(max(0,1-min(1,(x/s.W)**2*.96)))+s.n(x,y) if z is None else z
        X=x*math.cos(s.y)-(h-s.D*.5)*math.sin(s.y); Y=y-(h-s.D*.5)*math.sin(s.p); return (s.cx+s.k*(X*math.cos(s.r)-Y*math.sin(s.r)),s.cy+s.k*(X*math.sin(s.r)+Y*math.cos(s.r)))
    def fill(s,P,f,z=None,ex=''): return f'<path d="{poly([s.pt(q,z) for q in P])}" fill="{f}" {ex}/>'
    def line(s,P,c=INK,w=3,z=None,ex=''): return f'<path d="{poly([s.pt(q,z) for q in P],False)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {ex}/>'
    def both(s,d,f,z=None): P=samp(d); return s.fill(P,f,z)+s.fill(fl(P),f,z)
    def bothl(s,d,c=INK,w=3,z=None): P=samp(d); return s.line(P,c,w,z)+s.line(fl(P),c,w,z)
    def face(s,half,l,r,w=8):
        R=samp(half); mid=[(0,R[0][1]+(R[-1][1]-R[0][1])*i/24) for i in range(25)]; whole=R+fl(R)[::-1]
        return s.fill(whole,CARD,None,f'stroke="{CARD}" stroke-width="{w}" stroke-linejoin="round"')+s.fill(whole,r)+s.fill(fl(R)+mid[::-1],l)
def blades(n,r0,r1,a0,a1,skew=0,jit=0,cy=0,wob=None):
    o=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n; o.append((r0*math.cos(math.radians(a)),cy+r0*math.sin(math.radians(a))))
        if i<n: b=a0+(a1-a0)*(i+.5)/n+skew; R=r1*(1+(jit*(1 if i%2 else -1)))*(wob(i/(n-1)) if wob else 1); o.append((R*math.cos(math.radians(b)),cy+R*math.sin(math.radians(b))))
    return o
def horn(pts,w0,w1):
    n=len(pts);L=[];R=[]
    for i,(x,y) in enumerate(pts):
        a=pts[max(0,i-1)];b=pts[min(n-1,i+1)];t=math.atan2(b[1]-a[1],b[0]-a[0]);w=(w0+(w1-w0)*i/(n-1))/2; L.append((x-math.sin(t)*w,y+math.cos(t)*w));R.append((x+math.sin(t)*w,y-math.cos(t)*w))
    return L+R[::-1]
# ---------- Dark Lion
LF='M0 -54C16 -58 36 -56 46 -44C54 -32 52 -12 47 2C44 14 40 22 39 34C38 46 28 58 14 62L0 64'
EAR='M26 -44C30 -66 50 -72 60 -60C66 -48 60 -34 48 -28Z'
def lion(v,e):
    c=ESS[e]; l,r=HUE[c['l']],HUE[c['r']]; T=Turn(nose=lambda x,y:(13*math.exp(-(x/13)**2)*(1 if -8<y<40 else math.exp(-((y-16)/30)**2))),cy=6,cx=4); g=''
    if v==1: # a mane of blades, all leaning one way
        m=blades(9,60,104,-246,66,13,.05,cy=-2); g+=T.fill(m,CARD,-4,f'stroke="{CARD}" stroke-width="9" stroke-linejoin="round"')+T.fill(blades(9,56,92,-246,66,13,.05,cy=-2),c['sh'],-4)
    if v==2: # the mane stands up as a crown
        m=samp('M-50 20C-74 -6 -72 -40 -62 -62L-44 -44L-40 -90L-20 -56L0 -104L20 -56L40 -90L44 -44L62 -62C72 -40 74 -6 50 20'); g+=T.fill(m,CARD,0,f'stroke="{CARD}" stroke-width="7" stroke-linejoin="round"')+T.fill([(x*.86,y*.86-4) for x,y in m],c['sh'],0)
    if v==3: # one dark collar, nothing else
        g+=T.fill(samp('M0 -82C56 -84 88 -44 80 6C76 44 46 74 20 92L0 78L-20 92C-46 74 -76 44 -80 6C-88 -44 -56 -84 0 -82'),CARD,-8)+T.bothl('M14 -74C50 -72 74 -40 68 4C64 34 46 58 26 76',c['rim'],6,-8)
    if v!=1: g+=T.both(EAR,CARD,10)+T.both('M33 -46C36 -58 47 -62 54 -56C57 -49 54 -40 47 -35Z',c['sh'],10)
    g+=T.face(LF,l,r)
    g+=T.both('M0 -34L12 -22L47 -34L46 -20L38 -10L15 -5L8 12L0 12',c['sh'])+T.fill(samp('M47 2C44 14 40 22 39 34C38 46 28 58 14 62L0 64C16 56 26 46 27 32C28 18 38 10 47 2'),c['sh'])
    g+=T.both('M13 -15L40 -25L35 -13L19 -8',INK)+T.both('M19 -14L36 -20L31 -14L22 -11',c['lit'])
    g+=T.both('M0 17L17 13L13 24L0 33',INK)+T.bothl('M0 32L0 41C10 41 20 43 27 51',INK,4)+T.both('M11 42L20 44L14 56',CREAM if v!=3 else INK)
    if v==2: g+=T.line([(0,-50),(0,-36)],INK,4.5)
    return g
# ---------- Drowned Huorn
HF='M0 -60C16 -64 34 -56 39 -42C46 -28 42 -8 39 4C36 20 31 30 31 44L29 74L20 54L12 88L5 62L0 80'
def branch(T,P,w0,w1,c,z=0): return T.fill(horn(P,w0+7,w1+6),CARD,z)+T.fill(horn(P,w0,w1),c,z)
def huorn(v,e):
    c=ESS[e]; l,r=HUE[c['l']],HUE[c['r']]; T=Turn(yaw=26,W=48,D=38,nose=lambda x,y:8*math.exp(-(x/8)**2)*math.exp(-((y+4)/26)**2),cy=10 if v!=2 else 4,cx=4); g=''
    b=lambda *q: [(x,y) for x,y in samp('M'+' '.join(map(str,q[0]))+'Q'+' '.join(f'{x} {y}' for x,y in q[1:]))]
    if v==1: # antlers of drowned wood
        for s in (1,-1):
            f=lambda P:[(s*x,y) for x,y in P]
            g+=branch(T,f(b((34,-66),(40,-82),(30,-100))),10,3,c['sh'])+branch(T,f(b((46,-76),(64,-74),(78,-86))),10,3,c['sh'])+branch(T,f(b((16,-50),(32,-66),(58,-102))),20,5,c['sh'])
    if v==2: # a hollow trunk stands round the face
        tr=samp('M0 -74L10 -92L20 -78L34 -98L40 -70C58 -50 58 -8 50 20C48 44 52 60 60 82L38 70L26 92L12 78L0 92'); tr=tr+fl(tr)[::-1]; g+=T.fill(tr,CARD,4,f'stroke="{CARD}" stroke-width="5" stroke-linejoin="round"')+T.bothl('M42 -52C48 -24 44 8 42 34C42 48 44 56 48 66',c['rim'],6,4)
    if v==3: # one branch left, weed on the other side
        g+=branch(T,b((38,-76),(54,-74),(64,-92)),8,2,c['sh'])+branch(T,b((10,-50),(26,-74),(40,-102)),18,4,c['sh'])+branch(T,b((-12,-52),(-20,-62),(-22,-72)),13,9,c['sh'])
        for x,y in ((-40,52),(-50,30),(44,64)): g+=T.line(samp(f'M{x*.7} -30Q{x*1.2} {y*.3} {x} {y}'),CARD,12,-6)+T.line(samp(f'M{x*.7} -30Q{x*1.2} {y*.3} {x} {y}'),c['rim'],5,-6)
    g+=T.face(HF,l,r)
    g+=T.fill(samp('M39 4C36 20 31 30 31 44L29 74L20 54C25 38 24 22 30 8C34 -4 41 -18 42 -28C45 -18 42 -6 39 4'),c['sh'])
    g+=T.both('M11 -14L33 -8L28 12L22 46L17 14Z',c['sh'])
    g+=T.both('M5 -26C14 -33 30 -28 38 -8C28 -2 12 -6 5 -26',INK)+T.both('M13 -20C20 -23 28 -18 31 -10C24 -8 17 -11 13 -20',c['lit'])
    g+=T.both('M0 22C7 22 9 30 7 44C5 52 2 52 0 52',INK)+T.bothl('M11 -56C10 -48 14 -44 13 -38',INK,4.5)
    if v==3: g+=T.line([(-6,-62),(-2,-44),(-9,-30),(-5,-8)],c['lit'],3)
    return g
# ---------- Crow-Fiend
CF='M0 -54C18 -58 40 -52 46 -36C50 -20 40 -6 28 4C19 12 14 32 8 50C5 60 3 68 0 74'
def crow(v,e):
    c=ESS[e]; l,r=HUE[c['l']],HUE[c['r']]; T=Turn(yaw=30,W=48,D=36,roll=-6,nose=lambda x,y:(max(0,y+14)*.62*(1 if abs(x)<30 else .5)),cy=4,cx=14); g=''
    if v==1: # feathers thrown back
        m=blades(5,42,112,-150,2,12,.03,cy=-12,wob=lambda u:.74+.3*u); g+=T.fill(m,CARD,-16,f'stroke="{CARD}" stroke-width="6" stroke-linejoin="round"')+T.fill([(x*.84,y*.84-5) for x,y in m],c['sh'],-16)
    if v==2: # two tufts, like horns
        g+=T.both('M6 -44C22 -60 30 -84 26 -108C54 -92 70 -58 54 -20',CARD,-8)+T.both('M18 -46C30 -62 36 -80 34 -94C52 -78 60 -54 50 -32',c['sh'],-8)
    if v==3: # a hood with a blade in it
        h=samp('M0 -100C30 -84 60 -50 60 -10C60 26 52 52 58 84C40 78 20 80 0 70'); g+=T.fill(h+fl(h)[::-1],CARD,-10)+T.bothl('M14 -82C36 -62 49 -36 48 -8C48 24 42 46 45 68',c['rim'],6,-10)
    g+=T.face(CF,l,r)
    g+=T.both('M0 -30L12 -24L44 -38L44 -24L36 -10L18 -4L9 8L0 4',c['sh'])+T.fill(samp('M28 4C19 12 14 32 8 50C5 60 3 68 0 74C3 54 5 32 12 14C16 8 22 6 28 4'),c['sh'])
    g+=T.both('M14 -18C18 -27 34 -29 38 -24C38 -12 24 -6 14 -18',INK)+''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{4.8 if s>0 else 3.9}" fill="{c["lit"]}"/>' for s in (1,-1) for x,y in [T.pt((s*27,-18))])
    g+=T.bothl('M17 4C11 22 8 40 4 60',INK,3)+T.both('M5 14L8 13L7 21',INK)
    return g
KIN=dict(P=('Dark Lion',lion,{1:'Mane',2:'Crown',3:'Collar'}),C=('Drowned Huorn',huorn,{1:'Antlers',2:'Hollow trunk',3:'One branch'}),Y=('Crow-Fiend',crow,{1:'Feathers',2:'Tufts',3:'Hood'}))
def fit(g,r=95):
    P=[(float(a),float(b)) for d in re.findall(r' d="([^"]*)"',g) for a,b in re.findall(r'(-?[\d.]+) (-?[\d.]+)',d)]; X=[a for a,_ in P];Y=[b for _,b in P]; k=2*r/max(max(X)-min(X),max(Y)-min(Y))
    return f'<g transform="scale({k:.3f}) translate({-(max(X)+min(X))/2:.1f} {-(max(Y)+min(Y))/2:.1f})">{g}</g>'
def daimon(e,v): return fit(KIN[e][1](v,e))
svg=lambda g,size,box=100: f'<svg viewBox="{-box} {-box} {2*box} {2*box}" width="{size}" height="{size}" aria-hidden="true">{g}</svg>'
if __name__=='__main__':
    import sys; sys.path.insert(0,'/home/claude/b'); from shot import shot
    h='<body style="margin:0;background:#1a1222">'; i=0
    for j,e in enumerate('PCY'):
        for v in (1,2,3):
            x=10+(v-1)*500; y=10+j*300; h+=f'<div style="position:absolute;left:{x}px;top:{y}px">{svg(daimon(e,v),290)}</div><div style="position:absolute;left:{x+300}px;top:{y+60}px;display:flex;gap:12px;align-items:center;background:#3a3540;padding:8px">{svg(daimon(e,v),84)}{svg(daimon(e,v),54)}{svg(daimon(e,v),28)}</div>'
    shot(h,'/home/claude/d/m9.png',1510,910)
