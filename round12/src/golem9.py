"""Round 9 Golem, after the clay figure in the old photograph: thick neck, heavy shoulders, black straps on pale clay, ridged horns standing up."""
import math
from mask9 import Turn,samp,fl,poly,CARD,INK,LILAC
CLAY='#f3dfb6'; SH='#a488bd'; WARM='#cda075'; COOL='#8a69b2'; AMB='#ffd27a'
p=lambda d,f,ex='': f'<path d="{d}" fill="{f}" {ex}/>'
o=lambda w=8: f'stroke="{CARD}" stroke-width="{w}" stroke-linejoin="round"'
l=lambda d,c=CARD,w=8,cap='butt': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round"/>'
def two(d,split,uid,ow=8,a=CLAY,b=SH):
    """one shape, lit on the left, lilac where the light doesn't reach"""
    return p(d,a,o(ow))+f'<clipPath id="{uid}"><path d="{d}"/></clipPath><g clip-path="url(#{uid})">{p(split,b)}'
hexa=lambda x,y,r,f=AMB: p('M'+'L'.join(f'{x+r*math.cos(i*math.pi/3):.1f} {y+r*math.sin(i*math.pi/3):.1f}' for i in range(6))+'Z',f,o(4))
def horn(P,w0,w1,c,n=6,side=1):
    """ridges stacked like roof tiles along a curve, the points on the outer side"""
    g=''; q=[]; 
    for i in range(61):
        u=i/60; a=P
        while len(a)>1: a=[((1-u)*x[0]+u*y[0],(1-u)*x[1]+u*y[1]) for x,y in zip(a,a[1:])]
        q.append(a[0])
    L=[];R=[]
    for i,(x,y) in enumerate(q):
        a,b=q[max(0,i-1)],q[min(60,i+1)]; t=math.atan2(b[1]-a[1],b[0]-a[0]); u=i/60; w=(w0+(w1-w0)*u)/2; s=(u*n)%1; out=w*(1+.75*s)
        L.append((x+side*math.sin(t)*-w*.9,y+side*math.cos(t)*w*.9)); R.append((x+side*math.sin(t)*out,y-side*math.cos(t)*out))
    g=p(poly(L+[(2*q[60][0]-q[57][0],2*q[60][1]-q[57][1])]+R[::-1]),c,o(5.5)); 
    for k in range(1,n): i=int(60*k/n); g+=l(f'M{L[i][0]:.1f} {L[i][1]:.1f}L{R[i-1][0]:.1f} {R[i-1][1]:.1f}',CARD,2.4)
    return g
HF='M0 -27C2 -35 8 -41 17 -41C31 -41 38 -28 36 -12C33 12 11 30 0 42'
def face(cx,cy,k,yaw=0,roll=0,eyes='shut'):
    T=Turn(yaw=yaw,roll=roll,W=40,D=30,nose=lambda x,y:(7*math.exp(-(x/7)**2) if -14<y<14 else 0),cx=cx,cy=cy,k=k,pitch=0); g=T.face(HF,CLAY if eyes!='x' else CLAY,SH,9/k*k)
    if eyes=='shut': g+=T.bothl('M8 -9C13 -2 21 -2 26 -10',INK,3.6*k)
    if eyes=='open': g+=T.both('M8 -10C13 -17 22 -17 27 -11C22 -5 13 -5 8 -10',INK)+T.both('M14 -11C16 -14 20 -14 22 -11C20 -8 16 -8 14 -11','#ffe9b0')
    if eyes=='hard': g+=T.bothl('M8 -3L27 -12',INK,4.2*k)
    return g+T.line(samp('M-6 24C-2 26 2 26 6 24'),INK,3.2*k)+(T.line(samp('M-1 -10L-5 9L1 10') if yaw>0 else samp('M1 -10L5 9L-1 10'),INK,2.6*k) if yaw else '')
