// Conformance traces: random legal play and judge play, every command and the state after it.
#include "bot.h"
typedef struct{char t;int a,b;}Act; // m move z | r rot d | h heart rot d | o open | p purge mask | k pick i | c cycle rot | b burn rot | x pass | f freeze choice
static u32 H_;static void mix(int v){H_=(H_^(u32)(v&0xffffffff))*16777619u;}
static u32 digest(const S*s,u32 R){H_=2166136261u;for(int i=0;i<24;i++)mix(s->e[i]);for(int i=0;i<24;i++)mix(s->m[i]);
 mix(s->g);mix(s->M);mix(s->H);mix(s->open);mix(s->acts);mix(s->tsf);mix(s->turn);mix(s->resets);mix(s->boils);mix(s->glow);mix(s->light);mix(s->over);
 for(int i=0;i<4;i++){mix(s->wr[i]);mix(s->wp[i]);mix(s->wc[i]);mix(s->wd[i]);mix(s->wk[i]);}
 mix(s->front+1);mix(s->nd);for(int i=0;i<s->nd;i++)mix(s->draw[i]+1);mix(s->nc);for(int i=0;i<s->nc;i++)mix(s->disc[i]+1);
 for(int m=0;m<4;m++)for(int c=0;c<3;c++)mix(REV[m][c]);for(int i=0;i<NST;i++)mix(ST[i].cyc);mix((int)R);return H_;}
static void ids(const char*n,const i8*a,int k){printf("\"%s\":[",n);for(int i=0;i<k;i++)printf("%s%d",i?",":"",a[i]+1);printf("]");}
static void arr(const char*n,const i8*a,int k){printf("\"%s\":[",n);for(int i=0;i<k;i++)printf("%s%d",i?",":"",a[i]);printf("]");}
static void full(const S*s,u32 R){printf("{");arr("e",s->e,24);printf(",");arr("m",s->m,24);printf(",\"zone\":%d,\"machine\":%d,\"warmth\":%d,\"open\":%d,\"acts\":%d,\"sinceFreeze\":%d,\"turn\":%d,\"resets\":%d,\"boils\":%d,\"glow\":%d,\"light\":%d,",s->g,s->M,s->H,s->open,s->acts,s->tsf,s->turn,s->resets,s->boils,s->glow,s->light);
 printf("\"walkers\":[");for(int i=0;i<4;i++)printf("%s{\"ring\":%d,\"ptr\":%d,\"col\":%d,\"dir\":%d,\"daimon\":%d}",i?",":"",s->wr[i],s->wp[i],s->wc[i],s->wd[i],s->wk[i]);
 printf("],\"front\":%d,",s->front+1);ids("draw",s->draw,s->nd);printf(",");ids("discard",s->disc,s->nc);printf(",\"revealed\":[");for(int m=0;m<4;m++)printf("%s[%d,%d,%d]",m?",":"",REV[m][0],REV[m][1],REV[m][2]);printf("],\"cycled\":[");for(int i=0;i<NST;i++)printf("%s%d",i?",":"",ST[i].cyc);printf("]");printf(",\"rng\":%u,\"end\":\"%s\"}",R,(const char*[]){"","resets","stop","dawn"}[s->over]);}
