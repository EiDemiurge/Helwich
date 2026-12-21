#include "engine.h"
#include <time.h>
// command codes for macros
enum{C_MOVE=1,C_ROT,C_HROT,C_OPEN,C_PURGE,C_PICK,C_CYCLE,C_BURN,C_PASS,C_FREEZE};
typedef struct{i8 c,a;}Cmd;
typedef struct{S s;float v;int16_t root;i8 nc;Cmd cm[12];}Node;
typedef struct{float glow,heat,seal,blind;int depth,W,K;float noise;int nomill,noopen;}Style;
// evaluation weights (tuned on the judge)
static float WT[12]={3.0f,.42f,.574f,.21f,.235f,.042f,.126f,.979f,2.1f,.4f,.03f,.03f};
static float VBAR=700;
static u32 BR=77;                                     // the bots' own randomness
static float bel[4][3];
static const int ROWS[6][6][3]; 
static void belief(int oracle,int blind){ // expected multipliers given what is revealed
 for(int m=0;m<4;m++){float w[3]={0},tot=0;
  for(int p=0;p<6;p++){static const i8 pm[6][3]={{0,1,2},{0,2,1},{1,0,2},{1,2,0},{2,0,1},{2,1,0}};
   for(int q=0;q<6;q++){i8 a[3];int ok=1;for(int i=0;i<3;i++)a[i]=PAT[p][pm[q][i]];
    if(!blind)for(int i=0;i<3;i++)if((oracle||REV[m][i])&&a[i]!=TAB[m][i])ok=0;
    if(ok){tot++;for(int i=0;i<3;i++)w[i]+=a[i]==2?P.hi:a[i];}}}
  for(int i=0;i<3;i++)bel[m][i]=P.tabmul?w[i]/tot:1;}}
static const Style*ST_;
static inline float turns_to_freeze(const S*s){if(s->H<=0)return 0;
 if(s->open){if(s->M<0)return (s->H+P.openrate-1)/P.openrate;float t=(float)(s->M+1)/coldloss(s);float h=s->H;if(h<s->M)h=s->M;return t+(h>0?h*.25f:0);}
 float r=P.closedrate,h=s->H;if(s->M<=0)return ceilf(h/r);float hi=h-s->M;if(hi<0)hi=0;return hi/r+(h-hi)*.75f;}
static float future(int cycles,float TL){if(cycles<=0||TL<=2)return 0;float L=TL/cycles;float x=L/8.5f;if(x>1.15f)x=1.15f;return cycles*VBAR*powf(x,WT[8]);}
static u32 CRN=1;                                     // same sampled stirs for every branch of one decision
static int fitat(const S*s,const Stone*q,int g){S z;memcpy(z.e,s->e,48);z.g=g;for(int k=0;k<6;k++)if(match(&z,q,k))return 1;return 0;}
static int fitany(const S*s,const Stone*q){for(int g=0;g<4;g++)if(fitat(s,q,g))return 1;return 0;}
// a miss: none of the offered stones matches anywhere on the machine -> the stored Glow boils away
static int MISS_;
static int FROMDIS;                                   // this boil comes from a Dissolve (safedis: no Glow lost)
static void miss(S*s,const i8*f,int n){MISS_=0;for(int i=0;i<n;i++)if(fitany(s,&ST[f[i]]))return;MISS_=1;if(P.safedis&&FROMDIS)return;if(P.misscost==1)s->glow/=2;else if(P.misscost==2)s->glow=0;}
static void samp_boil(S*s){i8 f[8];u32 r=CRN*31u+s->boils*977u+s->nd*13u+5u;nx(&r);nx(&r);int n=boil(s,&r,f);if(!n)return;miss(s,f,n);int bi=0,bv=-1;
 for(int i=0;i<n;i++){const Stone*q=&ST[f[i]];int v=q->n;if(s->g!=HEART&&fitat(s,q,s->g))v+=40;else for(int g=0;g<4;g++)if(g!=s->g&&adj(s->g,g)&&fitat(s,q,g)){v+=20;break;}if(v>bv){bv=v;bi=i;}}
 pick(s,bi);}