TORSO='M-17 -6C-18 6 -30 12 -46 14L-58 30L-52 78L-46 120H46L52 78L58 30L46 14C30 12 18 6 17 -6Z'
def torso(u,split='M6 -20H120V130H8C16 84 12 40 6 14Z'):
    g=two(TORSO,split,u+'t')+l('M-46 12L10 76M46 12L-10 76M-20 10L-58 48M20 10L58 48',CARD,7.5)+p('M-70 62C-30 70 30 70 70 62V88C30 94 -30 94 -70 88Z',CARD)+'</g>'
    return g+hexa(0,40,6.5)+hexa(0,77,9)
ARM='M42 16C62 0 92 10 98 38C102 58 98 84 94 120H56C56 90 54 66 48 52C44 42 40 28 42 16Z'
def arm(u,s): # s=-1 is her lit arm
    T=f'scale({s} 1)'; c=(CLAY,'#d9bd92') if s<0 else (SH,'#85689f')
    return f'<g transform="{T}">'+two(ARM,'M86 -10H120V130H78C86 90 90 50 78 14Z' if s>0 else 'M40 -10H58C52 30 60 80 62 130H40Z',u+('l' if s<0 else 'r'),8,*c)+l('M40 60C58 68 82 66 104 56M44 78C62 86 84 84 106 74',CARD,8)+'</g></g>'
HL=[(-9,-52),(-20,-62),(-50,-62),(-48,-102)]; HR=[(-x,y) for x,y in HL]
hl=lambda P=HL: horn(P,27,8,WARM,6,1); hr=lambda P=HR: horn(P,27,8,COOL,6,-1)
choker=lambda a=-18,b=18,y=2: l(f'M{a} {y}C{a/2} {y+6} {b/2} {y+6} {b} {y}',CARD,10)
def A(u='a'): return hl()+hr()+torso(u)+arm(u,-1)+arm(u,1)+choker()+face(0,-32,.78)
def B(u='b'): # one arm raised, as in the photograph
    up='M42 16C58 4 76 10 84 22L88 -14L62 -14L60 14C58 34 70 46 80 46C62 60 50 56 48 46Z'
    up='M40 18C50 8 60 12 64 20L66 -8H92L98 26C100 48 82 62 62 56C50 52 42 40 40 18Z'
    hand='M66 -8L62 -30C61 -36 68 -38 70 -32L73 -22L72 -46C72 -52 80 -52 80 -46L82 -24L87 -42C89 -48 96 -45 94 -39L90 -18L97 -26C101 -30 106 -25 102 -20L92 -6Z'
    return hl()+hr([(9,-52),(18,-62),(42,-64),(36,-104)])+torso(u)+arm(u,-1)+p(hand,SH,o(7))+two(up,'M84 -20H120V80H60C90 50 92 20 84 -20Z',u+'r',8,SH,'#85689f')+l('M60 8C72 13 84 13 98 8M62 22C74 27 88 27 102 22',CARD,7.5)+'</g>'+choker()+face(0,-32,.78)
def C(u='c'): # three-quarter: the near shoulder comes first
    g=hl([(-14,-52),(-24,-62),(-46,-64),(-38,-102)])+hr([(8,-52),(24,-60),(56,-58),(54,-100)])
    g+=f'<g transform="translate(-8 0) scale(.8 1) translate(-12 4)">{arm(u,-1)}</g><g transform="translate(-10 0)">'+torso(u,'M-8 -20H120V130H-10C2 84 -4 40 -8 14Z')+'</g>'
    return g+f'<g transform="translate(-28 2) scale(1.16 1.06)">{arm(u,1)}</g>'+choker(-24,14)+face(-7,-32,.8,yaw=26,roll=-5)
