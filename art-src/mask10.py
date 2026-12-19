"""Round 10: Daimons after the painted references, as puppets. One drawing per Daimon, posed by a few numbers:
jaw 0..1 · lid 0 shut..1 wide · spread mane/antlers/feathers -1..1 · yaw, roll in degrees · bow (head down)"""
import math,re
from mask9 import samp,fl,poly,CARD,CREAM,INK,HUE,blades
from mask9 import Turn as T0
ESS=dict(P=dict(l='red',r='blue',sh='#7a2fae',dk='#34184a',lit='#f0cfff',rim='#b162e6'),C=dict(l='green',r='blue',sh='#1b8396',dk='#123c48',lit='#d2fbff',rim='#48c4d4'),Y=dict(l='red',r='green',sh='#b0950f',dk='#4b3f0c',lit='#fff8b0',rim='#e2cc2c'))
S=lambda d: samp(d,7)
sm=lambda a,b,x: (lambda u:u*u*(3-2*u))(max(0,min(1,(x-a)/(b-a))))
st=lambda w: f'stroke="{CARD}" stroke-width="{w}" stroke-linejoin="round"'
def leaf(x,y,a,L,w,droop=0):
    """a feather: from its root along angle a, bending down by droop"""
    c,s=math.cos(a),math.sin(a); tip=(x+L*c,y+L*s+droop*L); mid=(x+L*.5*c,y+L*.5*s+droop*L*.2); n=(-s,c)
    q=lambda p,k,r,t: ((1-t)**2*p[0]+2*t*(1-t)*k[0]+t*t*r[0],(1-t)**2*p[1]+2*t*(1-t)*k[1]+t*t*r[1])
    A=[q((x,y),(mid[0]+n[0]*w,mid[1]+n[1]*w),tip,i/4) for i in range(5)]; B=[q((x,y),(mid[0]-n[0]*w,mid[1]-n[1]*w),tip,i/4) for i in range(5)]; M=[q((x,y),mid,tip,i/4) for i in range(5)]
    return A+B[::-1],M+B[::-1]
def eye(T,P,d,lit,lid,side):
    """an almond hole with a light in it; the lid comes down from above"""
    P0=[(side*x,y) for x,y in S(d)]; g=T.fill(P0,INK); X=[x for x,_ in P0]; Y=[y for _,y in P0]; x0,x1,y0,y1=min(X),max(X),min(Y),max(Y)
    if lid<.08: i,o=min(P0,key=lambda q:abs(q[0])),max(P0,key=lambda q:abs(q[0])); return T.line(S(f'M{i[0]} {i[1]+3}Q{(x0+x1)/2} {y1+7} {o[0]} {o[1]+1}'),INK,5.5)
    cx,cy=(x0+x1)/2,(y0+y1)/2; L=[(cx+(x-cx)*.72,cy+(y-cy)*.66) for x,y in P0]; cut=y0+(y1-y0)*(1-lid)*.95; L=[(x,max(y,cut)) for x,y in L]
    return g+T.fill(L,lit)
