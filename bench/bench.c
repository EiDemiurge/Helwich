#include "bot.h"
#include <stddef.h>
typedef struct{double bf[3],df[3],light,turns,fr,empty,stop,dawnlost,seal[6],rad[3],rn[3],purge,spill,dis[4],burn,pass,move,rot,hrot,open,opencyc,keep,glow,full,clean,rev,pairs,wait,ready,dead,acts,frozen,hotT,gold,miss,hit,draftfit[5],draftn[5],len,deepsum,refr,gl,hitg,opt,pre,purgefr,oc[3],fl[3],sumv;int n;double*L;int big;}Stat;
static const char*SN[6]={"Opposite","Chain","Triad","Trivium","Hexalpha","Corona"};
static int VERB;static const char*ZN="NESWH";
static void dump(const S*s){static const char*EC=".RBG";static const char*MC=".LICG";for(int z=0;z<4;z++){printf(" %c[",ZN[z]);for(int i=0;i<6;i++)printf("%c%c%s",EC[s->e[z*6+i]+1],MC[s->m[z*6+i]+1],HI[z*6+i]>=0?"*":" ");printf("]");}
 printf(" g%c M%d H%d%s gl%d deck%d\n",ZN[s->g],s->M,s->H,s->open?"o":"",s->glow,dsize(s));}

static void draftstat(const S*s,const i8*f,int n,Stat*z){int k=s->boils>4?4:s->boils;z->draftn[k]++;int any=0;for(int j=0;j<n;j++)any|=fitany(s,&ST[f[j]]);z->miss+=!any;z->draftfit[k]+=any;}
static double night(u32 seed,const Style*y,Stat*z,int oracle){
 u32 R=seed*2654435761u+0x9e3779b9u;for(int i=0;i<8;i++)nx(&R);S s;memset(REV,0,sizeof REV);new_night(&s,&R);ST_=y;BR=seed*7919u+13;int cyc=0,cst=1;int hadopen=0;
 if(VERB){for(int m=0;m<4;m++)printf("%c: %d %d %d  ","LICG"[m],TAB[m][0],TAB[m][1],TAB[m][2]);printf("\n");}
 int guard=0;
 while(!s.over&&guard++<200){belief(oracle,y->blind>0);
  int t0=s.turn;Val v0;float bv0;S s0=s;int b0=best_seal(&s,bel,&bv0,&v0);int ready=b0>=0&&T[b0].n==6;int froze0=s.M<=0;int g0=s.glow;int na=0,play=0;int did=0;
  if(ready)z->ready++;if(froze0)z->frozen++;if(s.M>=P.hot)z->hotT++;
  Plan p=decide(&s,0,0);int i=0;
  if(VERB)printf("T%d front %d(%s %c%c)",s.turn,s.front,SN[ST[s.front].sh],"RBG"[ST[s.front].c[0]],"LICG"[ST[s.front].m[0]<0?0:ST[s.front].m[0]]),dump(&s);
  while(i<p.nc){Cmd c=p.cm[i++];
   if(VERB)printf("   %s %d\n",(const char*[]){"","move","rot","heart rot","OPEN","PURGE","pick","cycle","BURN","pass","FREEZE"}[c.c],c.a);
   if(c.c==C_MOVE){pay_act(&s,1);s.g=c.a;z->move++;na++;}
   else if(c.c==C_ROT){rot_ring(&s,s.g,c.a);pay_act(&s,1);z->rot++;na++;}
   else if(c.c==C_HROT){if(!s.open){pay_act(&s,1);na++;}rot_heart(&s,c.a);z->hrot++;}
   else if(c.c==C_OPEN){s.open=s.everopen=1;pay_act(&s,1);z->open++;na++;z->opencyc+=s.tsf+1;if(cyc<3)hadopen=1;}
   else if(c.c==C_PURGE){Pur o[8];purges(&s,o);do_purge(&s,o[c.a],&R);z->purge++;na++;did=1;i8 f[8];int n=boil(&s,&R,f);
     if(n){draftstat(&s,f,n,z);miss(&s,f,n);
      p=decide(&s,f,n);i=0;int ch=p.front<0?0:p.front;if(VERB)printf("   offer %d, take %d\n",n,ch);pick(&s,ch);}else{p=decide(&s,0,0);i=0;}}
   else if(c.c==C_CYCLE){int fam_=ST[s.front].sh==CHAIN||ST[s.front].sh==CORONA?1:ST[s.front].sh==OPP||ST[s.front].sh==TRIVIUM?0:2;int r=do_cycle(&s,c.a,&R,1);if(r>1)z->df[fam_]++;z->dis[r-1]++;if(r==1)z->spill++;if(r==4)z->gold++;play=r==1?1:2;if(r>1){did=1;if(P.boild){i8 f[8];int n=boil(&s,&R,f);if(n){draftstat(&s,f,n,z);FROMDIS=1;miss(&s,f,n);FROMDIS=0;int ch=n>1?choose_offer(&s,f,n):0;if(VERB)printf("   dissolve! offer %d, take %d\n",n,ch);pick(&s,ch);}}}}
   else if(c.c==C_BURN){z->bf[ST[s.front].sh==CHAIN||ST[s.front].sh==CORONA?1:ST[s.front].sh==OPP||ST[s.front].sh==TRIVIUM?0:2]++;if(P.burnrev){const Stone*q=&ST[s.front];for(int j=0;j<q->n;j++)if(q->m[j]>=0&&q->c[j]>=0)REV[q->m[j]][q->c[j]]=1;}do_burn(&s,c.a,&R);z->burn++;play=3;}
   else if(c.c==C_PASS){do_pass(&s,&R);z->pass++;play=4;}
   else if(c.c==C_FREEZE){float tm[4][3];mul_truth(tm);float v;Val w;int b=best_seal(&s,tm,&v,&w);play=5;
     if(b<0){z->empty++;do_freeze(&s,2,-1,0,&R,1);if(VERB)printf("   EMPTY FREEZE\n");}
     else{int lt=(int)floorf(v+1e-3f);if(VERB)printf("   => %s glow %d refr %d pairs %d full %d = %d\n",SN[w.t],w.glow,w.refr,w.pairs,w.full,lt);
      if(c.a==1)z->keep++;else{if(cyc<3){z->rad[cyc]+=lt;z->rn[cyc]++;z->oc[cyc]+=s.everopen;z->fl[cyc]+=t0-cst+1;}z->seal[w.t]++;z->glow+=s.glow;z->full+=w.full;z->clean+=w.clean;z->pairs+=w.pairs;z->deepsum+=s.H<0?-s.H:0;z->refr+=w.refr;z->gl+=w.glow;if(s.everopen)z->big++;}
      do_freeze(&s,c.a==1?1:0,b,lt,&R,1);}
     z->fr++;z->len+=t0-cst+1;cst=t0+1;cyc++;hadopen=0;}
  }
  if(play<5)end_turn(&s,&R);
  z->acts+=na;z->turns++;
  if(play<5&&ready&&!s.over){Val v1;float bv1;int b1=best_seal(&s,bel,&bv1,&v1);if(b1>=0&&bv1<=bv0+.5&&s0.H>0&&!did)z->wait++;}
  if(play==4&&na==0)z->dead++;
 }
 if(s.over==2)z->stop++;if(s.over==3&&s.resets>0){Val w;float v;if(best_seal(&s,bel,&v,&w)>=0&&T[best_seal(&s,bel,0,0)].n==6)z->dawnlost++;}
 for(int m=0;m<4;m++)for(int c=0;c<3;c++)z->rev+=REV[m][c];
 if(VERB)printf("END light %d over %d turn %d\n",s.light,s.over,s.turn);
 z->light+=s.light;z->L[z->n++]=s.light;return s.light;}
