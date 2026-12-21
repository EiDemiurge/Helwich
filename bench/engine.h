// Helwich V2 rules engine (bench). Pure rules; randomness only through the rng word passed in.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
typedef int8_t i8; typedef uint32_t u32;
enum{N_=0,E_,S_,W_,HEART};
enum{OPP=0,CHAIN,TRIAD,TRIVIUM,HEXALPHA,CORONA};
enum{LEAD=0,IRON,COPPER,GOLD};
static const i8 HC[6]={3,11,10,12,20,19};           // heart slot -> cell (ring*6+slot)
static i8 HI[24];                                   // cell -> heart slot or -1
static const i8 SWL[4]={5,4,5,4};
static const i8 SW[4][5]={{0,1,2,4,5},{0,1,2,3,-1},{1,2,3,4,5},{0,3,4,5,-1}};
static const i8 SHN[6]={2,3,3,6,6,6};
static const i8 SHS[6][6]={{0,3},{0,1,2},{0,2,4},{0,1,2,3,4,5},{0,1,2,3,4,5},{0,1,2,3,4,5}};
typedef struct{i8 sh,n;i8 c[6],m[6];i8 cyc;}Stone;
typedef struct{
 i8 e[24],m[24];
 i8 g,M,H,open,everopen,acts,tsf,turn,resets,purges,woken,boils;
 int16_t glow;
 i8 wr[4],wp[4],wc[4],wd[4],wk[4];
 i8 draw[24],nd,disc[24],nc,front;
 int light;
 i8 over;            // 0 play,1 resets,2 heart stop,3 dawn
 // bookkeeping for metrics (not rules)
 i8 last;
 i8 t[24];           // 1 = the essence here is a II
 i8 bst;             // extra free golem actions next turn
}S;
// ---------- parameters ----------
#define PARAMS \
 X(start,6) X(warm,15) X(cap,9) X(floorM,-3) X(resets,3) X(dawn,27) X(thresh,-2) \
 X(sealed,2) X(hot,5) X(glowper,2) X(dheat,2) X(pheat,1) X(bite,1) X(closedrate,3) X(openrate,4) \
 X(coldstep,5) X(free,1) X(nav,1) X(atheart,1) X(deckfloor,3) X(deckcap,12) X(draft,1) X(d0,4) X(d1,3) X(d2,2) X(d3,1) \
 X(nopurge,0) X(noopen,0) X(noburn,0) X(nokeep,0) X(nodis,0) X(nopass,0) X(nospill,0) X(nofreezeearly,0) X(noheartrot,0) \
 X(burnreplace,1) X(fxopp,1) X(fxoppb,3) X(fxveinn,2) X(fxveinb,3) X(fxrime,2) X(fxrimeb,4) \
 X(wl,3) X(wi,2) X(wc,2) X(wg,1) X(full,3) X(clean,0) \
 X(gO,10) X(rO,1) X(gC,15) X(rC,2) X(gT,15) X(rT,2) X(gV,40) X(rV,6) X(gH,45) X(rH,5) X(gK,40) X(rK,2) \
 X(lead,2) X(pairglow,1) X(sac,1) X(cols3,1) X(spin,0) X(reroll,0) X(minpurge,3) X(keepreset,1) X(keepmul,0) \
 X(sleeprate,2) X(misscost,1) X(chain,3) X(cyclecost,1) X(hotmax,99) X(glowlose,0) X(decktype,0) X(sleepall,1) X(biteheart,1) X(bitemetal,0) X(tabmul,1) X(purgecost,1) X(deepmul,1) X(surge,0) X(boild,1) X(copper,3) X(boilturn,0) X(coldfree,0) X(forcekeep,0) X(openglow,0) X(openplay,1) X(slag,0) X(gleam,4) X(gleamb,8) X(hi,2) X(gstart,1) X(keepheat,0) \
 X(walkers,4) X(two,0) X(twospill,0) X(closedmin,1) X(sprinkle,0) X(safedis,0) X(openfree,0) X(push,0) X(iiref,0) X(iiglow,0) X(iiheat,0) X(burst,0) X(burnrev,0) X(nofxmatch,0) X(mixmetal,0) X(hold,0) X(duskess,0) X(norotempty,0) X(coronagold,0) X(freezeknown,0)
#define X(n,d) int n;
static struct{PARAMS}P;
#undef X
static void P_default(void){
#define X(n,d) P.n=d;
 PARAMS
#undef X
}
static int P_set(const char*a){char k[64];const char*q=strchr(a,'=');if(!q||q-a>=64)return 0;int n=q-a;memcpy(k,a,n);k[n]=0;int v=atoi(q+1);
 if(!strcmp(k,"rules"))return 1;                   // applied by P_args, before every other switch
#define X(n,d) if(!strcmp(k,#n)){P.n=v;return 1;}
 PARAMS
#undef X
 return 0;}