# ============ Dark Lion: a pale mask in a mass of black feathers
UP='M0 -54C16 -58 36 -56 46 -44C54 -32 52 -12 48 2C46 12 43 20 40 27C34 37 22 41 12 39C6 38 3 35 0 34'
LO='M0 26L38 22C40 40 30 58 14 63L0 65'
def lion(P,v):
    c=ESS['P']; l,r=HUE[c['l']],HUE[c['r']]; bow=P.get('bow',0); T=T0(yaw=27+P.get('yaw',0),roll=-9+P.get('roll',0),pitch=10+bow,nose=lambda x,y:13*math.exp(-(x/13)**2)*(1 if -8<y<40 else math.exp(-((y-16)/30)**2)),cy=0,cx=0); j=P['jaw']; sp=P['spread']; g=''
    mx,my=(0,-4) if v==1 else (17,-15); T=T if v==1 else T0(yaw=36+P.get('yaw',0),roll=-12+P.get('roll',0),pitch=14+bow,nose=T.n)
    core=[(mx+(60+5*sp)*math.cos(i*.2856),my+(60+5*sp)*math.sin(i*.2856)) for i in range(22)]; g+=T.fill(core,CARD,-8,st(8))+T.fill(core,'#1d1029',-8)
    rows=((15,54,50,24),(13,47,42,22),(11,42,30,19)) if v==1 else ((15,58,62,27),(13,50,50,25),(11,44,36,21))
    for q,(n,r0,L,w) in enumerate(rows):
        for i in range(n):
            a=math.radians(-246+(312*(i+.5*(q%2))/(n-.5))); d=(.30 if v==1 else .42)*(1-sp*.5); R=r0+sp*4; F,H=leaf(mx+R*math.cos(a),my+R*math.sin(a),a+(.20 if v==1 else .12),L*(1+.22*sp)*(1+.10*(i%2)),w,d*abs(math.cos(a))); g+=T.fill(F,CARD,-6+q,st(5))+T.fill(F,('#2a163b','#3a1d54','#4a2569')[q],-6+q)+T.fill(H,('#51267a',c['sh'],c['rim'])[q] if i%3!=1 or q==1 else ('#2a163b','#3a1d54','#4a2569')[q],-6+q)
    if j>.04: # the open mouth, light in the throat
        dy=26*j; low=[(x*(1-.06*j),y+dy) for x,y in S(LO)]; g+=T.fill(low+fl(low)[::-1],CARD,None,st(8))+T.fill(low+fl(low)[::-1],r)+T.fill(fl(low)+[(0,low[-1][1]),(0,low[0][1])],l)
        m=S(f'M0 20L33 22L31 {34+dy}C24 {44+dy} 12 {46+dy} 0 {46+dy}'); g+=T.fill(m+fl(m)[::-1],INK)+T.fill([(math.cos(i*.5236)*13,36+dy*.62+math.sin(i*.5236)*dy*.34) for i in range(12)],c['sh'])+T.both(f'M13 {46+dy}L21 {44+dy}L18 {33+dy*.8}Z',CREAM)
    up=S(UP) if j>.04 else S('M0 -54C16 -58 36 -56 46 -44C54 -32 52 -12 48 2C45 14 41 22 40 34C39 46 29 58 14 63L0 65')
    mid=[(0,up[0][1]+(up[-1][1]-up[0][1])*i/20) for i in range(21)]; W=up+fl(up)[::-1]; g+=T.fill(W,CARD,None,st(8))+T.fill(W,r)+T.fill(fl(up)+mid[::-1],l)
    g+=T.both('M0 -30L12 -21L46 -26L45 -15L36 -7L16 -3L8 12L0 12',c['sh'])
    if j<=.04: g+=T.fill(S('M48 2C45 14 41 22 40 34C39 46 29 58 14 63L0 65C16 57 26 47 27 33C28 18 39 10 48 2'),c['sh'])
    else: g+=T.fill(S('M48 2C46 12 43 20 40 27C34 37 22 41 12 39C22 36 28 28 30 20C33 12 40 8 48 2'),c['sh'])
    e='M12 -13C20 -22 34 -23 41 -19C37 -8 22 -5 12 -13'; g+=eye(T,P,e,c['lit'],P['lid'],1)+eye(T,P,e,c['lit'],P['lid'],-1)
    g+=T.both('M0 15L18 12L14 23L0 33',INK)
    if j<=.04: g+=T.bothl('M0 32L0 41C10 42 21 41 29 46',INK,4)
    else: g+=T.both('M12 37L22 35L17 54',CREAM)
    if v==2: g+=T.line([(8,-54),(4,-42),(10,-33)],INK,4)+T.line([(-30,-2),(-24,8),(-29,18)],INK,3.5)
    for i,(x,L,w) in enumerate(((-26,20,15),(-2,27,17),(24,21,15))): # a few feathers fall over the brow
        F,H=leaf(x,-62,math.radians(100-i*9),L*(1 if v==1 else 1.2),w,0); g+=T.fill(F,CARD,22,st(4))+T.fill(F,'#3a1d54',22)+T.fill(H,c['sh'],22)
    return g
