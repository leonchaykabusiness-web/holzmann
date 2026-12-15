// Kleiner Path-Tracer: konvexe Koerper (Halbraeume), echte Furnier-Scans als Textur.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct{double x,y,z;}V;
static V v(double x,double y,double z){V r={x,y,z};return r;}
static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static V mul(V a,double s){return v(a.x*s,a.y*s,a.z*s);} static V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static V nrm(V a){return mul(a,1/sqrt(dot(a,a)));}
typedef struct{V n;double d;int hard;}P;           // n.x<=d ; hard=keine Kantenrundung
typedef struct{int kind,tex;V col;double size,gam,off1,off2,rough,f0;int plank;}M; // kind0 Holz,1 Farbe
typedef struct{P p[14];int n,m,g;V grain;V o;double off;V c;double r;int cyl;V ax;}S;
static S sc[600];static int ns=0;static M mt[40];static int nm=0;
static unsigned char*tx[5];static double lin[256];
static int G=0;static V tT={0,0,0};static double tA=0;static double RND=0.0006;
static V rot(V a){double c=cos(tA),s=sin(tA);return v(a.x*c-a.y*s,a.x*s+a.y*c,a.z);}
static V irot(V a){double c=cos(tA),s=sin(tA);return v(a.x*c+a.y*s,-a.x*s+a.y*c,a.z);}
static double seed=1;
static S*solid(int m,V grain){S*s=&sc[ns++];s->n=0;s->m=m;s->g=G;s->grain=rot(grain);s->o=tT;s->cyl=0;seed=fmod(seed*1.618+.377,1);s->off=seed;s->r=0;return s;}
static void pl(S*s,V n,double d,int hard){double l=sqrt(dot(n,n));n=mul(n,1/l);d/=l;V w=rot(n);s->p[s->n].n=w;s->p[s->n].d=d+dot(w,tT);s->p[s->n++].hard=hard;}
static S*box(double x0,double x1,double y0,double y1,double z0,double z1,int m,V g){S*s=solid(m,g);pl(s,v(1,0,0),x1,0);pl(s,v(-1,0,0),-x0,0);pl(s,v(0,1,0),y1,0);pl(s,v(0,-1,0),-y0,0);pl(s,v(0,0,1),z1,0);pl(s,v(0,0,-1),-z0,0);return s;}
static void bound(void){ // grobe Huellkugel ueber Eckpunkte
 for(int i=0;i<ns;i++){S*s=&sc[i];V lo=v(1e9,1e9,1e9),hi=v(-1e9,-1e9,-1e9);int k=0;
  for(int a=0;a<s->n;a++)for(int b=a+1;b<s->n;b++)for(int c=b+1;c<s->n;c++){V A=s->p[a].n,B=s->p[b].n,C=s->p[c].n;double D=dot(A,cross(B,C));if(fabs(D)<1e-9)continue;
   V p=mul(add(add(mul(cross(B,C),s->p[a].d),mul(cross(C,A),s->p[b].d)),mul(cross(A,B),s->p[c].d)),1/D);int ok=1;for(int q=0;q<s->n;q++)if(dot(s->p[q].n,p)>s->p[q].d+1e-7)ok=0;
   if(ok){k++;lo=v(fmin(lo.x,p.x),fmin(lo.y,p.y),fmin(lo.z,p.z));hi=v(fmax(hi.x,p.x),fmax(hi.y,p.y),fmax(hi.z,p.z));}}
  if(!k){s->r=-1;fprintf(stderr,"leer %d\n",i);continue;}s->c=mul(add(lo,hi),.5);V e=sub(hi,s->c);s->r=sqrt(dot(e,e))+1e-6;}}