// ---------- rules sets ----------
// A rules set names a whole set of switches. The next set is one more line here.
static const struct{const char*name,*sw,*what;}RULES[]={
 {"v2", "",                "the V2 bench as tuned: every switch off (default)"},
 {"r12","two=1 walkers=3", "the round 12 game: II on, three Sleepers, the Golem starts on the empty ring"},
 {"0.9a","two=1 walkers=3 safedis=1 duskess=3 norotempty=1 openfree=1 coronagold=1 push=1 freezeknown=1",
         "Turn Seed 0.9a, the game's rules now: r12 plus safe Dissolve, three dusk essences, no empty rotation, open-heart metals ride, Corona Gold, Push, the Freeze by the Notes"},
};
#define NRULES ((int)(sizeof RULES/sizeof*RULES))
static const char*RULESET="v2";
static void rules_apply(const char*name){for(int r=0;r<NRULES;r++)if(!strcmp(RULES[r].name,name)){char b[256];strcpy(b,RULES[r].sw);
   for(char*t=strtok(b," ");t;t=strtok(0," ")){if(!P_set(t)){fprintf(stderr,"? rules %s: %s\n",name,t);exit(1);}}
   RULESET=RULES[r].name;return;}
 fprintf(stderr,"? rules=%s; known:",name);for(int r=0;r<NRULES;r++)fprintf(stderr," %s",RULES[r].name);fprintf(stderr,"\n");exit(1);}
// defaults, then the rules set (the last rules= wins), so switches given anywhere on the line override it
static void P_args(int c,char**v){P_default();for(int i=1;i<c;i++)if(!strncmp(v[i],"rules=",6))rules_apply(v[i]+6);}
// every parameter that differs from the engine default, as "k=v k=v" (empty for rules=v2 untouched)
static const char*P_diff(void){static char b[1024];int n=0;b[0]=0;
#define X(k,d) if(P.k!=d)n+=snprintf(b+n,sizeof b-n,"%s%s=%d",n?" ":"",#k,P.k);
 PARAMS
#undef X
 return b;}
static Stone ST[40];static int NST;
static i8 TAB[4][3];                                 // 0 Low,1 Mid,2 High
static int SG[6],SR[6];
static void seals_init(void){SG[0]=P.gO;SR[0]=P.rO;SG[1]=P.gC;SR[1]=P.rC;SG[2]=P.gT;SR[2]=P.rT;SG[3]=P.gV;SR[3]=P.rV;SG[4]=P.gH;SR[4]=P.rH;SG[5]=P.gK;SR[5]=P.rK;}
static inline u32 nx(u32*R){u32 x=*R;x^=x<<13;x^=x>>17;x^=x<<5;return *R=x;}
static inline int ri(u32*R,int n){return nx(R)%n;}
static void shuf(u32*R,i8*a,int n){for(int i=n-1;i>0;i--){int j=nx(R)%(i+1);i8 t=a[i];a[i]=a[j];a[j]=t;}}
// ---------- heart templates ----------
typedef struct{i8 t,n;i8 s[6],c[6];i8 mk[3];float cw[3];}Tpl;
static Tpl T[64];static int NT;
static void tpl_add(int t,int n,const int*s,const int*c){Tpl*p=&T[NT++];memset(p,0,sizeof*p);p->t=t;p->n=n;for(int i=0;i<n;i++){p->s[i]=s[i];p->c[i]=c[i];p->mk[c[i]]|=1<<s[i];}}
static float copw(int n,int kinds){return P.copper==0?n:P.copper==1?(n+1)/2:P.copper==2?kinds:n/2;}
static void rows_init(void);
static void geo_init(void){rows_init();memset(HI,-1,sizeof HI);for(int i=0;i<6;i++)HI[HC[i]]=i;NT=0;int c,i;
 for(c=0;c<3;c++){int s[6]={0,1,2,3,4,5},k[6]={c,c,c,c,c,c};tpl_add(CORONA,6,s,k);}
 // canonical order: it also breaks ties (first listed wins)
 for(int a=0;a<3;a++)for(int b=0;b<3;b++)if(a!=b){int s[6]={0,1,2,3,4,5},k[6]={a,b,a,b,a,b};tpl_add(HEXALPHA,6,s,k);}
 for(int a=0;a<3;a++)for(int b=0;b<3;b++)if(a!=b){int d=3-a-b,s[6]={0,1,2,3,4,5},k[6]={a,b,d,a,b,d};tpl_add(TRIVIUM,6,s,k);}
 for(i=0;i<6;i++)for(c=0;c<3;c++){int s[3]={i,(i+1)%6,(i+2)%6},k[3]={c,c,c};tpl_add(CHAIN,3,s,k);}
 for(i=0;i<2;i++)for(c=0;c<3;c++){int s[3]={i,i+2,i+4},k[3]={c,c,c};tpl_add(TRIAD,3,s,k);}
 for(i=0;i<3;i++)for(c=0;c<3;c++){int s[2]={i,i+3},k[2]={c,c};tpl_add(OPP,2,s,k);}
 for(i=0;i<NT;i++){int n[3]={0},k=0;for(c=0;c<T[i].n;c++)n[T[i].c[c]]++;for(c=0;c<3;c++)k+=n[c]>0;for(c=0;c<3;c++)T[i].cw[c]=n[c]?copw(n[c],k):0;}}