# ============ Huorn: slow, half asleep. Bark and antlers, or coral
def horn(Pt,w0,w1):
    n=len(Pt);L=[];R=[]
    for i,(x,y) in enumerate(Pt):
        a=Pt[max(0,i-1)];b=Pt[min(n-1,i+1)];t=math.atan2(b[1]-a[1],b[0]-a[0]);w=(w0+(w1-w0)*i/(n-1))/2; L.append((x-math.sin(t)*w,y+math.cos(t)*w));R.append((x+math.sin(t)*w,y-math.cos(t)*w))
    return L+R[::-1]
def huorn(P,v):
    c=ESS['C']; l,r=HUE[c['l']],HUE[c['r']]; j=P['jaw']; sp=P['spread']; D=lambda Q: [(x*(1-.10*j*sm(0,40,y)),y+26*j*sm(16,44,y)-3*j*sm(0,-40,y)) for x,y in Q]
    T=T0(yaw=24+P.get('yaw',0),roll=-7+P.get('roll',0),pitch=6+P.get('bow',0),W=58,D=38,nose=lambda x,y:10*math.exp(-(x/9)**2)*math.exp(-((y+2)/26)**2)); g=''
    both=lambda d,f,z=None: (lambda Q: T.fill(Q,f,z)+T.fill(fl(Q),f,z))(D(S(d)))
    swing=lambda Q,s: [(x*math.cos(s*sp*.16)-(y+46)*math.sin(s*sp*.16),(y+46)*math.cos(s*sp*.16)+x*math.sin(s*sp*.16)-46) for x,y in Q]
    if v==1:
        for s in (1,-1): # antlers as thick as arms, tines upward
            B=[('M20 -46C38 -54 52 -62 58 -80C60 -92 56 -102 48 -110',17,4),('M52 -66C66 -66 78 -72 84 -88',11,3),('M40 -56C38 -70 32 -82 24 -92',10,3),('M62 -70C76 -62 88 -60 97 -66',9,3)]
            for k,(d,a,b) in enumerate(B): Q=swing([(s*x,y) for x,y in S(d)],s); g+=T.fill(horn(Q,a+8,b+7),CARD,0)
            for k,(d,a,b) in enumerate(B): Q=swing([(s*x,y) for x,y in S(d)],s); g+=T.fill(horn(Q,a,b),c['sh'] if k else c['rim'],0)
        half='M0 -60C18 -63 36 -56 42 -42C47 -28 40 -14 43 2C46 20 54 36 62 58L48 52L44 76L32 60L24 90L13 68L0 92'
    else:
        for s in (1,-1): # fans of coral
            for k,(x,y,a,L,o) in enumerate(((34,6,.02,48,.52),(28,-34,-.60,66,.54),(10,-46,-1.22,62,.46))):
                a=a+sp*.10*(1 if k else -1); n=8; Z=lambda R,t: (s*(x+R*math.cos(a+o*t)),y+R*math.sin(a+o*t))
                out=[(s*x,y)]+[Z(L*(1+.10*(i%2)-.12*abs(i/n-1+.0)*0)*(1-.10*abs(2*i/n-1)),2*i/n-1) for i in range(n+1)]
                g+=T.fill(out,CARD,-4,st(8))+T.fill(out,(c['sh'],HUE['blue'],c['sh'])[k],-4)
                for i in range(1,n): q=Z(L*(.93 if i%2==0 else .80),2*i/n-1); g+=T.line([(s*(x+(q[0]*s-x)*.16),y+(q[1]-y)*.16),q],(c['rim'] if k!=1 else '#8493bd') if i%2==0 else ('#14697a' if k!=1 else '#4d5a85'),3.6 if i%2==0 else 2.6,-4)
        half='M0 -50L10 -60L19 -50L31 -55L35 -41L47 -36L43 -22L50 -8L42 4L44 20L36 30L38 48L28 52L27 70L15 64L9 80L0 72'
    H=D(S(half)); mid=[(0,H[0][1]+(H[-1][1]-H[0][1])*i/24) for i in range(25)]; W=H+fl(H)[::-1]; g+=T.fill(W,CARD,None,st(8))+T.fill(W,r)+T.fill(fl(H)+mid[::-1],l)
    if v==1:
        g+=T.fill(D(S('M43 2C46 20 54 36 62 58L48 52L44 76L32 60C36 40 32 24 36 8C38 -6 43 -18 45 -30C47 -18 42 -8 43 2')),c['sh'])
        g+=both('M12 -8L36 -3L33 16L27 46L20 16Z',c['sh'])
    else:
        g+=T.fill(D(S('M50 -8L42 4L44 20L36 30L38 48L28 52L27 70L15 64C24 48 24 34 30 22C34 8 42 0 50 -8')),c['sh'])+both('M12 -10L38 -2L32 14L24 24L19 8Z',c['sh'])
    # eyes that hang outward, heavy lids
    e='M6 -20C15 -29 32 -24 41 -4C30 3 12 -2 6 -20'; g+=eye(T,P,e,c['lit'],P['lid'],1)+eye(T,P,e,c['lit'],P['lid'],-1)
    if P['lid']<.85: g+=T.bothl('M5 -24C15 -33 33 -28 43 -8',INK,5)
    # the mouth: a knot that opens into a yawn
    if v==1:
        ry=5+25*j; rx=10+8*j; y0=34+15*j; O=[(rx*math.cos(i*math.pi/9),y0+ry*math.sin(i*math.pi/9)) for i in range(18)]; g+=T.fill(O,INK)
        if j>.3: g+=T.fill([(x*.5,y0+ry*.25+(y-y0)*.45) for x,y in O],c['sh'])
        g+=both('M1 10C12 15 22 26 25 46L17 40L12 52C10 38 6 26 1 22Z',c['rim'] if 0 else c['sh']) if j<.3 else T.bothl(f'M3 14C14 16 {22+6*j} 26 {25+5*j} {44+22*j}',c['sh'],7)
        g+=T.bothl('M12 -56C11 -48 15 -44 14 -38',INK,4.5)
    else:
        w=15+9*j; y0=36+3*j; y1=45+36*j
        if j<.1: g+=T.fill(S('M-19 43Q-9 33 0 34Q9 33 19 43Q9 41 0 43Q-9 41 -19 43Z'),INK)
        else:
            M=S(f'M{-w} {y0+5}Q{-w*.6} {y0-4} 0 {y0-4}Q{w*.6} {y0-4} {w} {y0+5}Q{w*1.02} {y1} {w*.45} {y1+6}L{-w*.45} {y1+6}Q{-w*1.02} {y1} {-w} {y0+5}'); g+=T.fill(M,INK)+T.fill([(x*.5,(y0+y1)/2+(y-(y0+y1)/2)*.42+5) for x,y in M],c['sh'])
            for i in range(-3,4): X=i*w/4.2; g+=T.line([(X,y0-2+abs(i)*1.2),(X*.96,y0+6+9*j)],CREAM,2.6)
        g+=T.bothl('M10 -46L14 -36',INK,4.5)
    return g