typedef struct{unsigned long long s;}R;static double rn(R*r){r->s^=r->s<<13;r->s^=r->s>>7;r->s^=r->s<<17;return (r->s>>11)*(1.0/9007199254740992.0);}
static int hit(V o,V d,double tmax,double*T,V*N,int*I,int only){double best=tmax;int bi=-1;V bn=v(0,0,0);
 for(int i=0;i<ns;i++){S*s=&sc[i];if(only>=0&&s->g!=only)continue;V oc=sub(s->c,o);double tc=dot(oc,d);double d2=dot(oc,oc)-tc*tc;if(d2>s->r*s->r||tc+s->r<0||tc-s->r>best)continue;
  double t0=-1e18,t1=best;int k=-1;int ok=1;
  for(int j=0;j<s->n;j++){double nd=dot(s->p[j].n,d),di=s->p[j].d-dot(s->p[j].n,o);if(fabs(nd)<1e-12){if(di<0){ok=0;break;}continue;}double t=di/nd;if(nd<0){if(t>t0){t0=t;k=j;}}else if(t<t1)t1=t;if(t0>t1){ok=0;break;}}
  if(ok&&k>=0&&t0>1e-6&&t0<best){best=t0;bi=i;bn=s->p[k].n;}}
 if(bi<0)return 0;*T=best;*N=bn;*I=bi;return 1;}
static double h1(double a,double b){double s=sin(a*127.1+b*311.7)*43758.5453;return s-floor(s);}
static double ns2(double x,double y){double i=floor(x),j=floor(y),f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return (h1(i,j)*(1-f)+h1(i+1,j)*f)*(1-g)+(h1(i,j+1)*(1-f)+h1(i+1,j+1)*f)*g;}
static V samp(int t,double u,double w){u-=floor(u);w-=floor(w);double x=u*4096,y=w*4096;int a=(int)x&4095,b=(int)y&4095,c=(a+1)&4095,d=(b+1)&4095;double f=x-floor(x),g=y-floor(y);double r[3];unsigned char*q=tx[t];
 for(int k=0;k<3;k++)r[k]=(lin[q[(b*4096+a)*3+k]]*(1-f)+lin[q[(b*4096+c)*3+k]]*f)*(1-g)+(lin[q[(d*4096+a)*3+k]]*(1-f)+lin[q[(d*4096+c)*3+k]]*f)*g;return v(r[0],r[1],r[2]);}
static V albedo(S*s,V p,V n){M*m=&mt[s->m];if(m->kind==1)return m->col;V q=sub(p,s->o);V g=s->grain;V a;double e=fabs(dot(n,g));V c;double off=s->off;
 if(m->plank){double L=2.1,W=.14;V w=cross(v(0,0,1),g);double wv=dot(q,w)/W,row=floor(wv);double uu=dot(q,g)/L+h1(row,3)*5;double cl=floor(uu);off=h1(row*7+1,cl);double fw=wv-row,fu=uu-cl;c=samp(m->tex,dot(q,g)/m->size+off*7,(fw*W)/m->size+off*3);double sh=.82+.36*h1(row,cl+9);c=mul(c,sh);double ed=fmin(fmin(fw,1-fw)*W,fmin(fu,1-fu)*L);if(ed<.0009)c=mul(c,.25);}
 else if(e>.75){ // Hirnholz: Jahrringe um einen Kern ausserhalb des Bretts
  V w=fabs(g.z)>.9?v(1,0,0):nrm(cross(v(0,0,1),g));V t=cross(g,w);double x=dot(q,w),y=dot(q,t);double cx=.03+.05*off,cy=-.045;double r=hypot(x-cx,(y-cy))+.0016*ns2(x*90+off*9,y*90);double k=r/.0031+1.2*ns2(r*80,off*31);double f=k-floor(k);double ring=pow(f,2.2);
  double an=atan2(y-cy,x-cx);double ray=ns2(an*260,r*60);double po=ns2(x*2600,y*2600);V av=v(0,0,0);av=samp(m->tex,.3+off,.4);av=mul(add(av,samp(m->tex,.7,.8+off)),.5);c=mul(av,.60-.20*ring+.07*(ray-.5)-(po>.80&&f<.45?.16:0));}
 else{a=cross(n,g);double vv=dot(q,a)+dot(q,n)*.37;double u=dot(q,g);c=samp(m->tex,u/m->size+off*.7,vv/m->size+off);}
 c=v(pow(c.x,m->gam)*m->col.x,pow(c.y,m->gam)*m->col.y,pow(c.z,m->gam)*m->col.z);return c;}
static V rnd_n(S*s,V p,V n){ // Kante weich: Normale nahe der naechsten Kante drehen
 if(s->cyl&&fabs(n.z)<.5){V q=sub(p,s->ax);q.z=0;return nrm(q);}
 V r=n;for(int j=0;j<s->n;j++){if(s->p[j].hard)continue;double c=dot(s->p[j].n,n);if(c>.999)continue;double d=s->p[j].d-dot(s->p[j].n,p);if(d<RND){double k=1-d/RND;r=add(r,mul(s->p[j].n,k*k*.9));}}return nrm(r);}