// ---------- heat ----------
static inline void heat(S*s,int d){int m=s->M+d;s->M=m>P.cap?P.cap:m<P.floorM?P.floorM:m;}
static inline void work(S*s,int n,int per,int washot){if(washot)s->glow+=n*(P.glowper+(s->boils<P.chain?s->boils:P.chain));heat(s,n*per);}
// ---------- rotations ----------
// norotempty=1: no rotation that carries nothing. A ring carries its essences (II marks with them) on all six hexes and
// its metals off the heart hexes; with openfree at the open heart its heart-hex metals too. The heart carries its
// essences, and its metals while open.
static int ring_carries(const S*s,int r){int fr=P.openfree&&s->open;for(int i=0;i<6;i++){int c=r*6+i;if(s->e[c]>=0||(s->m[c]>=0&&(fr||HI[c]<0)))return 1;}return 0;}
static int heart_carries(const S*s){for(int i=0;i<6;i++)if(s->e[HC[i]]>=0||(s->open&&s->m[HC[i]]>=0))return 1;return 0;}
static inline int can_rot_heart(const S*s){return !P.norotempty||heart_carries(s);}
static int rot_ring(S*s,int r,int d){i8*e=s->e+r*6,*m=s->m+r*6,*t=s->t+r*6,ne[6],nm[6],nt[6];int i;
 if(P.norotempty&&!ring_carries(s,r))return 0;
 int fr=P.openfree&&s->open;if(!fr)for(i=0;i<6;i++)if(m[i]>=0&&HI[r*6+i]<0){int j=(i+d+6)%6;if(HI[r*6+j]>=0&&m[j]>=0)return 0;}
 for(i=0;i<6;i++){ne[(i+d+6)%6]=e[i];nt[(i+d+6)%6]=t[i];nm[i]=-1;}
 if(fr)for(i=0;i<6;i++)nm[(i+d+6)%6]=m[i];else{for(i=0;i<6;i++)if(HI[r*6+i]>=0&&m[i]>=0)nm[i]=m[i];
 for(i=0;i<6;i++)if(m[i]>=0&&HI[r*6+i]<0)nm[(i+d+6)%6]=m[i];}
 memcpy(e,ne,6);memcpy(m,nm,6);memcpy(t,nt,6);return 1;}
static void rot_heart(S*s,int d){i8 ne[6],nm[6],nt[6];int i;for(i=0;i<6;i++){nt[(i+d+6)%6]=s->t[HC[i]];ne[(i+d+6)%6]=s->e[HC[i]];nm[(i+d+6)%6]=s->m[HC[i]];}
 for(i=0;i<6;i++){s->e[HC[i]]=ne[i];s->t[HC[i]]=nt[i];if(s->open)s->m[HC[i]]=nm[i];}}
// ---------- golem costs ----------
static inline int can_act(const S*s,int cost){return s->acts<P.free||s->M>=cost&&s->M>0;}
static inline void pay_act(S*s,int cost){if(s->acts>=P.free)heat(s,-cost);s->acts++;}
static int adj(int a,int b){if(a==b)return 0;if(P.nav==0)return 1;            // 0: free choice
 if(a==HEART||b==HEART)return 1;if(P.nav==2)return 0;                        // 2: hub
 return (a^b)!=2;}                                                          // 1: the opposite ring is out of reach
// ---------- deck ----------
static void draw_next(S*s,u32*R){if(s->nd==0){for(int i=0;i<s->nc;i++)s->draw[i]=s->disc[i];s->nd=s->nc;s->nc=0;shuf(R,s->draw,s->nd);}
 s->front=s->nd?s->draw[--s->nd]:-1;}