# ============ Crow-Fiend: a bird skull from the side, curious and greedy
def crow(P,v):
    c=ESS['Y']; l,r=HUE[c['l']],HUE[c['r']]; j=P['jaw']; sp=P['spread']; R=math.radians(P.get('roll',0)-4); ox,oy=26,10
    rot=lambda Q,a=0,px=16,py=14: [((x-px)*math.cos(a)-(y-py)*math.sin(a)+px,(x-px)*math.sin(a)+(y-py)*math.cos(a)+py) for x,y in Q]
    K=lambda Q: [((x-ox)*math.cos(R)-(y-oy)*math.sin(R)+ox+P.get('thrust',0),(x-ox)*math.sin(R)+(y-oy)*math.cos(R)+oy) for x,y in Q]
    f=lambda Q,c,ex='': f'<path d="{poly(K(Q))}" fill="{c}" {ex}/>'; ln=lambda Q,c=INK,w=4: f'<path d="{poly(K(Q),False)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    g=''
    if v==1: # nothing but bones: a neck of hooked vertebrae
        for i in range(9 if P.get('long') else 5):
            x,y=44+i*9-max(0,i-4)*7+sp*2,8+i*17+sp*i; s=1.05-.07*min(i,4); V=S(f'M{x-13*s} {y-5*s}Q{x-2*s} {y-11*s} {x+9*s} {y-7*s}Q{x+12*s} {y+3*s} {x+6*s} {y+8*s}Q{x-6*s} {y+10*s} {x-13*s} {y+4*s}Z'); H=[(x+5*s,y-7*s),(x+(30+6*sp)*s,y-(13+7*sp)*s),(x+10*s,y+3*s)]; g+=f(H,CARD,st(7))+f(V,CARD,st(7))+f(H,c['sh'])+f(V,r)+f([q for q in V if q[1]>y+1],c['sh'])
    else: # plumage and dead twigs
        for d,a,b in (('M20 -34C26 -56 22 -76 32 -100',13,4),('M25 -62C40 -66 48 -80 50 -96',10,3),('M38 -28C56 -46 76 -56 88 -80',13,4),('M62 -50C76 -50 90 -50 102 -60',10,3)): Q=rot(S(d),sp*.10,30,-30); g+=f(horn(Q,a+7,b+6),CARD)+f(horn(Q,a,b),'#9c8550')
        M=[(46+(34+3*sp)*math.cos(i*.35),18+(36+3*sp)*math.sin(i*.35)) for i in range(18)]; g+=f(M,CARD,st(8))+f(M,'#1c170a')
        for q,(n,L,w) in enumerate(((11,52,25),(9,42,23),(7,28,19))):
            for i in range(n):
                a=math.radians(-74+(190*(i+.5*(q%2))/(n-.5))-sp*6); F,H=leaf(44-q*4+(30-q*5)*math.cos(a),18+(31-q*4)*math.sin(a),a+.16,L*(1+.18*sp)*(1+.1*(i%2)),w,.12); g+=f(F,CARD,st(5))+f(F,('#2b240c','#4b3f0c','#655510')[q])+f(H,('#5c4d0e',c['sh'],c['rim'])[q] if i%3!=1 or q==1 else ('#2b240c','#4b3f0c','#655510')[q])
    a=-.44*j; LB=rot(S('M24 10L-18 13C-36 12 -52 14 -66 20C-54 28 -36 32 -14 31C4 30 20 27 32 17Z' if v==1 else 'M24 10L-18 14C-40 13 -62 15 -78 19C-62 27 -38 32 -14 31C4 30 20 27 32 17Z'),a); up=.09*j
    if j>.04: g+=f([(24,2),(4,8),(-8,11)]+rot([(-12,17),(8,20),(28,20)],a),INK,st(3))+f(rot([(-14,20),(2,17),(14,16),(2,23)],a*.55),c['sh'],st(3))
    g+=f(LB,CARD,st(8))+f(LB,r)+f(rot(S('M-66 20C-54 28 -36 32 -14 31L-14 22C-34 22 -50 21 -66 20' if v==1 else 'M-78 19C-62 27 -38 32 -14 31L-14 22C-40 22 -60 20 -78 19'),a),l)+f(rot(S('M-40 30C-20 35 6 33 30 20L24 14C10 24 -14 28 -40 30'),a),c['sh'])
    U=lambda Q: rot(Q,up)
    if v==1: A,B,Sd,Br,No='M-80 46C-92 28 -90 6 -72 -4C-58 -11 -46 -11 -34 -19C-20 -31 -4 -37 14 -37C40 -37 58 -27 59 -9C60 5 50 14 36 16L8 16C-6 16 -16 11 -28 9C-44 5 -56 9 -64 17C-70 24 -71 36 -80 46Z','M-80 46C-92 28 -90 6 -72 -4C-58 -11 -46 -11 -34 -19L-20 -8L-28 9C-44 5 -56 9 -64 17C-70 24 -71 36 -80 46Z','M59 -9C60 5 50 14 36 16L8 16C-6 16 -16 11 -28 9L-12 4C8 9 40 8 59 -9','M-72 -4C-58 -11 -46 -11 -34 -19C-20 -31 -4 -37 10 -37C-4 -28 -16 -18 -30 -10C-44 -4 -58 -2 -72 -4','M-60 0C-52 -7 -42 -8 -34 -5C-38 3 -50 5 -60 0'
    else: A,B,Sd,Br,No='M-96 17C-82 1 -64 -9 -46 -15C-36 -20 -28 -32 -12 -41C8 -50 34 -47 46 -33C58 -19 56 0 46 11C38 19 28 19 18 17L4 15C-12 12 -28 10 -44 11C-62 12 -78 16 -96 17Z','M-96 17C-82 1 -64 -9 -46 -15C-38 -19 -33 -25 -26 -32L-16 -10L-26 11C-34 10 -40 11 -44 11C-62 12 -78 16 -96 17Z','M55 -8C56 0 52 6 46 11C38 19 28 19 18 17L4 15C-6 13 -16 12 -26 11L-10 4C10 10 38 10 55 -8','M-46 -15C-36 -20 -28 -32 -12 -41C-2 -46 10 -47 20 -46C4 -38 -8 -26 -20 -17C-28 -12 -38 -12 -46 -15','M-56 -3C-48 -10 -38 -11 -31 -8C-36 0 -46 2 -56 -3'
    g+=f(U(S(A)),CARD,st(8))+f(U(S(A)),r)+f(U(S(B)),l)+f(U(S(Sd)),c['sh'])+f(U(S(Br)),c['sh'])+f(U(S(No)),INK)
    g+=f(U(S('M38 -12C46 -16 52 -10 50 -2C44 4 36 4 33 -2Z')),INK)+(ln(U([(22,-37),(18,-31),(25,-27)]),INK,3.5) if v==1 else '')
    ex,ey,er=(9,-12,18) if v==1 else (8,-17,17); O=[(ex+er*math.cos(i*math.pi/9),ey+er*.95*math.sin(i*math.pi/9)) for i in range(18)]; g+=f(U(O),INK)
    lid=P['lid']; q=5+5.5*max(0,lid-.4)
    if lid<.08: g+=ln(U(S(f'M{ex-10} {ey+1}Q{ex} {ey+9} {ex+10} {ey+1}')),c['lit'],4)
    else: O=[(ex-3+q*math.cos(i*math.pi/7),max(ey+1+q*math.sin(i*math.pi/7),ey+1-q+(1-min(1,lid*1.55))*2*q)) for i in range(14)]; g+=f(U(O),c['lit'])
    return g