#define NV 48
static float MK[18][NV] __attribute__((aligned(32))),MKC[18][NV] __attribute__((aligned(32))),INVN[NV],TG[NV],TR[NV];static int32_t USED[NV];
static void vec_init(void){if(NT!=NV){fprintf(stderr,"NT %d\n",NT);exit(1);}memset(MK,0,sizeof MK);memset(MKC,0,sizeof MKC);for(int t=0;t<NT;t++){INVN[t]=1.f/T[t].n;TG[t]=SG[T[t].t];TR[t]=SR[T[t].t];USED[t]=0;
  for(int j=0;j<T[t].n;j++){int i=T[t].s[j],c=T[t].c[j];MK[i*3+c][t]=1;MKC[i*3+c][t]=T[t].cw[c];USED[t]|=1<<i;}}}
static float pot(const S*s){if(s->over)return s->light;
 const Style*y=ST_;float av[18],gl[18],rf[18],cp[18],gx[18];int i,c,occ=0,mm=0,any=0,anyc=0,anygold=0;
 float r0=(s->everopen?0:P.sealed)+(s->H<0?-s->H*P.deepmul:0)+WT[9],g0=y->glow*s->glow;
 for(i=0;i<6;i++){int cell=HC[i],r=cell/6*6,sl=cell-r,m=s->m[cell];const i8*e=s->e+r;
  if(m>=0)mm|=1<<i;if(m>=0||s->e[cell]>=0)occ|=1<<i;
  for(c=0;c<3;c++){float a=WT[4];if(s->e[cell]==c)a=1;else if(e[(sl+1)%6]==c||e[(sl+5)%6]==c)a=WT[1];
   else if(e[(sl+2)%6]==c||e[(sl+4)%6]==c)a=WT[2];else if(e[(sl+3)%6]==c)a=WT[3];int k=i*3+c;av[k]=a;
   gl[k]=rf[k]=cp[k]=gx[k]=0;if(m>=0){any=1;float u=bel[m][c];gl[k]=P.pairglow;if(m==LEAD)gl[k]+=P.lead*u;else if(m==IRON)rf[k]=u;else if(m==COPPER){cp[k]=u;anyc=1;}else{gx[k]=.5f*u;anygold=1;}}
   if((P.iiref||P.iiglow)&&s->e[cell]==c&&s->t[cell]){any=1;gl[k]+=P.iiglow;rf[k]+=P.iiref;}}}
 float p[NV] __attribute__((aligned(32))),ms[NV] __attribute__((aligned(32))),g[NV] __attribute__((aligned(32))),r[NV] __attribute__((aligned(32))),x[NV] __attribute__((aligned(32))),v[NV] __attribute__((aligned(32)));int t;
 for(t=0;t<NV;t++){p[t]=0;ms[t]=0;g[t]=TG[t]+g0;r[t]=TR[t]+r0;x[t]=1;}
 for(int k=0;k<18;k++){float a=av[k],q=a<1;const float*mk=MK[k];for(t=0;t<NV;t++){p[t]+=a*mk[t];ms[t]+=q*mk[t];}
  if(any&&(gl[k]!=0||rf[k]!=0)){float gk=gl[k],rk=rf[k];for(t=0;t<NV;t++){g[t]+=gk*mk[t];r[t]+=rk*mk[t];}
   if(anyc&&cp[k]!=0){float ck=cp[k];const float*mc=MKC[k];for(t=0;t<NV;t++)r[t]+=ck*mc[t];}
   if(anygold&&gx[k]!=0){float ck=gx[k];for(t=0;t<NV;t++)x[t]+=ck*mk[t];}}}
 float tf=turns_to_freeze(s);int TL=P.dawn-s->turn+1;float full=P.full,lg=WT[7]-1;
 for(t=0;t<NV;t++){float q=p[t]*INVN[t];int u=USED[t];float b=(!(occ&~u)&&(mm&u)==u)?full:0;float need=ms[t]*.7f;need=need>tf?need:tf;
  float w=g[t]*(r[t]+b)*x[t]*q*q*q*(1+lg*need);w=need>TL-1?(need>TL?0:w*.3f):w;v[t]=w;}
 float best=0;for(t=0;t<NV;t++)best=v[t]>best?v[t]:best;
 float f=future(s->resets-1,TL-1-tf);
 int lm=0;for(i=0;i<24;i++)if(s->m[i]>=0&&HI[i]<0)lm+=s->m[i]==LEAD?2:3;
 float hm=s->M>0?sqrtf(s->M):s->M*.6f;
 float z=s->light+y->seal*best+f+VBAR*(WT[5]*.33f*(lm>12?12:lm)+WT[6]*y->heat*hm+WT[11]*.2f*(dsize(s)>6?6:dsize(s)));
 if(y->noise)z*=1+y->noise*((int)(nx(&BR)%2001)-1000)/1000.f;
 return z;}