static int cmpd(const void*a,const void*b){double x=*(double*)a,y=*(double*)b;return x<y?-1:x>y;}
static Style STY[8]={
 {1,1,1,0,3,14,10,0,1},    // careful: never Purges; takes the Glow it happens to get
 {1.8f,1.5f,1,0,3,14,10,0},// greedy: craves heat and Glow
 {1,1,1,0,3,14,10,0},      // judge
 {.3f,1,1,1,1,3,4,.12f},   // novice: one turn deep, noisy, no table
 {1,1,1,0,2,6,6,.04f},     // learner: two turns deep, a little noisy
 {1,1,1,1,3,14,10,0}};     // blind judge: never uses the table
static const char*BN[8]={"careful","greedy","judge","novice","learner","blind","oracle",""};
static double*LIGHT[8];
static void report(const char*nm,Stat*z){double n=z->n,fr=z->fr?z->fr:1,sc=z->fr-z->keep-z->empty;if(sc<1)sc=1;double*a=malloc(8*z->n);memcpy(a,z->L,8*z->n);qsort(a,z->n,8,cmpd);double m=z->light/n,var=0;for(int i=0;i<z->n;i++)var+=(z->L[i]-m)*(z->L[i]-m);var/=n;
 printf("%-8s light %5.0f cv %.2f p10 %5.0f med %5.0f p90 %5.0f max/med %.1f | cyc %4.0f %4.0f %4.0f | turns %.1f len %.1f fr %.2f\n",nm,m,sqrt(var)/m,a[z->n/10],a[z->n/2],a[z->n*9/10],a[z->n-1]/a[z->n/2],z->rad[0]/(z->rn[0]+1e-9),z->rad[1]/(z->rn[1]+1e-9),z->rad[2]/(z->rn[2]+1e-9),z->turns/n,z->len/fr,z->fr/n);
 printf("   seals O%.0f C%.0f T%.0f Tv%.0f H%.0f K%.0f | opened %.0f%% (turn %.1f) deep %.2f full %.0f%% pairs %.1f refr %.1f glow %.0f (banked %.1f) | keep %.2f empty %.3f stop %.3f dawnlost %.3f\n",100*z->seal[0]/sc,100*z->seal[1]/sc,100*z->seal[2]/sc,100*z->seal[3]/sc,100*z->seal[4]/sc,100*z->seal[5]/sc,100.*z->big/sc,z->opencyc/(z->open+1e-9),z->deepsum/sc,100*z->full/sc,z->pairs/sc,z->refr/sc,z->gl/sc,z->glow/sc,z->keep/n,z->empty/n,z->stop/n,z->dawnlost/n);
 printf("   per night: spill %.1f dis c%.1f m%.1f gold%.2f burn %.1f pass %.1f purge %.1f | move %.1f rot %.1f hrot %.1f | acts/turn %.2f ready %.0f%% wait %.0f%% dead %.0f%% frozen %.0f%% hot %.0f%% cells %.1f\n",z->spill/n,z->dis[1]/n,z->dis[2]/n,z->dis[3]/n,z->burn/n,z->pass/n,z->purge/n,z->move/n,z->rot/n,z->hrot/n,z->acts/z->turns,100*z->ready/z->turns,100*z->wait/z->turns,100*z->dead/z->turns,100*z->frozen/z->turns,100*z->hotT/z->turns,z->rev/n);
 printf("   by family Opp/Chain/Triad: dissolved %.1f %.1f %.1f burned %.1f %.1f %.1f\n",z->df[0]/n,z->df[1]/n,z->df[2]/n,z->bf[0]/n,z->bf[1]/n,z->bf[2]/n);printf("   opened by cycle %.0f%% %.0f%% %.0f%% | cycle length %.1f %.1f %.1f |",100*z->oc[0]/(z->rn[0]+1e-9),100*z->oc[1]/(z->rn[1]+1e-9),100*z->oc[2]/(z->rn[2]+1e-9),z->fl[0]/(z->rn[0]+1e-9),z->fl[1]/(z->rn[1]+1e-9),z->fl[2]/(z->rn[2]+1e-9));printf(" misses %.1f draft fit:",z->miss/n);for(int i=1;i<5;i++)printf(" #%d %.0f%%(%.1f)",i,100*z->draftfit[i]/(z->draftn[i]+1e-9),z->draftn[i]/n);printf("\n");free(a);}
