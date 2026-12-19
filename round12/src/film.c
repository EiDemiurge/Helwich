// Old-film glimpses: black sea, glass. Ray-marched plates, 12 fps, then a film treatment in the same pass.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}v3; typedef unsigned char u8;
static inline v3 V(float a,float b,float c){return (v3){a,b,c};} static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline v3 mul(v3 a,float k){return V(a.x*k,a.y*k,a.z*k);} static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline v3 nor(v3 a){return mul(a,1/sqrtf(dot(a,a)));} static inline v3 cr(v3 a,v3 b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x){return x<0?0:x>1?1:x;} static inline float sm(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static inline float hs(int x,int y){unsigned h=x*374761393u+y*668265263u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffffff)/16777216.f;}
static float ns(float x,float y){int i=floorf(x),j=floorf(y);float u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hs(i,j)*(1-u)+hs(i+1,j)*u)*(1-v)+(hs(i,j+1)*(1-u)+hs(i+1,j+1)*u)*v;}
static float fb(float x,float y){return .5f*ns(x,y)+.3f*ns(x*2.1f,y*2.1f+7)+.2f*ns(x*4.3f+3,y*4.3f);}
int W,H,SH;float T; // time 0..1 in the shot
// ---- distance fields
static inline float box(v3 p,float a,float b,float c){float x=fabsf(p.x)-a,y=fabsf(p.y)-b,z=fabsf(p.z)-c;float m=fmaxf(x,fmaxf(y,z));float X=fmaxf(x,0),Y=fmaxf(y,0),Z=fmaxf(z,0);return fminf(m,0)+sqrtf(X*X+Y*Y+Z*Z);}
static inline float hexp(float x,float z,float r){x=fabsf(x);z=fabsf(z);return fmaxf(x*.866025f+z*.5f,z)-r;}
static float person(v3 p){ // upright, arms at the sides, feet at 0, height 1.8
  float y=p.y,x=fabsf(p.x),z=p.z; float w= y<.9f? .105f+.075f*sm(0,.9f,y) : y<1.38f? .18f+.055f*sm(.9f,1.36f,y) : .235f*sqrtf(cl(1-(y-1.38f)/.12f)); if(y>1.46f)w=fmaxf(w,.052f);
  float b=sqrtf(x*x+z*z*1.6f)-w; b=fmaxf(b,fmaxf(-y,y-1.60f)); float q=sqrtf(x*x*1.3f+z*z+(y-1.68f)*(y-1.68f)*.75f)-.112f; return fminf(b,q)*.7f;}
static _Thread_local int MIR; // the reflection is marched with its own rules
static float slabs(v3 p){ // a row of glass, one equal step apart
  float s=15; float k=roundf(p.x/s); if(k<-5)k=-5; if(k>5)k=5; if(!MIR&&k==1) k=p.x>s?2:0; v3 q=V(p.x-k*s,p.y-8.2f,p.z); return box(q,2.1f,8.2f,.55f);}
static float cliff(v3 p){ // hexagonal columns, tops stepping
  float s=3.1f; float gx=p.x/(s*.866f*1.0f); int i0=floorf(gx); float b=1e9; for(int i=i0-0;i<=i0+1;i++)for(int j=-1;j<=1;j++){float oz=(i&1)*.5f; float zc=floorf(p.z/s-oz+.5f)+j; float cx=i*s*.866f,cz=(zc+oz)*s; float h=hs(i+50,(int)zc+90); float top=-30; if(cz>0) top=(cz*1.35f+ h*7.f - fabsf(cx)*.06f); if(cz>42) top=60; float d=hexp(p.z-cz,p.x-cx,s*.5f-.06f); float dy=p.y-top; d=fmaxf(d,dy); if(d<b)b=d;} return b*.75f;}