static inline int dsize(const S*s){return s->nd+s->nc+(s->front>=0);}
static int draft_n(const S*s){int k=s->boils;int v=k<=1?P.d0:k==2?P.d1:k==3?P.d2:P.d3;return v;} // after purges++
static int boil(S*s,u32*R,i8*off){ // the fluid boils: everything back in, stirred, N surface
 s->boils++;int n=draft_n(s);if(n<=0)return 0;
 i8 a[40];int k=0,i;for(i=0;i<s->nd;i++)a[k++]=s->draw[i];for(i=0;i<s->nc;i++)a[k++]=s->disc[i];if(s->front>=0)a[k++]=s->front;
 shuf(R,a,k);s->nc=0;s->nd=k;memcpy(s->draw,a,k);s->front=-1;if(n>k)n=k;for(i=0;i<n;i++)off[i]=s->draw[k-1-i];return n;}
static void pick(S*s,int idx){int pos=s->nd-1-idx;s->front=s->draw[pos];for(int i=pos;i<s->nd-1;i++)s->draw[i]=s->draw[i+1];s->nd--;}
static inline void eat2(S*s,int c){if(s->e[c]>=0&&s->t[c]){s->glow+=P.iiglow;if(P.iiheat)heat(s,P.iiheat);}}
// ---------- purge ----------
typedef struct{i8 pay,mask;}Pur;                      // colours burned as a bit mask
static int purges(const S*s,Pur*o){if(s->g==HEART||P.nopurge)return 0;const i8*e=s->e+s->g*6;int b[3]={0},i,n=0;
 for(i=0;i<6;i++)if(e[i]>=0)b[e[i]]|=1<<i;
 // six-hex mixed seals first
 if((b[0]|b[1]|b[2])==63){int tri=1,c;for(c=0;c<3;c++)if(!(b[c]==9||b[c]==18||b[c]==36))tri=0;if(tri){o[n].pay=6;o[n++].mask=7;}
  for(c=0;c<3;c++)if(b[c]==21)for(int d=0;d<3;d++)if(b[d]==42){o[n].pay=6;o[n++].mask=1<<c|1<<d;}}
 for(int c=0;c<3;c++){int m=b[c],p=0;if(m==63)p=6;else{for(i=0;i<6;i++){int t=1<<i|1<<(i+1)%6|1<<(i+2)%6;if((m&t)==t)p=3;}
   if((m&21)==21||(m&42)==42)p=3;if(!p)for(i=0;i<3;i++){int t=9<<i;if((m&t)==t)p=2;}}
   if(p>=P.minpurge){o[n].pay=p;o[n++].mask=1<<c;}}
 return n;}
static void do_purge(S*s,Pur p,u32*R){int hot=s->M>=P.hot;pay_act(s,P.purgecost);i8*e=s->e+s->g*6;
 if(P.bite){for(int i=0;i<6;i++)if(e[i]>=0&&(p.mask>>e[i]&1)){if(!P.biteheart&&HI[s->g*6+i]>=0)continue;eat2(s,s->g*6+i);e[i]=-1;if(P.bitemetal&&HI[s->g*6+i]<0)s->m[s->g*6+i]=-1;}}
 else{int left=p.pay;for(int i=0;i<6&&left;i++)if(e[i]>=0&&(p.mask>>e[i]&1)){e[i]=-1;left--;}}
 work(s,p.pay,P.pheat,hot);s->purges++;
 if(P.spin){int k=ri(R,6);for(;k>0;k--)rot_ring(s,s->g,1);}
 if(P.reroll){for(int i=0;i<P.walkers;i++)if(s->wr[i]==s->g){s->wc[i]=ri(R,3);s->wp[i]=ri(R,SWL[s->g]);}}}
// ---------- stone plays ----------
// an essence lands on a hex: same colour hardens it to II, a II throws other colours off. 1 = it replaced another colour
static inline int layon(S*s,int c,int col,int spill){int had=s->e[c];if(P.two||(P.twospill&&spill)){if(had==col){s->t[c]=1;return 0;}}if((P.two||P.twospill)&&had>=0&&s->t[c])return 0;s->e[c]=col;s->t[c]=0;return had>=0&&had!=col;}
static inline int cl_(int g,int i){return g<4?g*6+i:HC[i];}
static inline int can_play(const S*s){return s->g!=HEART||(s->open&&P.openplay);}
static int match(const S*s,const Stone*q,int k){int c=1,t=1;for(int j=0;j<q->n;j++){int i=cl_(s->g,(SHS[q->sh][j]+k)%6);
  if(s->e[i]<0||s->e[i]!=q->c[j])c=0;if(s->m[i]<0||s->m[i]!=q->m[j])t=0;}return c|t<<1;}