static i8 OFF[8];static int NOFF;
static int legal(const S*s,Act*a){int n=0;if(NOFF){for(int i=0;i<NOFF;i++)a[n++]=(Act){'k',i,0};return n;}
 int act=can_act(s,1);
 if(act){for(int z=0;z<5;z++)if(adj(s->g,z))a[n++]=(Act){'m',z,0};
  if(s->g!=HEART)for(int d=-1;d<2;d+=2){S t=*s;if(rot_ring(&t,s->g,d))a[n++]=(Act){'r',d,0};}
  if(s->g==HEART&&!s->open){a[n++]=(Act){'h',-1,0};a[n++]=(Act){'h',1,0};a[n++]=(Act){'o',0,0};}
  if(s->g!=HEART){Pur o[8];int k=purges(s,o);for(int i=0;i<k;i++)a[n++]=(Act){'p',o[i].mask,o[i].pay};}}
 if(s->g==HEART&&s->open){a[n++]=(Act){'h',-1,0};a[n++]=(Act){'h',1,0};}
 if(can_play(s)){for(int k=0;k<6;k++)a[n++]=(Act){'c',k,0};if(dsize(s)>P.deckfloor)for(int k=0;k<6;k++)a[n++]=(Act){'b',k,0};}
 a[n++]=(Act){'x',0,0};
 if(can_freeze(s)){float tm[4][3];mul_truth(tm);int b=best_seal(s,tm,0,0);if(b<0)a[n++]=(Act){'f',2,0};else{a[n++]=(Act){'f',0,0};if(dsize(s)<P.deckcap)a[n++]=(Act){'f',1,0};}}
 return n;}
static void cmdjs(Act a){static const char*Z[5]={"north","east","south","west","heart"};
 switch(a.t){case 'm':printf("{\"type\":\"move\",\"to\":%d}",a.a);break;case 'r':printf("{\"type\":\"rotate\",\"dir\":%d}",a.a);break;case 'h':printf("{\"type\":\"rotate\",\"dir\":%d}",a.a);break;
 case 'o':printf("{\"type\":\"open\"}");break;case 'p':{printf("{\"type\":\"purge\",\"cols\":[");int f=1;for(int c=0;c<3;c++)if(a.a>>c&1){printf("%s%d",f?"":",",c);f=0;}printf("]}");break;}
 case 'k':printf("{\"type\":\"pick\",\"i\":%d}",a.a);break;case 'c':printf("{\"type\":\"cycle\",\"rot\":%d}",a.a);break;case 'b':printf("{\"type\":\"burn\",\"rot\":%d}",a.a);break;case 'x':printf("{\"type\":\"pass\"}");break;
 case 'f':printf("{\"type\":\"freeze\",\"choice\":\"%s\"}",(const char*[]){"sacrifice","keep","empty"}[a.a]);}(void)Z;}
static int PENDEND;
static void doit(S*s,Act a,u32*R){switch(a.t){
 case 'm':pay_act(s,1);s->g=a.a;break;case 'r':rot_ring(s,s->g,a.a);pay_act(s,1);break;case 'h':if(!s->open)pay_act(s,1);rot_heart(s,a.a);break;
 case 'o':s->open=s->everopen=1;pay_act(s,1);break;
 case 'p':{Pur p={a.b,a.a};do_purge(s,p,R);NOFF=boil(s,R,OFF);if(NOFF)miss(s,OFF,NOFF);PENDEND=0;break;}
 case 'k':pick(s,a.a);NOFF=0;if(PENDEND){PENDEND=0;end_turn(s,R);}break;
 case 'c':{int r=do_cycle(s,a.a,R,1);if(r>1){NOFF=boil(s,R,OFF);if(NOFF){miss(s,OFF,NOFF);PENDEND=1;}else end_turn(s,R);}else end_turn(s,R);break;}
 case 'b':do_burn(s,a.a,R);end_turn(s,R);break;case 'x':do_pass(s);end_turn(s,R);break;
 case 'f':{float tm[4][3];mul_truth(tm);float v;int b=best_seal(s,tm,&v,0);do_freeze(s,a.a,b,b<0?0:(int)floorf(v+1e-3f),R,1);}}}