static float tower(v3 p){ float r=1.7f-.055f*p.y+ (p.y>16?.55f:0); float d=fmaxf(hexp(p.x,p.z,r),p.y-18.5f); float s=fmaxf(hexp(p.x,p.z,fmaxf(.05f,(26-p.y)*.2f)),fmaxf(18.5f-p.y,p.y-26)); float w=fmaxf(hexp(p.x,p.z,3.3f),p.y-3.1f); return fminf(fminf(d,s),w)*.8f;}
static float map(v3 p){ if(SH==0) return slabs(p); if(SH==1) return cliff(p); if(SH==2){ float a=tower(V(p.x,p.y,p.z-95)); v3 q=p; float b=box(V(q.x+15.5f,q.y-12,q.z-24),3.4f,14,1.2f), c=box(V(q.x-19.5f,q.y-9,q.z-31),4.f,11,1.4f); return fminf(a,fminf(b,c)); } return 1e9;}
static float march(v3 o,v3 d,float mx,int n){float t=.05f;for(int i=0;i<n&&t<mx;i++){float h=map(add(o,mul(d,t)));if(h<.004f*(1+t*.02f))return t;t+=h;}return 1e9;}
static v3 nrm(v3 p){float e=.02f;float a=map(p);return nor(V(map(V(p.x+e,p.y,p.z))-a,map(V(p.x,p.y+e,p.z))-a,map(V(p.x,p.y,p.z+e))-a));}
static float BEAM;
#define CW 2.7f
static float topOf(int i){ if(i<-3) return -5; return 9.5f+3.2f*(i+3)*.8f+6.f*hs(i+20,4); }
static float face(float x,int*ci){ float u=x/CW; int i=floorf(u); u-=i; *ci=i; float k=.25f+.5f*hs(i+9,8); float tri=u<k?u/k:(1-u)/(1-k); return 13+3.2f*hs(i+31,2)-2.1f*tri-.22f*x; }
static float wall(v3 o,v3 d,v3*n,int*col){ float t=0; for(int s=0;s<900;s++){ float st=.035f+t*.0016f; t+=st; if(t>48) return 1e9; v3 p=add(o,mul(d,t)); int i; float z=face(p.x,&i); if(p.z>z&&p.y<topOf(i)){ float lo=t-st,hi=t; for(int q=0;q<9;q++){float m=(lo+hi)/2; v3 r=add(o,mul(d,m)); int j; float zz=face(r.x,&j); if(r.z>zz&&r.y<topOf(j)) hi=m; else lo=m;} v3 r=add(o,mul(d,hi)); int j,j2; float z0=face(r.x,&j),z1=face(r.x+.01f,&j2); v3 a=add(o,mul(d,lo)); int j3; float za=face(a.x,&j3); *col=j; if(a.y>=topOf(j)) *n=V(0,1,0); else if(j3!=j||j2!=j) *n=V(d.x>0?-1:1,0,0); else {(void)za; *n=nor(V((z1-z0)/.01f,0,-1));} return hi; } } return 1e9; } // beam angle / phase per shot
static float sky(v3 d){ float e=d.y; float s=.085f+.16f*expf(-fabsf(e)*9)+.05f*fb(d.x*3+2,e*14); if(SH==2){ s=.07f+.13f*expf(-fabsf(e)*12); } if(SH==0){ float a=d.x-.25f; s+=.2f*expf(-(a*a*5+e*e*60)); } return s; }
static float bodyIn(v3 p0,v3 rd,v3 c,float turn){ // a figure standing inside the glass, seen through it
  float t=dot(add(c,mul(p0,-1)),rd); if(t<0)return 0; float m=1e9; float u=t-2; for(int i=0;i<26;i++){v3 p=add(p0,mul(rd,u)); p=V(p.x-c.x,p.y-c.y+.0f,p.z-c.z); float ca=cosf(turn),sa=sinf(turn); v3 q=V(p.x*ca-p.z*sa,p.y,p.x*sa+p.z*ca); float h=person(q); if(h<m)m=h; u+=fmaxf(h,.06f);} return sm(.11f,-.02f,m);}