static int vein_metal(u32*R){int t=P.wl+P.wi+P.wc+P.wg,x=ri(R,t);if(x<P.wl)return LEAD;x-=P.wl;if(x<P.wi)return IRON;x-=P.wi;if(x<P.wc)return COPPER;return GOLD;}
static void vein(S*s,int n,u32*R){for(;n>0;n--){i8 f[6];int k=0;for(int i=0;i<6;i++)if(s->m[cl_(s->g,i)]<0)f[k++]=i;if(!k)return;int i=f[ri(R,k)];s->m[cl_(s->g,i)]=vein_metal(R);}}
static void chill(S*s,int d){if(s->H>0){int h=s->H-d;s->H=h<0?0:h;}}
static void fx(S*s,const Stone*q,int burn,u32*R){int big=q->n==6?2:1;int f=q->sh%3; // families: OPP/TRIVIUM, CHAIN/HEX..., mapped below
 if(q->sh==TRIVIUM)f=0;if(q->sh==HEXALPHA)f=2;if(q->sh==CORONA)f=1;
 if(f==0)heat(s,big*(burn?P.fxoppb:P.fxopp));else if(f==1)vein(s,big*(burn?P.fxveinb:P.fxveinn),R);else if(P.gleam)s->glow+=big*(burn?P.gleamb:P.gleam);else chill(s,big*(burn?P.fxrimeb:P.fxrime));}
static inline void paystone(S*s){if(s->M>0)heat(s,-P.cyclecost);}
// returns 1 spill, 2 dissolve(colour), 3 dissolve(metal), 4 double
static int REV[4][3];
static int do_cycle(S*s,int k,u32*R,int real){const Stone*q=&ST[s->front];int mt=match(s,q,k),hot=s->M>=P.hot,r=1;i8*e=s->e,*m=s->m;paystone(s);
 if(!mt){for(int j=0;j<q->n;j++)if(q->c[j]>=0)layon(s,cl_(s->g,(SHS[q->sh][j]+k)%6),q->c[j],1);}
 else{int n=0;for(int j=0;j<q->n;j++){int i=cl_(s->g,(SHS[q->sh][j]+k)%6);if(real&&e[i]>=0&&m[i]>=0)REV[m[i]][e[i]]=1;if(mt&1){eat2(s,i);e[i]=-1;n++;}if(mt&2){m[i]=-1;n++;}}
  if(mt==3)m[cl_(s->g,(SHS[q->sh][0]+k)%6)]=GOLD;
  work(s,n,P.dheat,hot);if(P.slag)vein(s,P.slag,R);if(!P.nofxmatch)fx(s,q,0,R);r=1+mt;}
 if(real)ST[s->front].cyc++;
 s->disc[s->nc++]=s->front;s->front=-1;return r;}
// coronagold=1: a burned Corona's power turns the first two non-Gold metals it lays (stone order) into Gold, no Vein
static void do_burn(S*s,int k,u32*R){const Stone*q=&ST[s->front];paystone(s);
 for(int j=0;j<q->n;j++)if(q->m[j]>=0){int c=cl_(s->g,(SHS[q->sh][j]+k)%6);if(HI[c]>=0&&s->m[c]>=0&&!P.burnreplace)continue;s->m[c]=q->m[j];}
 if(q->sh==CORONA&&P.coronagold){int g=0;for(int j=0;j<q->n&&g<2;j++)if(q->m[j]>=0&&q->m[j]!=GOLD){s->m[cl_(s->g,(SHS[q->sh][j]+k)%6)]=GOLD;g++;}}
 else fx(s,q,1,R);s->front=-1;s->bst=P.burst;}
static void do_pass(S*s,u32*R){if(P.push){if(!s->nd&&s->nc){for(int i=0;i<s->nc;i++)s->draw[i]=s->disc[i];s->nd=s->nc;s->nc=0;shuf(R,s->draw,s->nd);}
  int k=P.push==2?1:1+ri(R,2);if(k>s->nd)k=s->nd;if(k){int p=s->nd-k;i8 x=s->draw[p];s->draw[p]=s->front;s->front=x;}return;}
 s->disc[s->nc++]=s->front;s->front=-1;}
