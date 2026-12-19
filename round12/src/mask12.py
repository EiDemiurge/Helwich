"""Round 12: the same three puppets. Two tones of their own essence instead of red/blue/green, a step darker;
the Old King's eyes are awake and stern, and he can yawn."""
import re
S0=open('mask10.py').read(); S0=S0[:S0.index("if __name__=='__main__'")]
def r(a,b,n=1):
    global S0
    assert S0.count(a)>=1,a; S0=S0.replace(a,b)
# left and right side of each face: two neighbours inside the essence, never a primary
r("dict(l='red',r='blue',sh='#7a2fae',dk='#34184a',lit='#f0cfff',rim='#b162e6')","dict(l='plum',r='violet',sh='#5d2488',dk='#2a143c',lit='#d9a8f2',rim='#8b4ab8')")
r("dict(l='green',r='blue',sh='#1b8396',dk='#123c48',lit='#d2fbff',rim='#48c4d4')","dict(l='verdigris',r='slate',sh='#156473',dk='#0f303a',lit='#a9e3ea',rim='#348f9c')")
r("dict(l='red',r='green',sh='#b0950f',dk='#4b3f0c',lit='#fff8b0',rim='#e2cc2c')","dict(l='bronze',r='olive',sh='#85700c',dk='#3b310a',lit='#eee08a',rim='#ab9722')")
r("HUE['blue']","HUE['slate']"); r("'#8493bd'","'#6f97a3'"); r("'#4d5a85'","'#35545f'"); r("'#9c8550'","'#7a683e'")
# the lion: brow bones press down on the inner corners, pupils are slits
r("""    g+=T.both('M0 15L18 12L14 23L0 33',INK)""","""    if P['lid']>.5: g+=T.both('M24.500 -21L28.500 -21L27.500 -7L25.500 -7Z',INK)
    if P['lid']>.08: g+=T.both('M5 -7L14 -12L30 -21L50 -29L47 -34L28 -29L10 -20Z',INK)
    g+=T.both('M0 15L18 12L14 23L0 33',INK)""")
r("P=dict(rest=p(lid=.55,bow=6),blink=p(lid=0,bow=6)","P=dict(rest=p(lid=1,bow=5),blink=p(lid=0,bow=6),yawn1=p(jaw=.45,lid=.35,bow=-3,spread=-.3),yawn2=p(jaw=1.05,lid=0,bow=-10,roll=5,spread=-.6),yawn3=p(jaw=.25,lid=.3,bow=8,spread=.5)")
exec(S0)
HUE.update(plum='#6f4560',violet='#4f4370',verdigris='#4b7a72',slate='#456173',bronze='#83643a',olive='#6d6b3b')