static float shade(v3 o,v3 d,float*dist){
  if(SH==1){ v3 n; int i; float t=wall(o,d,&n,&i); *dist=t; if(t>1e8){ float a=d.x+.42f; return sky(d)*.9f+.20f*expf(-(a*a*7+d.y*d.y*40)); }
    v3 p=add(o,mul(d,t)); float fr=powf(1-cl(-dot(n,d)),3); float l=cl(dot(n,nor(V(-.8f,.35f,-.5f)))); float c=.022f+.075f*l+.20f*fr; 
    float u=p.x*2.2f+n.x*3; c+=.045f*fb(u,p.y*.10f+i*3)*(.4f+l); c+=.03f*sm(.70f,.80f,ns(p.x*3.1f+p.y*.35f,i*5.f)); if(n.y>.5f) c=.16f;
    float bx=p.x*.95f+p.y*.22f-BEAM; float lit=expf(-bx*bx/9.f); c+=lit*(.10f+.34f*l+.16f*fr+.10f*fb(u*1.6f,p.y*.22f)); 
    // somebody stands in the glass, a little behind the face. After the light has passed there is nobody
    float gone=MIR?1:1-sm(.76f,.82f,T); float k=1.95f; float tz=(11.f-o.z)/d.z; v3 pz=add(o,mul(d,tz)); v3 q=V((pz.x-6.1f+.025f*sinf(pz.y*4)+n.x*.10f)/k,(pz.y-1.0f)/k,0); float b=sm(.05f,-.045f,person(q)); float near=expf(-(BEAM-5.8f)*(BEAM-5.8f)/22.f); c*=1-b*gone*(.20f+.48f*near); return c; }
  float t=march(o,d,SH==1?70:170,SH==1?150:110); *dist=t; if(t>1e8) return sky(d);
  v3 p=add(o,mul(d,t)),n=nrm(p); float fr=powf(1-cl(-dot(n,d)),3),c=0;
  if(SH==0){ // black glass; when the beam is behind a slab it shows what is kept in it
    float k=roundf(p.x/15); float x=BEAM-k*15; float lit=expf(-x*x/70.f); c=.028f+.2f*fr+.05f*cl(n.y); float edge=2.1f-fabsf(p.x-k*15); c+=.1f*sm(.22f,.0f,edge);
    float glow=lit*(.16f+.34f*expf(-powf((p.y-6.5f)/6.f,2))*(.8f+.4f*fb(p.x*.7f+k*9,p.y*.35f))); v3 cc=V(k*15+.15f,4.4f,0); float who=bodyIn(p,d,cc,0); /* 2.4x life size */ v3 pp=V((p.x-k*15)/2.6f,(p.y-4.f)/2.6f,0); float b=sm(.06f,-.03f,person(pp)); (void)who; c+=glow*(1-.60f*b); }
  else if(SH==1){ float l=cl(dot(n,nor(V(-.55f,.35f,-.6f)))); c=.03f+.1f*l+.22f*fr; float g=fb(p.x*.33f,p.y*.2f+p.z*.2f); c+=.05f*g; float bx=(p.x*.9f+p.y*.35f-BEAM); float lit=expf(-bx*bx/26.f); c+=lit*(.14f+.3f*l+.12f*g); c+=.05f*sm(.4f,.9f,n.y);
    }
  else { float far=expf(-t/120.f); float l=cl(n.x*.4f+n.y*.5f+.2f); c=(.02f+.06f*l+.12f*fr)*far+(1-far)*.13f; if(t<60){ c=.012f+.03f*l+.17f*fr; } }
  return c;}