// ---------- walkers ----------
static void instil(S*s,int i,int strip){int c=s->wr[i]*6+SW[s->wr[i]][s->wp[i]];
 if(layon(s,c,s->wc[i],0))heat(s,1);
 if(strip&&s->m[c]>=0){s->m[c]=-1;heat(s,1);}
 int l=SWL[s->wr[i]];s->wp[i]=(s->wp[i]+s->wd[i]+l)%l;}
static int coldloss(const S*s){if(s->tsf+1<=P.coldfree)return 0;return 1+(P.coldstep?(s->tsf+1)/P.coldstep:0);}
static void drift(S*s){int h=s->H,m=s->M;if(s->open){int d=m-h;d=d>P.openrate?P.openrate:d<-P.openrate?-P.openrate:d;h+=d;}
 else{int d=h-m;if(P.hold&&d<=0)d=0;else d=d>P.closedrate?P.closedrate:d<P.closedmin?P.closedmin:d;h-=d;}
 if(s->H>0&&h<P.thresh)h=P.thresh;s->H=h;}
static void end_turn(S*s,u32*R){
 for(int i=0;i<P.walkers;i++){if(s->wk[i])instil(s,i,s->wr[i]!=s->g);else if(P.sleeprate<2||s->turn%P.sleeprate==0)instil(s,i,0);}
 heat(s,-coldloss(s));s->tsf++;drift(s);s->acts=-s->bst;s->bst=0;
 if(s->H<P.thresh){s->over=2;return;}
 if(s->turn>=P.dawn){s->over=3;return;}
 s->turn++;if(s->front<0)draw_next(s,R);}
// ---------- freeze ----------
typedef struct{int t,light,glow,refr,pairs,clean,full;}Val;
static float MUL[4][3];                               // table multipliers used for scoring (truth or belief)
static void mul_truth(float a[4][3]){for(int m=0;m<4;m++)for(int c=0;c<3;c++)a[m][c]=P.tabmul?(TAB[m][c]==2?P.hi:TAB[m][c]):1;}
static float seal_val(const S*s,const Tpl*t,float a[4][3],float extra,float gw,Val*v){
 float g=SG[t->t]+gw*s->glow,r=SR[t->t]+(s->everopen?0:P.sealed)+(s->H<0?-s->H*P.deepmul:0),x=1;int pr=0,j;int cnt[3]={0};for(j=0;j<t->n;j++)cnt[t->c[j]]++;
 if(P.iiref||P.iiglow)for(j=0;j<t->n;j++)if(s->t[HC[t->s[j]]]){r+=P.iiref;g+=P.iiglow;}
 for(j=0;j<t->n;j++){int m=s->m[HC[t->s[j]]],c=t->c[j];if(m<0)continue;pr++;g+=P.pairglow;float u=a[m][c];if(m==LEAD)g+=P.lead*u;else if(m==IRON)r+=u;else if(m==COPPER)r+=u*t->cw[c];else x*=1+.5f*u;}
 int used=0,stray=0;for(j=0;j<t->n;j++)used|=1<<t->s[j];for(j=0;j<6;j++)if(!(used>>j&1)&&(s->e[HC[j]]>=0||s->m[HC[j]]>=0))stray=1;
 int full=pr==t->n;if(!stray)r+=P.clean;if(!stray&&full)r+=P.full;
 if(v){v->t=t->t;v->glow=g;v->refr=r;v->pairs=pr;v->clean=!stray;v->full=full&&!stray;}
 return g*(r+extra)*x;}
static int hmask(const S*s,int*b){b[0]=b[1]=b[2]=0;int n=0;for(int i=0;i<6;i++){int e=s->e[HC[i]];if(e>=0){b[e]|=1<<i;n++;}}return n;}
static int best_seal(const S*s,float a[4][3],float*val,Val*v){int b[3];hmask(s,b);int bi=-1;float bv=-1;Val w;for(int i=0;i<NT;i++){const Tpl*t=&T[i];
  if((t->mk[0]&~b[0])|(t->mk[1]&~b[1])|(t->mk[2]&~b[2]))continue;float x=seal_val(s,t,a,0,1,&w);if(x>bv){bv=x;bi=i;if(v)*v=w;}}
 if(val)*val=bv;return bi;}