static void paired(int a,int b,int n){double d=0,v=0,ma=0,mb=0;int w=0;for(int i=0;i<n;i++){double x=LIGHT[a][i]-LIGHT[b][i];d+=x;ma+=LIGHT[a][i];mb+=LIGHT[b][i];w+=x>0;}d/=n;for(int i=0;i<n;i++){double x=LIGHT[a][i]-LIGHT[b][i]-d;v+=x*x;}v=sqrt(v/n/n);printf("  %s vs %s %+.1f%% (+-%.1f) wins %.0f%%\n",BN[a],BN[b],100*d*n/mb,100*v*n/mb,100.*w/n);}
// Parallel runs (pbench.py): out=FILE saves each bot's raw totals and lights; merge=A,B,… adds parts back up, in the order given (= seed order).
// Every total is a sum of whole numbers, so a merged report matches a single run exactly.
static const char*OUT,*MERGE;
static void write_part(const Stat*Z,int bots){FILE*f=fopen(OUT,"wb");if(!f){fprintf(stderr,"? out %s\n",OUT);exit(1);}
 for(int b=0;b<7;b++)if(bots>>b&1){fwrite(&b,sizeof b,1,f);fwrite(&VBAR,sizeof VBAR,1,f);fwrite(&Z[b],sizeof*Z,1,f);fwrite(Z[b].L,8,Z[b].n,f);}
 fclose(f);}