static void cam(v3 o,v3 tg,float f,float px,float py,v3*d){v3 w=nor(add(tg,mul(o,-1))),u=nor(cr(V(0,1,0),w)),v=cr(w,u);*d=nor(add(add(mul(u,px),mul(v,py)),mul(w,f)));}
static float scene(float px,float py){ v3 o,g,d; float f=1.5f,dist,c;
  if(SH==0){o=V(-9+T*7,2.3f,-46);g=V(o.x+6,5.6f,0);f=1.45f;BEAM=-62+T*128;}
  else if(SH==1){o=V(-3.6f+T*1.1f,1.7f,-3.2f);g=V(-1.7f+T*.8f,4.6f,10);f=1.12f;BEAM=-11+T*25;}
  else if(SH==2){o=V(-1.5f+T*3.f,1.5f,0);g=V(.8f,8.5f,95);f=1.75f;BEAM=.0f;}
  else { // straight down on the water: something round and toothed, very deep, and a light under it
    float x=px,y=py; float w=.010f*(fb(x*3+T*2.5f,y*3)-.5f)+.004f*sinf(x*13+y*7+T*9); x+=w; y+=w*1.3f; float br=.5f+.5f*sinf(T*6.283f-1.5f);
    float gx=x+1.55f,gy=y-1.15f,r=sqrtf(gx*gx+gy*gy),th=atan2f(gy,gx)-T*.085f; // the wheel's centre is far outside the picture
    float gl=expf(-((x-.18f)*(x-.18f)*.8f+(y+.12f)*(y+.12f)*1.2f)*1.5f); float L=.035f+(.15f+.15f*br)*gl; 
    float tooth=sm(-.35f,.35f,sinf(th*34)); float R=1.80f+.12f*tooth; float g=sm(R+.085f,R-.085f,r); float rim=sm(1.44f,1.54f,r); L*=1-.70f*g*(.35f+.65f*rim); 
    float s2=sm(.80f,1.f,ns(x*26+T*14,y*60+T*5)); L+=.018f*s2*gl; 
    float bx=px-.30f+.10f*T,by=py+.20f+.03f*T; float c4=cosf(.62f),s4=sinf(.62f); float u=bx*c4+by*s4,v=-bx*s4+by*c4; float hull=fabsf(v)-.026f*sqrtf(cl(1-u*u/(.115f*.115f))); if(fabsf(u)>.115f)hull=.05f; 
    float wk=expf(-v*v/(.0006f+.02f*u*u))*(1-sm(-.14f,-.10f,u))*expf((u+.1f)*4)*.018f; L+=wk; L*=1-.95f*sm(.006f,-.006f,hull); float man=sqrtf((u+.02f)*(u+.02f)*.6f+v*v)-.013f; L+=.055f*sm(.005f,-.004f,man);
    return L; }
  cam(o,g,f,px,py,&d); float tw=d.y<-.0005f?-o.y/d.y:1e9; MIR=0; c=shade(o,d,&dist);
  if(tw<dist){ v3 p=add(o,mul(d,tw)); float fr=.12f+.80f*powf(1-cl(-d.y),6); float rp=.0016f*sinf(p.x*.5f+p.z*.22f+T*8)+.0009f*sinf(p.x*1.3f-T*11); v3 r=nor(V(d.x+rp,-d.y+rp*.4f,d.z)); MIR=1; float dd; c=.010f+fr*.80f*shade(V(p.x,.001f,p.z),r,&dd); MIR=0; float fog=1-expf(-tw/170.f); c=c*(1-fog)+fog*.17f; }
  else if(dist<1e8){ float fog=1-expf(-dist/(SH==1?85.f:190.f)); c=c*(1-fog)+fog*(SH==1?.12f:.17f); }
  if(SH==2){ // the lamp room and its beam; in the water the beam is late
    for(int m=0;m<2;m++){ float sg=m?-1:1; v3 L=V(0,17.2f*sg,95); v3 w=nor(add(g,mul(o,-1))),u=nor(cr(V(0,1,0),w)),vv=cr(w,u); v3 q=add(L,mul(o,-1)); float z=dot(q,w); float lx=f*dot(q,u)/z,ly=f*dot(q,vv)/z; float ph=T*6.283f*1.0f-.9f-(m?1.15f:0); float face=cosf(ph),side=sinf(ph); float dx=px-lx,dy=py-ly; float r=sqrtf(dx*dx+dy*dy);
      float fl=powf(cl(face),14); float k=m?.42f:1; c+=k*(.5f*expf(-r*r*5200)+ (.16f+.95f*fl)*expf(-r*(26-15*fl)));
      float len=fabsf(side)*1.5f; float s=side>0?1:-1; float along=dx*s; if(along>0&&(m==0||py<-.0f)){ float wd=.004f+along*.085f*(1.1f-.6f*fabsf(side)); float b=expf(-dy*dy/(wd*wd))*expf(-along/(len*.7f+.05f))*fabsf(side); c+=k*.23f*b*(m?1:1);} } }
  return c;}