BASE=dict(jaw=0,lid=.55,spread=0)
KIN=dict(P=('Dark Lion',lion,{1:'Feather mane',2:'Old king'}),C=('Drowned Huorn',huorn,{1:'Wood',2:'Coral'}),Y=('Vulture',crow,{1:'Bare skull',2:'Plumed'}))
p=lambda **k: {**BASE,**k}
# rest, blink, then what it does when it hits (3) and how it comes up (shut, waking, 2 × its own emotion)
POSE=dict(
 P=dict(rest=p(lid=.55,bow=6),blink=p(lid=0,bow=6),hit1=p(lid=.4,bow=-8,roll=8,spread=-.5),hit2=p(jaw=1,lid=1,spread=1,bow=12,roll=-8),hit3=p(jaw=0,lid=.3,bow=16,roll=-12,spread=.5),shut=p(lid=0,spread=-1,bow=18),wake=p(lid=.45,spread=-.5,bow=10),feel1=p(jaw=.55,lid=.8,spread=.6,bow=-10,roll=5),feel2=p(jaw=1.1,lid=1,spread=1.3,bow=-18,roll=8)),
 C=dict(rest=p(lid=.45),blink=p(lid=0),hit1=p(lid=.3,roll=9,spread=.5,bow=-8),hit2=p(jaw=.5,lid=.7,roll=-10,bow=14,spread=-.6),hit3=p(jaw=.2,lid=0,roll=-13,bow=18,spread=-.9),shut=p(lid=0,bow=16,spread=-.8),wake=p(lid=.25,bow=8,spread=-.3),feel1=p(jaw=.6,lid=.15,bow=-8,spread=.4,roll=4),feel2=p(jaw=1.15,lid=0,bow=-16,spread=.9,roll=8)),
 Y=dict(rest=p(lid=.6),blink=p(lid=0),hit1=p(lid=.9,roll=20,jaw=1.2,spread=.4),hit2=p(lid=1,roll=-14,jaw=1.6,thrust=-8,spread=.8),hit3=p(lid=.5,roll=-26,jaw=0,thrust=-12,spread=.2),shut=p(long=1,lid=0,roll=-18,spread=-.8),wake=p(long=1,lid=.5,roll=-8,spread=-.3),feel1=p(long=1,lid=1,roll=20,jaw=.7,spread=.2),feel2=p(long=1,lid=1.3,roll=16,jaw=2,spread=1.2)))