static void merge_parts(Stat*Z,int*bots,int*n){char*buf=strdup(MERGE);*bots=0;
 for(char*p=strtok(buf,",");p;p=strtok(0,",")){FILE*f=fopen(p,"rb");if(!f){fprintf(stderr,"? part %s\n",p);exit(1);}int b;Stat r;
  while(fread(&b,sizeof b,1,f)==1){Stat*z=&Z[b];if(fread(&VBAR,sizeof VBAR,1,f)!=1||fread(&r,sizeof r,1,f)!=1){fprintf(stderr,"? short part %s\n",p);exit(1);}
   z->L=realloc(z->L,8*(z->n+r.n));if(fread(z->L+z->n,8,r.n,f)!=(size_t)r.n){fprintf(stderr,"? short part %s\n",p);exit(1);}
   double*d=(double*)z;const double*e=(const double*)&r;for(size_t k=0;k<offsetof(Stat,n)/sizeof(double);k++)d[k]+=e[k];z->n+=r.n;z->big+=r.big;*bots|=1<<b;}
  fclose(f);}
 free(buf);if(!*bots){fprintf(stderr,"? no parts\n");exit(1);}*n=Z[__builtin_ctz(*bots)].n;}
int main(int c,char**v){P_args(c,v);int n=100,s0=1000,bots=7;int seed=0;const char*tag="";int ccal=1;
 for(int i=1;i<c;i++){char*q=strchr(v[i],'=');if(!q)continue;if(P_set(v[i]))continue;if(!strcmp(v[i],"fast=1")){for(int j=0;j<6;j++){STY[j].W=10;STY[j].K=8;if(STY[j].depth>2)STY[j].depth=2;}}else if(!strncmp(v[i],"n=",2))n=atoi(q+1);else if(!strncmp(v[i],"s0=",3))s0=atoi(q+1);else if(!strncmp(v[i],"bots=",5))bots=atoi(q+1);else if(!strncmp(v[i],"verb=",5)){VERB=1;seed=atoi(q+1);}else if(!strncmp(v[i],"tag=",4))tag=q+1;else if(!strncmp(v[i],"out=",4))OUT=q+1;else if(!strncmp(v[i],"merge=",6)){MERGE=q+1;ccal=0;}else if(!strncmp(v[i],"vbar=",5)){VBAR=atof(q+1);ccal=0;}else if(v[i][0]=='w'&&v[i][1]>='0'&&v[i][1]<='9')WT[atoi(v[i]+1)]=atof(q+1);else if(!strncmp(v[i],"depth=",6)){for(int j=0;j<3;j++)STY[j].depth=atoi(q+1);}else if(!strncmp(v[i],"W=",2)){for(int j=0;j<3;j++)STY[j].W=atoi(q+1);}else if(!strncmp(v[i],"K=",2)){for(int j=0;j<3;j++)STY[j].K=atoi(q+1);}else{fprintf(stderr,"? %s\n",v[i]);return 1;}}
 geo_init();seals_init();bots_alloc();
 if(ccal){VERB^=0;int vb=VERB;VERB=0;for(int k=0;k<2;k++){Stat z;memset(&z,0,sizeof z);z.L=calloc(64,8);for(int i=0;i<16;i++)night(90000+i,&STY[4],&z,0);double f=z.light/(z.fr+1e-9);if(f<20)f=20;VBAR=f;}VERB=vb;}
 if(VERB){Stat z;memset(&z,0,sizeof z);z.L=calloc(8,8);for(int b=0;b<7;b++)if(bots>>b&1){printf("### %s\n",BN[b]);night(seed,&STY[b==6?2:b],&z,b==6);}return 0;}
 static Stat Z[7];if(MERGE)merge_parts(Z,&bots,&n);
 if(!OUT){const char*d=P_diff();printf("== %s vbar %.0f n %d | rules %s%s%s\n",tag,VBAR,n,RULESET,*d?": ":"",d);}clock_t t=clock();
 for(int b=0;b<7;b++)if(bots>>b&1){Stat*z=&Z[b];if(!MERGE){z->L=calloc(n,8);for(int i=0;i<n;i++)night(s0+i,&STY[b==6?2:b],z,b==6);}if(OUT)continue;
  report(BN[b],z);LIGHT[b]=z->L;if(getenv("DUMP")){char fn[200];sprintf(fn,"%s/%s.lights",getenv("DUMP"),BN[b]);FILE*f=fopen(fn,"w");for(int i=0;i<n;i++)fprintf(f,"%.0f\n",z->L[i]);fclose(f);}}
 if(OUT){write_part(Z,bots);return 0;}
 if((bots&3)==3)paired(1,0,n);if((bots&5)==5)paired(2,0,n);if((bots&6)==6)paired(2,1,n);if((bots&68)==68)paired(6,2,n);if((bots&36)==36)paired(2,5,n);
 if(!MERGE)printf("  time %.0fs\n",(double)(clock()-t)/CLOCKS_PER_SEC);return 0;}