// Licht
typedef struct{V c,u,w,n;V e;double A;}L;static L li[4];static int nl=0;
static void light(V c,V u,V w,V e){L*l=&li[nl++];l->c=c;l->u=u;l->w=w;V x=cross(u,w);l->A=4*sqrt(dot(x,x));l->n=nrm(x);l->e=e;}
static V eTop,eHor,eBot;static V env(V d){double z=d.z;return z>0?add(mul(eTop,z),mul(eHor,1-z)):add(mul(eBot,-z),mul(eHor,1+z));}
static V cosd(V n,R*r){double a=6.283185307*rn(r),u=rn(r),q=sqrt(u);V t=fabs(n.x)>.5?v(0,1,0):v(1,0,0);V b=nrm(cross(n,t));t=cross(b,n);return add(add(mul(b,q*cos(a)),mul(t,q*sin(a))),mul(n,sqrt(1-u)));}
static int MAXB=5;
static V trace(V o,V d,R*r,int only,double*cov){V L_=v(0,0,0),T=v(1,1,1);*cov=1;
 for(int b=0;b<MAXB;b++){double t;V n;int i;if(!hit(o,d,1e9,&t,&n,&i,b==0?only:-1)){if(b==0)*cov=0;V e=had(T,env(d));return add(L_,e);}
  S*s=&sc[i];M*m=&mt[s->m];V p=add(o,mul(d,t));V sn=rnd_n(s,p,n);if(dot(sn,d)>-.02)sn=n;
  double c=-dot(sn,d);double F=m->f0+(1-m->f0)*.75*pow(1-c,5);V q=add(p,mul(n,1e-6));
  if(rn(r)<F){V rf=sub(d,mul(sn,2*dot(d,sn)));V u=cosd(v(0,0,1),r);(void)u;double ro=m->rough;V j=v(rn(r)+rn(r)+rn(r)-1.5,rn(r)+rn(r)+rn(r)-1.5,rn(r)+rn(r)+rn(r)-1.5);d=nrm(add(rf,mul(j,ro)));if(dot(d,n)<=0)return L_;
   // Leuchten sind fuer Spiegelstrahlen sichtbar
   for(int k=0;k<nl;k++){double nd=dot(li[k].n,d);if(nd>=0)continue;double tt=dot(sub(li[k].c,q),li[k].n)/nd;if(tt<0)continue;V h=sub(add(q,mul(d,tt)),li[k].c);double uu=dot(li[k].u,li[k].u),ww=dot(li[k].w,li[k].w);if(fabs(dot(h,li[k].u))<uu&&fabs(dot(h,li[k].w))<ww){double a;V bn;int ii;if(!hit(q,d,tt,&a,&bn,&ii,-1)){V e=li[k].e;e=v(fmin(e.x,9),fmin(e.y,9),fmin(e.z,9));L_=add(L_,had(T,e));return L_;}}}
   o=q;continue;}
  V al=albedo(s,p,n);T=had(T,al);
  for(int k=0;k<nl;k++){L*l=&li[k];V lp=add(l->c,add(mul(l->u,2*rn(r)-1),mul(l->w,2*rn(r)-1)));V ld=sub(lp,q);double d2=dot(ld,ld),di=sqrt(d2);ld=mul(ld,1/di);double cs=dot(ld,sn),cl=-dot(ld,l->n);if(cs<=0||cl<=0||dot(ld,n)<=0)continue;double a;V bn;int ii;if(hit(q,ld,di-1e-5,&a,&bn,&ii,-1))continue;L_=add(L_,had(T,mul(l->e,cs*cl*l->A/(d2*3.14159265))));}
  if(b>2){double pr=fmax(T.x,fmax(T.y,T.z));if(rn(r)>pr)break;T=mul(T,1/pr);}
  d=cosd(sn,r);if(dot(d,n)<=0)break;o=q;}
 return L_;}