def bbox(g): P=[(float(a),float(b)) for d in re.findall(r' d="([^"]*)"',g) for a,b in re.findall(r'(-?[\d.]+) (-?[\d.]+)',d)]; X=[a for a,_ in P];Y=[b for _,b in P]; return min(X),max(X),min(Y),max(Y)
def slim(g): return re.sub(r'(\d)\.0\b',r'\1',g).replace(' stroke-linejoin="round"','').replace(' stroke-linecap="round"','')
def frames(e,v,r=95):
    G={k:KIN[e][1](q,v) for k,q in POSE[e].items()}; a,b,c,d=bbox(G['rest']); k=2*r/max(b-a,d-c); t=f'<g transform="scale({k:.3f}) translate({-(a+b)/2:.1f} {-(c+d)/2:.1f})">'
    return {n:t.replace('<g ','<g stroke-linejoin="round" stroke-linecap="round" ',1)+slim(g)+'</g>' for n,g in G.items()}
svg=lambda g,size,box=100,ex='': f'<svg viewBox="{-box} {-box} {2*box} {2*box}" width="{size}" height="{size}" style="overflow:visible" aria-hidden="true" {ex}>{g}</svg>'
if __name__=='__main__':
    import sys; sys.path.insert(0,'/home/claude/b'); from shot import shot
    W=1900; h='<body style="margin:0;background:#241a30">'; y=0
    for e in 'PCY':
        for v in (1,2):
            F=frames(e,v); h+=f'<div style="position:absolute;left:20px;top:{y+20}px">{svg(F["rest"],240)}</div><div style="position:absolute;left:290px;top:{y+30}px;display:grid;gap:16px">{svg(F["rest"],76)}{svg(F["rest"],54)}{svg(F["rest"],30)}</div>'
            for i,n in enumerate(('hit1','hit2','hit3','shut','wake','feel1','feel2')): h+=f'<div style="position:absolute;left:{430+i*208}px;top:{y+60}px">{svg(F[n],165)}</div>'
            y+=290
    shot(h,'/home/claude/d/m10.png',W,y); print(sum(len(x) for e in 'PCY' for v in (1,2) for x in frames(e,v).values()))