typedef struct{float v;int i;}VI;
static int cmpv(const void*a,const void*b){float x=((VI*)a)->v,y=((VI*)b)->v;return x<y?1:x>y?-1:((VI*)a)->i-((VI*)b)->i;}
static u32 hs(const S*s){u32 h=2166136261u;const i8*p=s->e;for(int i=0;i<48;i++)h=(h^(uint8_t)p[i])*16777619u;if(P.two||P.twospill)for(int i=0;i<24;i++)h=(h^(uint8_t)(s->t[i]&&s->e[i]>=0))*16777619u;h=(h^(uint8_t)s->g)*16777619u;h=(h^(uint8_t)(s->M+9))*16777619u;h=(h^(uint8_t)(s->H+9))*16777619u;h=(h^(uint8_t)s->front)*16777619u;h=(h^(uint8_t)s->acts)*16777619u;h=(h^(uint8_t)s->open)*16777619u;h=(h^(uint16_t)s->glow)*16777619u;h=(h^(uint8_t)s->nc)*16777619u;return h;}
// keep the best W, unique
static int trim(Node*b,int n,int W){static VI vi[70000];static Node tmp[300];u32 h[300];int k=0,i,j;if(W>290)W=290;
 for(i=0;i<n;i++){vi[i].v=b[i].v;vi[i].i=i;}
 if(n>1){if(n>400){ // partial: raise a threshold first
   }qsort(vi,n,sizeof(VI),cmpv);}
 for(i=0;i<n&&k<W;i++){const Node*q=&b[vi[i].i];u32 x=hs(&q->s);int d=0;for(j=0;j<k;j++)if(h[j]==x){d=1;break;}if(d)continue;h[k]=x;tmp[k++]=*q;}
 memcpy(b,tmp,k*sizeof(Node));return k;}
#define PUT(code,arg) {q.nc=p->nc;memcpy(q.cm,p->cm,sizeof q.cm);if(q.nc<12){q.cm[q.nc].c=code;q.cm[q.nc].a=arg;q.nc++;}q.v=pot(&q.s);out[n++]=q;}
// one layer of golem actions. purge: 0 no, 1 sampled draft
static int golem_step(const Node*p,Node*out,int purge){int n=0,d;Node q;const S*s=&p->s;q.root=p->root;
 if(can_act(s,1)){
  for(int z=0;z<5;z++)if(adj(s->g,z)&&(P.atheart||z!=HEART||P.nav)){q.s=*s;pay_act(&q.s,1);q.s.g=z;PUT(C_MOVE,z)}
  if(s->g!=HEART)for(d=-1;d<2;d+=2){q.s=*s;if(rot_ring(&q.s,s->g,d)){pay_act(&q.s,1);PUT(C_ROT,d)}}
  if(!P.noheartrot&&(s->g==HEART||!P.atheart)&&!s->open&&can_rot_heart(s))for(d=-1;d<2;d+=2){q.s=*s;rot_heart(&q.s,d);pay_act(&q.s,1);PUT(C_HROT,d)}
  if(!P.noopen&&!s->open&&(s->g==HEART||!P.atheart)){q.s=*s;q.s.open=q.s.everopen=1;pay_act(&q.s,1);PUT(C_OPEN,0)}
 }
 if(s->open&&(s->g==HEART||!P.atheart)&&can_rot_heart(s))for(d=-1;d<2;d+=2){q.s=*s;rot_heart(&q.s,d);PUT(C_HROT,d)}
 if(purge&&can_act(s,P.purgecost)){Pur o[8];int k=purges(s,o);for(int i=0;i<k;i++){q.s=*s;do_purge(&q.s,o[i],&BR);samp_boil(&q.s);PUT(C_PURGE,i)}}
 return n;}