// a random but purposeful player: prefers Freezes, seals and the heart enough to reach every rule
static Act choose(const S*s,Act*a,int n,u32*Q){int w[64],t=0;for(int i=0;i<n;i++){int x=4;char c=a[i].t;if(c=='f')x=a[i].a==1?30:60;else if(c=='p')x=20;else if(c=='o')x=2;else if(c=='x')x=s->g==HEART?10:2;else if(c=='c'){x=3;if(match(s,&ST[s->front],a[i].a))x=40;}else if(c=='b')x=2;else if(c=='m'&&a[i].a==HEART&&s->H<=0)x=80;else if(c=='m')x=3;else if(c=='r'||c=='h')x=3;w[i]=x;t+=x;}int r=nx(Q)%t;for(int i=0;i<n;i++){r-=w[i];if(r<0)return a[i];}return a[0];}
// nights played by a planning bot: they reach the big seals, kept stones and perfect Freezes
static Style JS={1,1,1,0,2,8,7,0};static Plan PL;static int PI,HAVE;
static Act botplay(const S*s,Act*a,int n){Cmd m;if(NOFF){if(PENDEND){int ch=NOFF>1?choose_offer(s,OFF,NOFF):0;HAVE=0;return (Act){'k',ch,0};}
  PL=decide(s,OFF,NOFF);PI=0;HAVE=1;return (Act){'k',PL.front<0?0:PL.front,0};}
 if(!HAVE||PI>=PL.nc){belief(0,0);PL=decide(s,0,0);PI=0;HAVE=1;}
 m=PL.cm[PI++];switch(m.c){case C_MOVE:return (Act){'m',m.a,0};case C_ROT:return (Act){'r',m.a,0};case C_HROT:return (Act){'h',m.a,0};case C_OPEN:return (Act){'o',0,0};
 case C_PURGE:{Pur o[8];purges(s,o);HAVE=0;return (Act){'p',o[m.a].mask,o[m.a].pay};}case C_CYCLE:HAVE=0;return (Act){'c',m.a,0};case C_BURN:HAVE=0;return (Act){'b',m.a,0};case C_PASS:HAVE=0;return (Act){'x',0,0};
 default:HAVE=0;for(int i=0;i<n;i++)if(a[i].t=='f'&&a[i].a==m.a)return a[i];for(int i=0;i<n;i++)if(a[i].t=='f')return a[i];}return a[0];}
int main(int c,char**v){P_default();geo_init();seals_init();bots_alloc();VBAR=850;ST_=&JS;int nf=atoi(v[1]),nd=atoi(v[2]),nj=atoi(v[3]);printf("{\"version\":7,\"full\":[");
 for(int k=0;k<nf+nd;k++){u32 seed=k+1;u32 R=seed*2654435761u+0x9e3779b9u;for(int i=0;i<8;i++)nx(&R);S s;memset(REV,0,sizeof REV);NOFF=0;PENDEND=0;new_night(&s,&R);u32 Q=seed*99991u+7;BR=seed*31u+1;HAVE=0;int bot=k<nf?k%2:k>=nf+nd-nj;P.forcekeep=bot&&k%3==0;int fl=k<nf;
  if(k==nf)printf("],\"digest\":[");if(k&&k!=nf)printf(",");
  printf("\n{\"seed\":%u,",seed);if(fl){printf("\"table\":[");for(int m=0;m<4;m++)printf("%s[%d,%d,%d]",m?",":"",TAB[m][0],TAB[m][1],TAB[m][2]);printf("],\"start\":");full(&s,R);printf(",");}else printf("\"d0\":%u,",digest(&s,R));
  printf("\"steps\":[");int n=0;while(!s.over&&n<900){Act a[64];int m=legal(&s,a);Act x=bot?botplay(&s,a,m):choose(&s,a,m,&Q);if(n)printf(",");printf(fl?"\n {\"cmd\":":"[");cmdjs(x);doit(&s,x,&R);if(fl){printf(",\"legal\":%d,\"offers\":[",m);for(int i=0;i<NOFF;i++)printf("%s%d",i?",":"",OFF[i]+1);printf("],\"state\":");full(&s,R);printf("}");}else printf(",%d,%u]",m,digest(&s,R));n++;}
  printf("]}");}
 printf("]}\n");return 0;}