int main(int n,char**a){ SH=atoi(a[1]);W=atoi(a[2]);H=atoi(a[3]);int N=atoi(a[4]),f0=atoi(a[5]),f1=atoi(a[6]); float*B=malloc(W*H*4),*G=malloc(W*H*4),*Q=malloc(W*H*4); u8*O=malloc(W*H*3);
  for(int f=f0;f<f1;f++){ T=(f+.5f)/N; srand(f*91+SH*7);
    float wx=.0018f*(ns(f*.31f,1)-.5f)*2,wy=.0030f*(ns(f*.43f,9)-.5f)*2; if(hs(f,77)>.972f) wy+=.012f;
    #pragma omp parallel for schedule(dynamic,8)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){float px=(x+.5f-W*.5f)/(H*.5f)+wx,py=-(y+.5f-H*.5f)/(H*.5f)+wy; float c=scene(px,py); B[y*W+x]=c;}
    // lens: soft focus plus halation
    for(int pass=0;pass<2;pass++){ float*S=pass?Q:B; int R=pass?14:1; float*D=pass?Q:G; if(pass)memcpy(Q,G,W*H*4);
      for(int it=0;it<(pass?3:1);it++){
      #pragma omp parallel for
      for(int y=0;y<H;y++){float s=0;float*r=malloc(W*4);memcpy(r,(it||pass?D:S)+y*W,W*4);for(int x=-R;x<=R;x++)s+=r[x<0?0:x];for(int x=0;x<W;x++){D[y*W+x]=s/(2*R+1);int p=x+R+1,q=x-R;s+=r[p>=W?W-1:p]-r[q<0?0:q];}free(r);}
      #pragma omp parallel for
      for(int x=0;x<W;x++){float*r=malloc(H*4);for(int y=0;y<H;y++)r[y]=D[y*W+x];float s=0;for(int y=-R;y<=R;y++)s+=r[y<0?0:y];for(int y=0;y<H;y++){D[y*W+x]=s/(2*R+1);int p=y+R+1,q=y-R;s+=r[p>=H?H-1:p]-r[q<0?0:q];}free(r);} } }
    float fl=1+.10f*(ns(f*.9f,3)-.5f)+.05f*(hs(f,5)-.5f); float fade=sm(0,.07f,T)*sm(1,.93f,T);
    float tx=.22f*sinf(f*.09f+SH),ty=.14f*cosf(f*.07f+SH*2);
    int ns1=2; float sx[3],sa[3]; for(int i=0;i<ns1;i++){int e=f/(7+5*i)+i*31;sx[i]=(hs(e,11+i)*1.9f-.95f)*(W/(float)H)+.01f*(hs(f,i)-.5f);sa[i]=hs(e,40+i)>.45f?.10f*hs(f,50+i):0;}
    #pragma omp parallel for
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){ float px=(x-W*.5f)/(H*.5f),py=-(y-H*.5f)/(H*.5f); float c=G[y*W+x]+.55f*fmaxf(0,Q[y*W+x]-.10f); c*=1.75f; c=c/(c+.62f)*1.28f; c=powf(fmaxf(c,0),1.12f);
      // the projector's throw: off centre, uneven, yellowing
      float qx=px*.75f-tx,qy=py-ty-.06f; float thr=expf(-(qx*qx*.95f+qy*qy*1.25f)); float un=.74f+.52f*fb(px*1.3f+SH*5+f*.004f,py*1.3f+2); float lamp=cl(thr*un*1.18f); float v=c*(.34f+.88f*lamp)*fl;
      // silver grain, at two sizes; strongest in the mid tones
      float gr=(hs(x+f*137,y+f*59)-.5f)*.55f+(ns((x+f*31)*.55f,(y+f*17)*.55f)-.5f)*.9f; v+=gr*(.050f+.11f*sqrtf(cl(v))*(1-.55f*cl(v)));
      for(int i=0;i<ns1;i++){float dx=fabsf(px-sx[i]-.004f*sinf(py*2+i));v+=sa[i]*sm(.0035f,.0f,dx)*(.4f+.6f*ns(py*5+f,i*9));}
      // gate: rounded corners, soft
      float ex=fabsf(px)-(W/(float)H-.045f-.07f),ey=fabsf(py)-(1-.045f-.07f); float gd=sqrtf(powf(fmaxf(ex,0),2)+powf(fmaxf(ey,0),2))-.07f+.006f*(ns(px*9,py*9)-.5f); float gate=sm(.010f,-.008f,gd);
      v=cl(v*fade); 
      // tone: purple shadows, yellowed light where the throw falls
      float yl=cl(lamp*1.15f)*sm(.10f,.75f,v); float r=v*1.0f+.050f*(1-v)*(1-v),g=v*.93f+.026f*(1-v)*(1-v),b=v*1.0f+.072f*(1-v)*(1-v); r=r*(1-yl)+yl*v*1.06f; g=g*(1-yl)+yl*v*.955f; b=b*(1-yl)+yl*v*.70f;
      float k=gate; r=r*k+.027f*(1-k);g=g*k+.016f*(1-k);b=b*k+.038f*(1-k); u8*o=O+(y*W+x)*3; o[0]=255*cl(r);o[1]=255*cl(g);o[2]=255*cl(b);}
    // dust and hairs
    for(int i=0;i<3+rand()%4;i++){int X=rand()%W,Y=rand()%H;float R=.6f+(rand()%100)/55.f;int dk=rand()%3;for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){int xx=X+x,yy=Y+y;if(xx<0||yy<0||xx>=W||yy>=H)continue;float k=sm(R+.7f,R-.5f,sqrtf(x*x+y*y*1.6f))*.7f;u8*o=O+(yy*W+xx)*3;for(int q=0;q<3;q++)o[q]=o[q]*(1-k)+k*(dk?12:190);}}
    fwrite(O,1,W*H*3,stdout);} return 0;}