static int prefixes(const Node*p,Node*pre,int K,int purge){int n=1,lo=0,hi=1;pre[0]=*p;pre[0].v=pot(&p->s);
 for(int l=0;l<5;l++){int b=hi;n=hi;for(int i=lo;i<hi;i++)n+=golem_step(&pre[i],pre+n,purge);int k=trim(pre+b,n-b,K);lo=b;hi=b+k;if(!k)break;}
 return trim(pre,hi,K*3);}
static float freeze_value(const S*s,int*ch,int*bi,int*lt){float v;Val w;int b=freeze_seal(s,bel,&v,&w);*bi=b;*ch=2;*lt=0;int TL=P.dawn-s->turn;
 if(b<0){return s->light+future(s->resets-1,TL);}
 S z=*s;z.glow=0;float gv=v;if(ST_->glow!=1)gv=seal_val(s,&T[b],bel,0,ST_->glow,0);
 float sv=s->light+ST_->seal*gv+future(s->resets-1,TL)+VBAR*.02f*w.pairs;
 *ch=0;*lt=(int)v;
 if(P.forcekeep){if(s->resets==P.resets&&dsize(s)<P.deckcap)*ch=1;return sv;}if(!P.nokeep&&dsize(s)<P.deckcap){int cl=s->resets-1;float kv=s->light+v*P.keepmul/100.f+future(cl,TL)+VBAR*.065f*w.pairs*cl;if(kv>sv&&cl>0){*ch=1;return kv;}}
 return sv;}
typedef struct{float v;i8 nc;Cmd cm[12];int front;}Plan;
static Node*B0,*PRE,*OUTB,*ROOTS;
#define MXB 60000
// plan from s with the known queue. fr/nf: stones on offer (after a Purge), else the front
static Plan plan(const S*s,int depth,int W,int K,const i8*fr,int nf){
 Plan bp;bp.v=-1e9;bp.nc=0;bp.front=-1;Node*B=B0;int n=1,nr=0;B[0].s=*s;B[0].nc=0;B[0].root=-1;B[0].v=0;
 for(int d=0;d<depth;d++){int no=0;
  for(int bi=0;bi<n;bi++){if(B[bi].s.over){if(B[bi].v>bp.v){Node*r=&ROOTS[B[bi].root];bp.v=B[bi].v;bp.nc=r->nc;memcpy(bp.cm,r->cm,sizeof bp.cm);bp.front=r->s.last;}continue;}int np=prefixes(&B[bi],PRE,d?K*2/3+1:K,d>0&&!ST_->nomill);
   for(int i=0;i<np;i++){Node*p=&PRE[i];
    if(can_freeze(&p->s)){int ch,b,lt;float v=freeze_value(&p->s,&ch,&b,&lt);v*=powf(.995f,d);
      if(v>bp.v){bp.v=v;if(d==0){bp.nc=p->nc;memcpy(bp.cm,p->cm,sizeof bp.cm);bp.cm[bp.nc].c=C_FREEZE;bp.cm[bp.nc++].a=ch;bp.front=-1;}else{Node*r=&ROOTS[p->root];bp.nc=r->nc;memcpy(bp.cm,r->cm,sizeof bp.cm);bp.front=r->s.last;}}}
    if(no>MXB-400)break;
    int offers=d==0&&nf>0?nf:1;
    for(int o=0;o<offers;o++){S base=p->s;if(d==0&&nf>0){base.last=o;pick(&base,o);}
     if(base.front<0)continue;const Stone*q=&ST[base.front];
     #define END(code,arg,cond) {Node*z=&OUTB[no];z->s=base;S*s=&z->s;u32 rr=CRN*2654435761u+s->turn*40503u+1;nx(&rr);nx(&rr);cond;end_turn(s,&rr);z->root=p->root;z->nc=p->nc;memcpy(z->cm,p->cm,sizeof z->cm);if(z->nc<12){z->cm[z->nc].c=code;z->cm[z->nc].a=arg;z->nc++;}z->v=pot(&z->s);no++;}
     if(!P.nopass)END(C_PASS,0,do_pass(s,&rr))
     if(can_play(&p->s)){for(int k=0;k<6;k++){int mt=match(&base,q,k);if(!mt&&(P.nospill||(q->sh==OPP&&k>2&&0)))continue;if(mt&&P.nodis)continue;if(!mt&&q->sh==TRIAD&&k>1)continue;if(!mt&&q->sh==OPP&&k>2)continue;END(C_CYCLE,k,if(do_cycle(s,k,&rr,0)>1&&P.boild){FROMDIS=1;samp_boil(s);FROMDIS=0;})}
      if(!P.noburn&&dsize(&base)>P.deckfloor)for(int k=0;k<6;k++){if(q->sh==TRIAD&&k>1)continue;if(q->sh==OPP&&k>2)continue;END(C_BURN,k,do_burn(s,k,&rr))}}}}
   if(no>MXB-400)break;}
  if(!no)break;
  n=trim(OUTB,no,W);memcpy(B,OUTB,n*sizeof(Node));
  if(d==0)for(int i=0;i<n;i++){ROOTS[nr]=B[i];B[i].root=nr++;}
  if(d==depth-1){if(B[0].v*.98f>bp.v){Node*r=&ROOTS[B[0].root];bp.v=B[0].v*.98f;bp.nc=r->nc;memcpy(bp.cm,r->cm,sizeof bp.cm);bp.front=r->s.last;}}}
 return bp;}