// Kamera
static int W,H,SPP,ONLY=-1,LINES=0,ortho=0;static V cp,cr,cu,cf;static double cs_;static double shx=0,shz=0;static double expo=1;static unsigned char*im;static double(*pos)(void);
static void ray(double x,double y,V*o,V*d){double a=(x-W*.5)*cs_+shx,b=(H*.5-y)*cs_+shz;if(ortho){*o=add(cp,add(mul(cr,a),mul(cu,b)));*d=cf;}else{*o=cp;*d=nrm(add(cf,add(mul(cr,a),mul(cu,b))));}}
static double tone(double x){x*=expo;x=x*(1+x/9.)/(1+x*.62);x=x*1.0;if(x>1)x=1;if(x<0)x=0;return x<=.0031308?12.92*x:1.055*pow(x,1/2.4)-.055;}
static float*bC,*bA,*bN,*bD;
static int nexty=0;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*a){(void)a;for(;;){pthread_mutex_lock(&mu);int y=nexty++;pthread_mutex_unlock(&mu);if(y>=H)return 0;R r={88172645463325252ULL^((unsigned long long)(y+1)*0x9E3779B97F4A7C15ULL)};for(int i=0;i<9;i++)rn(&r);
 for(int x=0;x<W;x++){V s=v(0,0,0),aA=v(0,0,0),aN=v(0,0,0);double cv=0,aD=0;int q=(int)sqrt(SPP);
  for(int i=0;i<q*q;i++){double px=x+((i%q)+rn(&r))/q,py=y+((i/q)+rn(&r))/q;V o,d;ray(px,py,&o,&d);double c;V e=trace(o,d,&r,ONLY,&c);if(ONLY>=0||ortho)e=mul(e,c);double mx=fmax(e.x,fmax(e.y,e.z));if(mx>5)e=mul(e,5/mx);s=add(s,e);cv+=c;if(bC){double t;V n;int ii;if(hit(o,d,1e9,&t,&n,&ii,-1)){V p=add(o,mul(d,t));V al=albedo(&sc[ii],p,n);V sn=rnd_n(&sc[ii],p,n);aA=add(aA,al);aN=add(aN,sn);aD+=t;}else{aA=add(aA,v(1,1,1));aD+=99;}}}
  if(bC){long o=3L*(y*W+x);double k=1.0/(q*q);bC[o]=s.x*k;bC[o+1]=s.y*k;bC[o+2]=s.z*k;bA[o]=aA.x*k;bA[o+1]=aA.y*k;bA[o+2]=aA.z*k;bN[o]=aN.x*k;bN[o+1]=aN.y*k;bN[o+2]=aN.z*k;bD[o/3]=aD*k;}
  unsigned char*z=im+4*(y*W+x);double k=(ONLY>=0||ortho)?(cv>0?1/cv:0):1.0/(q*q);z[0]=255*tone(s.x*k)+.5;z[1]=255*tone(s.y*k)+.5;z[2]=255*tone(s.z*k)+.5;z[3]=(ONLY>=0||ortho)?255*cv/(q*q)+.5:255;}}}
// Strichzeichnung: Kanten dort, wo Koerper oder Flaeche wechselt
static void*lines(void*a){(void)a;int Q=4;for(;;){pthread_mutex_lock(&mu);int y=nexty++;pthread_mutex_unlock(&mu);if(y>=H)return 0;for(int x=0;x<W;x++){int n=0;for(int k=0;k<Q*Q;k++){double px=x+(k%Q+.5)/Q,py=y+(k/Q+.5)/Q;int id[5];V N[5];double D[5];double e=.62;double ox[5]={0,e,-e,0,0},oy[5]={0,0,0,e,-e};int ed=0;for(int j=0;j<5;j++){V o,d;ray(px+ox[j],py+oy[j],&o,&d);double t;V nn;int i;if(hit(o,d,1e9,&t,&nn,&i,-1)){id[j]=i;N[j]=nn;D[j]=dot(nn,add(o,mul(d,t)));}else{id[j]=-1;N[j]=v(0,0,0);D[j]=0;}}
   for(int j=1;j<5;j++){int same=(id[j]>=0)==(id[0]>=0)&&dot(N[j],N[0])>.9&&fabs(D[j]-D[0])<.0011;if(id[j]>=0&&id[j]==id[0]&&sc[id[0]].cyl&&fabs(N[j].z)<.5&&fabs(N[0].z)<.5)same=1;int both=id[j]>=0&&id[0]>=0;if(id[j]<0&&id[0]<0)same=1;if(same&&both&&id[j]!=id[0]&&!((ortho||(sc[id[j]].g==50&&sc[id[0]].g==50))&&sc[id[j]].m==sc[id[0]].m))same=0;if(!same)ed=1;}n+=ed;}
  unsigned char*z=im+4*(y*W+x);z[0]=20;z[1]=32;z[2]=43;z[3]=255*n/(Q*Q);}}}