def D(u='d'): # profile for walking: she leans into it, one heavy arm in front
    prof='M-28 -50C-38 -47 -43 -35 -40 -22L-48 -6C-49 -3 -46 -1 -42 -2L-44 4L-40 7L-43 13C-42 20 -36 26 -26 28C-4 22 16 4 18 -20C19 -38 10 -51 -4 -52C-12 -52 -17 -47 -19 -39C-20 -46 -23 -50 -28 -50Z'
    bd='M-10 -4C-12 8 -26 14 -36 26C-46 42 -40 70 -34 120H60C72 84 66 34 46 18C32 10 24 6 22 -8Z'
    g=hl([(-6,-52),(-12,-64),(-30,-72),(-18,-104)])+two(bd,'M10 -20H130V130H6C14 90 4 40 2 10Z',u+'b')+l('M-38 22L24 80',CARD,7.5)+p('M-60 62C-30 70 10 70 70 62V88C30 94 -30 94 -60 88Z',CARD)+'</g>'
    g+='<g transform="translate(-32 6) scale(1.12 1.04)">'+arm(u,1)+'</g>'
    g+='<g transform="translate(0 -22) scale(.8)">'+p('M-18 -50C8 -62 40 -52 42 -22C44 4 28 20 8 28L-26 28Z',SH,o(9))+two(prof,'M-2 -60H40V40H-30C-12 20 0 0 2 -20C2 -34 -2 -44 -8 -50Z',u+'f',7)+'</g>'+l('M-35 -18C-30 -11 -22 -11 -17 -18',INK,4.4,'round')+l('M-39 14C-35 16 -32 15 -29 13',INK,3.6,'round')+'</g>'
    return g+hr([(10,-54),(20,-64),(46,-68),(36,-106)])+choker(-12,24)
# ---------- idle life: the raised-arm figure as a puppet
HLt,HRt=[(-14,-52),(-24,-62),(-46,-64),(-38,-102)],[(8,-52),(24,-60),(56,-58),(54,-100)]
HR0=[(9,-52),(18,-62),(42,-64),(36,-104)]
mix=lambda A,B,u: [(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u) for a,b in zip(A,B)]
UP='M40 18C50 8 60 12 64 20L66 -8H92L98 26C100 48 82 62 62 56C50 52 42 40 40 18Z'
HAND='M66 -8L62 -30C61 -36 68 -38 70 -32L73 -22L72 -46C72 -52 80 -52 80 -46L82 -24L87 -42C89 -48 96 -45 94 -39L90 -18L97 -26C101 -30 106 -25 102 -20L92 -6Z'
def puppet(u,yaw=0,roll=0,lift=0,arm='up',glow=0,eyes='shut',bow=0):
    f=abs(yaw)/26; a,b=(HLt,HRt) if yaw>=0 else ([(-x,y) for x,y in HRt],[(-x,y) for x,y in HLt]); P,Q=mix(HL,a,f),mix(HR0,b,f); hx0=-7*yaw/26
    head=lambda g: f'<g transform="translate(0 {lift*.45+bow:.1f}) rotate({roll} 0 0)">{g}</g>'
    g=head(hl(P)+hr(Q))+torso(u)
    if glow: g+=f'<circle cx="0" cy="40" r="{16+12*glow:.0f}" fill="{AMB}" opacity="{.28*glow:.2f}"/><circle cx="0" cy="40" r="{9+6*glow:.0f}" fill="#fff0c4" opacity="{.55*glow:.2f}"/>'+hexa(0,40,7.5+1.5*glow,'#fff3cf')
    g+=f'<g transform="translate(0 {-lift})">{arm_l(u)}</g>'
    if arm in('up','mid'):
        r='' if arm=='up' else ' rotate(-46 76 44) translate(-4 4)'; g+=f'<g transform="translate(0 {-lift}){r}">'+p(HAND,SH,o(7))+two(UP,'M84 -20H120V80H60C90 50 92 20 84 -20Z',u+'r',8,SH,'#85689f')+l('M60 8C72 13 84 13 98 8M62 22C74 27 88 27 102 22',CARD,7.5)+'</g></g>'
        if arm=='mid': g=g.replace('<!--x-->','')
    else:
        g+=f'<g transform="translate(0 {-lift})">'+two('M42 16C62 0 92 10 97 36C102 58 100 76 92 86C80 94 64 88 60 74C56 60 42 46 42 16Z','M84 0H120V120H76C92 80 94 40 84 0Z',u+'q',8,SH,'#85689f')+'</g></g>'
        g+=p('M44 33L22 27C12 25 9 35 18 38L8 39C-1 40 -1 51 8 51L6 53C0 58 6 66 13 62L18 64C18 72 29 74 33 67L46 64Z',SH,o(5.5))+l('M18 39L30 42M9 51L27 52M15 62L28 60',CARD,3)+two('M92 62C82 46 58 40 34 38L32 62C52 66 66 78 78 86C92 88 100 76 92 62Z','M90 50H120V110H60C86 90 92 70 90 50Z',u+'s',8,SH,'#85689f')+l('M46 38C43 46 42 56 44 65M58 42C54 51 53 62 56 72',CARD,7)+'</g>'
    nose=face(hx0,-32,.79,yaw=yaw,roll=-roll*0-yaw*.18,eyes=eyes)
    return g+head(choker(-18+(-5 if yaw>0 else 4)*f,18+(-4 if yaw>0 else 5)*f)+nose)