static void determinize(S*s){ // hide what the player can't see: all but the next 2 stones
 int vis=s->nd<2?s->nd:2;shuf(&BR,s->draw,s->nd-vis);}
static Plan decide(const S*s0,const i8*fr,int nf){const Style*y=ST_;S s=*s0;s.last=-1;CRN=nx(&BR);if(!nf)determinize(&s);
 Plan best=plan(&s,y->depth,y->W,y->K,fr,nf);
 if(P.nopurge||y->nomill)return best;
 // Purge roots: value = mean over sampled drafts
 static Node pre[4000];Node r;r.s=s;r.nc=0;r.root=-1;if(nf){pick(&r.s,0);}
 int np=prefixes(&r,pre,y->K,0);Node cand[64];int nc=0;
 for(int i=0;i<np&&nc<60;i++){const S*p=&pre[i].s;if(!can_act(p,P.purgecost))continue;Pur o[8];int k=purges(p,o);for(int j=0;j<k&&nc<60;j++){Node*c=&cand[nc];*c=pre[i];u32 tmp=BR;do_purge(&c->s,o[j],&tmp);if(c->nc<12){c->cm[c->nc].c=C_PURGE;c->cm[c->nc++].a=j;}c->v=pot(&c->s);nc++;}}
 if(!nc)return best;int k=trim(cand,nc,3);int SM=4;Plan b2=plan(&s,2,y->W/2+2,y->K*2/3+2,fr,nf);float bar=b2.v*(1+WT[10]);float bst=bar;
 for(int i=0;i<k;i++){float v=0;for(int j=0;j<SM;j++){S z=cand[i].s;i8 f[8];int n=boil(&z,&BR,f);miss(&z,f,n);CRN=nx(&BR);Plan q=plan(&z,2,y->W/2+2,y->K*2/3+2,f,n);v+=q.v;}v/=SM;
  if(v>bst){bst=v;best.v=v;best.nc=cand[i].nc;memcpy(best.cm,cand[i].cm,sizeof best.cm);best.front=nf?0:-1;}}
 return best;}
// after a Dissolve: which of the offered stones becomes the next front?
static float OFFV[8];static int NOFFV;                // each offer's value in the last choose_offer (for replay captions)
static int choose_offer(const S*s0,const i8*f,int n){int bi=0;float bv=-1e9;CRN=nx(&BR);NOFFV=0;for(int i=0;i<n;i++){S z=*s0;pick(&z,i);end_turn(&z,&BR);if(z.over)return 0;Plan q=plan(&z,ST_->depth>1?2:1,ST_->W/2+2,ST_->K*2/3+2,0,0);OFFV[NOFFV++]=q.v;if(q.v>bv){bv=q.v;bi=i;}}return bi;}
static void bots_alloc(void){vec_init();B0=malloc(sizeof(Node)*2000);PRE=malloc(sizeof(Node)*20000);OUTB=malloc(sizeof(Node)*MXB);ROOTS=malloc(sizeof(Node)*2000);}