static void cam(V p,V to,double f){cp=p;cf=nrm(sub(to,p));cr=nrm(cross(cf,v(0,0,1)));cu=cross(cr,cf);cs_=f/W;}
static int mat(int kind,int tex,V col,double size,double gam,double rough,double f0,int plank){M m={kind,tex,col,size,gam,0,0,rough,f0,plank};mt[nm]=m;return nm++;}
#include "szenen.h"
// A-trous-Filter nur auf der Beleuchtung: Farbe durch Materialfarbe teilen, glaetten, wieder malnehmen.
static float*sA,*sB;static int step;static double sigL;
static void*flt(void*a){(void)a;static const double K[3]={.375,.25,.0625};for(;;){pthread_mutex_lock(&mu);int y=nexty++;pthread_mutex_unlock(&mu);if(y>=H)return 0;for(int x=0;x<W;x++){long i=(long)y*W+x;double w=0,r[3]={0,0,0};double l0=sA[3*i]+sA[3*i+1]+sA[3*i+2];
 for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++){int X_=x+dx*step,Y_=y+dy*step;if(X_<0||Y_<0||X_>=W||Y_>=H)continue;long j=(long)Y_*W+X_;double dn=bN[3*i]*bN[3*j]+bN[3*i+1]*bN[3*j+1]+bN[3*i+2]*bN[3*j+2];if(dn<.5)continue;double l1=sA[3*j]+sA[3*j+1]+sA[3*j+2];double dl=(l1-l0)/(l0+.05);double dz=(bD[j]-bD[i])/(bD[i]*.012*step+.01);double ww=K[abs(dx)]*K[abs(dy)]*pow(dn,40)*exp(-dl*dl/(sigL*sigL))*exp(-dz*dz);w+=ww;for(int c=0;c<3;c++)r[c]+=ww*sA[3*j+c];}
 for(int c=0;c<3;c++)sB[3*i+c]=w>1e-6?r[c]/w:sA[3*i+c];}}}
static void glatt(void){long n=3L*W*H;sA=malloc(n*4);sB=malloc(n*4);for(long i=0;i<n;i++)sA[i]=bC[i]/(bA[i]+.012);pthread_t t[8];for(int it=0;it<4;it++){step=1<<it;sigL=it==0?.42:.42/(1+it*.75);nexty=0;for(int i=0;i<8;i++)pthread_create(&t[i],0,flt,0);for(int i=0;i<8;i++)pthread_join(t[i],0);float*q=sA;sA=sB;sB=q;}
 for(long i=0;i<(long)W*H;i++)for(int c=0;c<3;c++)im[4*i+c]=255*tone(sA[3*i+c]*(bA[3*i+c]+.012))+.5;}
int main(int c,char**a){if(c<6)return 1;W=atoi(a[2]);H=atoi(a[3]);SPP=atoi(a[4]);for(int i=0;i<256;i++){double s=i/255.;lin[i]=s<=.04045?s/12.92:pow((s+.055)/1.055,2.4);}
 for(int i=0;i<5;i++){char f[20];sprintf(f,"t%d.raw",i);tx[i]=malloc(4096*4096*3);FILE*q=fopen(f,"rb");fread(tx[i],1,4096*4096*3,q);fclose(q);}
 if(c>6)ONLY=atoi(a[6]);if(c>7)LINES=atoi(a[7]);szene(a[1]);bound();im=calloc(W*H,4);if(!ortho&&!LINES){bC=calloc(3L*W*H,4);bA=calloc(3L*W*H,4);bN=calloc(3L*W*H,4);bD=calloc((long)W*H,4);}pthread_t t[8];for(int i=0;i<8;i++)pthread_create(&t[i],0,LINES?lines:work,0);for(int i=0;i<8;i++)pthread_join(t[i],0);if(bC)glatt();
 FILE*q=fopen(a[5],"wb");fprintf(q,"%d %d\n",W,H);fwrite(im,4,W*H,q);fclose(q);return 0;}