def arm_l(u): return arm(u,-1)
IDLE=dict(B=dict(),Bk=dict(eyes='open'),L1=dict(yaw=13),L2=dict(yaw=27,roll=-3),R1=dict(yaw=-13),R2=dict(yaw=-27,roll=3),S1=dict(lift=5),S2=dict(lift=12,roll=7),M=dict(arm='mid'),T1=dict(arm='touch',bow=1),T2=dict(arm='touch',glow=.6,bow=3,roll=-5),T3=dict(arm='touch',glow=1,bow=4,roll=-6))
NAME=dict(A='Front',B='Arm raised',C='Three-quarter',D='Profile, for walking'); V=dict(A=A,B=B,C=C,D=D)
BG=dict(lamp=('#ffeec6','#e6c697','#94739c'),night=('#5d4a70','#3d2f4e','#241a30'))
def icon(k,size,bg='lamp',uid=''):
    i=f'g9{k}{uid}{bg}{size}'; a,b,c=BG[bg]
    return f'<svg viewBox="-100 -100 200 200" width="{size}" height="{size}" aria-hidden="true"><defs><clipPath id="{i}c"><circle r="91"/></clipPath><radialGradient id="{i}g" cx=".44" cy=".4" r=".72"><stop offset="0" stop-color="{a}"/><stop offset=".55" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></radialGradient></defs><circle r="100" fill="#0a0610"/><circle r="91" fill="url(#{i}g)"/><g clip-path="url(#{i}c)"><g transform="translate(0 11) scale(.9)">{V[k](i)}</g></g></svg>'
if __name__=='__main__':
    import sys; sys.path.insert(0,'/home/claude/b'); from shot import shot
    h='<body style="margin:0;background:#4a4458">'
    for j,bg in enumerate(('lamp','night')):
        for i,k in enumerate(V): h+=f'<div style="position:absolute;left:{10+i*376}px;top:{10+j*300}px">{icon(k,270,bg)}</div><div style="position:absolute;left:{290+i*376}px;top:{30+j*300}px">{icon(k,80,bg)}<br>{icon(k,64,bg)}<br>{icon(k,42,bg)}</div>'
    shot(h,'/home/claude/d/g9.png',1520,600)

if __name__=='__main__':
    V.update({k:(lambda uu,k=k:puppet(uu,**IDLE[k])) for k in IDLE}); h='<body style="margin:0;background:#33293f">'
    for i,k in enumerate(IDLE): h+=f'<div style="position:absolute;left:{10+i%6*250}px;top:{10+i//6*300}px">{icon(k,236,"night","z")}</div><div style="position:absolute;left:{90+i%6*250}px;top:{240+i//6*300}px">{icon(k,64,"night","y")}</div>'
    shot(h,'/home/claude/d/g11.png',1510,620)