// freezeknown=1: the Freeze takes the seal the player can know is best, the game's Freeze preview order
// (src/sim/rules.js freezeRange): the highest Radiance any table the revealed pairs allow could give, then the highest
// floor, then the template order. Radiances compare as the whole numbers the Freeze pays.
static const i8 PAT[6][3]={{0,0,2},{0,1,1},{0,1,2},{1,1,2},{0,2,2},{2,2,1}};
static i8 ROWS_[21][3];static int NROWS;
static void rows_init(void){static const i8 pm[6][3]={{0,1,2},{0,2,1},{1,0,2},{1,2,0},{2,0,1},{2,1,0}};NROWS=0;
 for(int p=0;p<6;p++)for(int q=0;q<6;q++){i8 a[3];for(int i=0;i<3;i++)a[i]=PAT[p][pm[q][i]];int d=0;for(int r=0;r<NROWS;r++)if(!memcmp(ROWS_[r],a,3))d=1;if(!d)memcpy(ROWS_[NROWS++],a,3);}}
static void seal_range(const S*s,const Tpl*t,int*lo,int*hi){int cm[4]={0},m,j;i8 rw[4][21];int nr[4];
 for(j=0;j<t->n;j++){m=s->m[HC[t->s[j]]];if(m>=0)cm[m]|=1<<t->c[j];}
 for(m=0;m<4;m++){nr[m]=0;if(!cm[m]){rw[m][nr[m]++]=-1;continue;}
  for(int r=0;r<NROWS;r++){int ok=1,d=0;for(int c=0;c<3;c++)if(REV[m][c]&&ROWS_[r][c]!=TAB[m][c])ok=0;if(!ok)continue;
   for(int k=0;k<nr[m]&&!d;k++){int same=1;for(int c=0;c<3;c++)if(cm[m]>>c&1&&ROWS_[rw[m][k]][c]!=ROWS_[r][c])same=0;d=same;}if(!d)rw[m][nr[m]++]=r;}}
 *lo=1<<30;*hi=0;float a[4][3];
 for(int i0=0;i0<nr[0];i0++)for(int i1=0;i1<nr[1];i1++)for(int i2=0;i2<nr[2];i2++)for(int i3=0;i3<nr[3];i3++){int ix[4]={i0,i1,i2,i3};
  for(m=0;m<4;m++)for(int c=0;c<3;c++){int v=rw[m][ix[m]]<0?TAB[m][c]:ROWS_[rw[m][ix[m]]][c];a[m][c]=P.tabmul?(v==2?P.hi:v):1;}
  int x=(int)floorf(seal_val(s,t,a,0,1,0)+1e-3f);if(x<*lo)*lo=x;if(x>*hi)*hi=x;}}
static int known_seal(const S*s){int b[3];hmask(s,b);int bi=-1,bh=-1,bl=-1;for(int i=0;i<NT;i++){const Tpl*t=&T[i];
  if((t->mk[0]&~b[0])|(t->mk[1]&~b[1])|(t->mk[2]&~b[2]))continue;int lo,hi;seal_range(s,t,&lo,&hi);if(hi>bh||(hi==bh&&lo>bl)){bh=hi;bl=lo;bi=i;}}
 return bi;}
// the template a Freeze takes and (val, v) what it pays by the table a
static int freeze_seal(const S*s,float a[4][3],float*val,Val*v){if(!P.freezeknown)return best_seal(s,a,val,v);int bi=known_seal(s);
 if(bi>=0){Val w;float x=seal_val(s,&T[bi],a,0,1,&w);if(val)*val=x;if(v)*v=w;}else if(val)*val=-1;return bi;}
static int can_freeze(const S*s){return s->H<=0&&(!P.atheart||s->g==HEART);}
// choice 0 sacrifice 1 keep 2 empty ; bi template
static void do_freeze(S*s,int choice,int bi,int light,u32*R,int real){
 if(choice!=2){const Tpl*t=&T[bi];int pr=0;
  if(real)for(int j=0;j<t->n;j++)if(s->m[HC[t->s[j]]]>=0)REV[s->m[HC[t->s[j]]]][t->c[j]]=1;
  for(int j=0;j<t->n;j++)pr+=s->m[HC[t->s[j]]]>=0;
  if(choice==0){s->light+=light;heat(s,pr*P.sac);if(P.iiheat){int k=0;for(int j=0;j<t->n;j++)k+=s->t[HC[t->s[j]]]!=0;heat(s,k*P.iiheat);}}
  else{Stone*q;int id;if(real){id=NST++;}else id=39;q=&ST[id];memset(q,-1,sizeof*q);q->sh=t->t;q->n=t->n;q->cyc=0;
   // store in shape order: template slots are in shape order for every family
   for(int j=0;j<t->n;j++){q->c[j]=t->c[j];q->m[j]=s->m[HC[t->s[j]]];}s->disc[s->nc++]=id;if(P.keepheat)heat(s,pr*P.keepheat);if(P.keepmul)s->light+=light*P.keepmul/100;}
  for(int j=0;j<t->n;j++)s->e[HC[t->s[j]]]=s->m[HC[t->s[j]]]=-1;}
 else heat(s,1);
 if(choice!=1||P.keepreset)s->resets--;
 s->glow=0;s->purges=0;s->boils=0;s->open=s->everopen=0;s->H=P.warm;s->tsf=0;s->acts=0;
 if(s->resets<=0){s->over=1;return;}
 if(s->woken<P.walkers)s->wk[s->woken++]=1;
 for(int i=0;i<P.walkers;i++){s->wr[i]=(s->wr[i]+1)%4;s->wp[i]=ri(R,SWL[s->wr[i]]);for(int j=0;j<2;j++)instil(s,i,s->wk[i]&&s->wr[i]!=s->g);}
 if(s->turn>=P.dawn){s->over=3;return;}
 s->turn++;}
