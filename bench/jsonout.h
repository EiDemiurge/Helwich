// The bench's state and commands as JSON (trace format v8), and the v8 digest. Include after engine.h.
// Ids in JSON are the engine's stone index + 1 (0 = none); test/conformance/README.md has the digest's order.
static const char*SEALNAME[6]={"opposite","chain","triad","trivium","hexalpha","corona"};
// a spec command: m move z | r rot d | h heart rot d | o open | p purge mask (b pays) | k pick i | c cycle rot | b burn rot | x pass | f freeze choice
typedef struct{char t;int a,b;}Act;
static int cmdstr(char*b,Act a){
 switch(a.t){case 'm':return sprintf(b,"{\"type\":\"move\",\"to\":%d}",a.a);case 'r':case 'h':return sprintf(b,"{\"type\":\"rotate\",\"dir\":%d}",a.a);
 case 'o':return sprintf(b,"{\"type\":\"open\"}");case 'p':{int n=sprintf(b,"{\"type\":\"purge\",\"cols\":[");int f=1;for(int c=0;c<3;c++)if(a.a>>c&1){n+=sprintf(b+n,"%s%d",f?"":",",c);f=0;}return n+sprintf(b+n,"]}");}
 case 'k':return sprintf(b,"{\"type\":\"pick\",\"i\":%d}",a.a);case 'c':return sprintf(b,"{\"type\":\"cycle\",\"rot\":%d}",a.a);case 'b':return sprintf(b,"{\"type\":\"burn\",\"rot\":%d}",a.a);
 case 'x':return sprintf(b,"{\"type\":\"pass\"}");
 case 'f':return sprintf(b,"{\"type\":\"freeze\",\"choice\":\"%s\"}",(const char*[]){"sacrifice","keep","empty"}[a.a]);}
 b[0]=0;return 0;}
static void cmdjs(FILE*o,Act a){char b[96];cmdstr(b,a);fputs(b,o);}
// a II counts only where an essence lies (an emptied hex keeps a stale t in both engines)
static inline int tII(const S*s,int i){return s->t[i]&&s->e[i]>=0;}
static u32 H_;static inline void mix(int v){H_=(H_^(u32)v)*16777619u;}
static u32 digest8(const S*s,u32 R){H_=2166136261u;for(int i=0;i<24;i++)mix(s->e[i]);for(int i=0;i<24;i++)mix(s->m[i]);for(int i=0;i<24;i++)mix(tII(s,i));
 mix(s->g);mix(s->M);mix(s->H);mix(s->open);mix(s->acts);mix(s->tsf);mix(s->turn);mix(s->resets);mix(s->boils);mix(s->glow);mix(s->light);mix(s->over);
 mix(P.walkers);for(int i=0;i<P.walkers;i++){mix(s->wr[i]);mix(s->wp[i]);mix(s->wc[i]);mix(s->wd[i]);mix(s->wk[i]);}
 mix(s->front+1);mix(s->nd);for(int i=0;i<s->nd;i++)mix(s->draw[i]+1);mix(s->nc);for(int i=0;i<s->nc;i++)mix(s->disc[i]+1);
 for(int m=0;m<4;m++)for(int c=0;c<3;c++)mix(REV[m][c]);for(int i=0;i<NST;i++)mix(ST[i].cyc);mix((int)R);return H_;}
static void js_arr(FILE*o,const char*n,const i8*a,int k,int add){fprintf(o,"\"%s\":[",n);for(int i=0;i<k;i++)fprintf(o,"%s%d",i?",":"",a[i]+add);fprintf(o,"]");}
// the full state. start=1 adds what a replay needs to build the night: the hidden table and every stone
static void js_state(FILE*o,const S*s,u32 R,int start){i8 t[24];for(int i=0;i<24;i++)t[i]=tII(s,i);
 fprintf(o,"{");js_arr(o,"e",s->e,24,0);fprintf(o,",");js_arr(o,"m",s->m,24,0);fprintf(o,",");js_arr(o,"t",t,24,0);
 fprintf(o,",\"zone\":%d,\"machine\":%d,\"warmth\":%d,\"open\":%d,\"acts\":%d,\"sinceFreeze\":%d,\"turn\":%d,\"resets\":%d,\"boils\":%d,\"glow\":%d,\"light\":%d,",s->g,s->M,s->H,s->open,s->acts,s->tsf,s->turn,s->resets,s->boils,s->glow,s->light);
 fprintf(o,"\"walkers\":[");for(int i=0;i<P.walkers;i++)fprintf(o,"%s{\"ring\":%d,\"ptr\":%d,\"col\":%d,\"dir\":%d,\"daimon\":%d}",i?",":"",s->wr[i],s->wp[i],s->wc[i],s->wd[i],s->wk[i]);
 fprintf(o,"],\"front\":%d,",s->front+1);js_arr(o,"draw",s->draw,s->nd,1);fprintf(o,",");js_arr(o,"discard",s->disc,s->nc,1);
 fprintf(o,",\"revealed\":[");for(int m=0;m<4;m++)fprintf(o,"%s[%d,%d,%d]",m?",":"",REV[m][0],REV[m][1],REV[m][2]);
 fprintf(o,"],\"cycled\":[");for(int i=0;i<NST;i++)fprintf(o,"%s%d",i?",":"",ST[i].cyc);fprintf(o,"]");
 if(start){fprintf(o,",\"table\":[");for(int m=0;m<4;m++)fprintf(o,"%s[%d,%d,%d]",m?",":"",TAB[m][0],TAB[m][1],TAB[m][2]);
  fprintf(o,"],\"stones\":[");for(int i=0;i<NST;i++){const Stone*q=&ST[i];fprintf(o,"%s{\"id\":%d,\"seal\":\"%s\",",i?",":"",i+1,SEALNAME[q->sh]);js_arr(o,"cols",q->c,q->n,0);fprintf(o,",");js_arr(o,"metals",q->m,q->n,0);fprintf(o,"}");}
  fprintf(o,"]");}
 fprintf(o,",\"rng\":%u,\"end\":\"%s\"}",R,(const char*[]){"","resets","stop","dawn"}[s->over]);}
// the switches in effect, as a JSON object of every parameter that differs from the default
static void js_switches(FILE*o){char b[1024];strcpy(b,P_diff());fprintf(o,"{");int f=1;
 for(char*t=strtok(b," ");t;t=strtok(0," ")){char*q=strchr(t,'=');*q=0;fprintf(o,"%s\"%s\":%s",f?"":",",t,q+1);f=0;}fprintf(o,"}");}