// ---------- night setup ----------
// three essences of random colours on empty outer hexes (duskess=N: exactly N, while there is room)
static void dusk_ess(S*s,u32*R){for(int k=0;k<P.duskess;k++){i8 f[24];int n=0;for(int c=0;c<24;c++)if(HI[c]<0&&s->e[c]<0&&s->m[c]<0)f[n++]=c;if(!n)return;int c=f[ri(R,n)];s->e[c]=ri(R,3);s->t[c]=0;}}
static void table_new(u32*R){for(int i=0;i<4;i++){const i8*p=PAT[ri(R,6)];i8 a[3]={p[0],p[1],p[2]};shuf(R,a,3);for(int j=0;j<3;j++)TAB[i][j]=a[j];}}
// The dusk. With three Sleepers it draws in the game's order (src/sim/rules.js newNight), so a seed makes the same night
// in both: the draw pile, the Sleepers' colours, their rings (the fourth is the Golem's), each one's start and way, the table,
// the dusk essences. With four Sleepers (V2) the order is the V2 bench's.
static void new_night(S*s,u32*R){memset(s,0,sizeof*s);memset(s->e,-1,24);memset(s->m,-1,24);int i,j;
 if(P.walkers!=3)table_new(R);
 NST=0;static const i8 D0[8][3]={{OPP,0,LEAD},{CHAIN,1,LEAD},{TRIAD,2,LEAD},{CHAIN,0,LEAD},{OPP,1,IRON},{TRIAD,0,IRON},{OPP,2,COPPER},{CHAIN,2,COPPER}};
 for(i=0;i<8;i++){Stone*q=&ST[NST++];memset(q,-1,sizeof*q);q->cyc=0;q->sh=D0[i][0];q->n=SHN[q->sh];for(j=0;j<q->n;j++){q->c[j]=D0[i][1];q->m[j]=D0[i][2];}}
 if(P.mixmetal){static const i8 MX[8][3]={{0,1,-1},{0,1,0},{0,2,0},{0,2,0},{0,1,-1},{0,1,2},{0,2,-1},{0,1,2}};for(i=0;i<8;i++)for(j=0;j<ST[i].n;j++)ST[i].m[j]=MX[i][j];}
 for(i=0;i<NST;i++)s->draw[s->nd++]=i;shuf(R,s->draw,s->nd);
 int empty=-1;
 if(P.walkers==3){i8 cc[3]={0,1,2},rr[4]={0,1,2,3};shuf(R,cc,3);shuf(R,rr,4);empty=rr[3];int k=0;
  for(i=0;i<4;i++)if(i!=empty){s->wr[k]=i;s->wc[k]=cc[k];s->wp[k]=ri(R,SWL[i]);s->wd[k]=ri(R,2)?1:-1;k++;}
  table_new(R);}
 else{i8 c[4]={0,1,2,0};if(P.cols3){c[3]=ri(R,3);shuf(R,c,4);}else{do{for(i=0;i<4;i++)c[i]=ri(R,3);}while(c[0]==c[1]&&c[1]==c[2]&&c[2]==c[3]);}
  for(i=0;i<4;i++){s->wr[i]=i;s->wc[i]=c[i];s->wp[i]=ri(R,SWL[i]);s->wd[i]=ri(R,2)?1:-1;}}
 s->M=P.start;s->H=P.warm;s->resets=P.resets;s->turn=1;s->g=empty>=0?empty:P.nav==0||P.gstart?ri(R,4):HEART;s->front=-1;
 for(i=0;i<P.walkers;i++)instil(s,i,0);dusk_ess(s,R);for(i=0;i<P.sprinkle;i++){int c2=ri(R,24);if(HI[c2]<0&&s->e[c2]<0)s->e[c2]=ri(R,3);}draw_next(s,R);}
