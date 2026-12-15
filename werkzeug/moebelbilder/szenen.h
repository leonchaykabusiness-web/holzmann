#include <string.h>
static V X={1,0,0},Y={0,1,0},Z={0,0,1};
static void zinken(double h){ // Einheiten: Meter. T=Schwalbenbrett oben, P=Zinkenbrett unten
 int eiche=mat(0,1,v(1.12,.99,.80),.50,1.45,.22,.035,0), nuss=mat(0,3,v(.66,.54,.46),.46,1.5,.2,.04,0);
 RND=.0007;double t=.026,B=.200,LT=1.4,LP=.9;int n=3;double pitch=B/n;double nar=.0125; // halbe Zinkenbreite aussen schmal
 double sl=t/6; // Schraege 1:6
 // Zinkenbrett-Korpus (Gruppe 0): x in [-t,0], z<0
 G=0;S*s=box(-t,0,0,B,-LP,0,nuss,Z);s->p[4].hard=1;s->off=.31;
 G=1;tT=v(0,0,h);s=box(-LT,-t,0,B,0,t,eiche,X);s->p[0].hard=1;s->off=.12;tT=v(0,0,0);
 int g=2;
 for(int i=0;i<=n;i++){double yc=i*pitch;G=g++;s=solid(nuss,Z);s->off=.31;pl(s,v(1,0,0),0,0);pl(s,v(-1,0,0),t,0);pl(s,v(0,0,1),t-.0001,0);pl(s,v(0,0,-1),.004,1);
  // Zinken: aussen (x=0) schmal, innen (x=-t) breit, nur an den Seiten zum Schwalbenschwanz schraeg
  double w0=(i==0||i==n)?.0105:nar;
  if(i<n)pl(s,v(sl/t,1,0),yc+w0-.00008,0);else pl(s,v(0,1,0),B,0);
  if(i>0)pl(s,v(sl/t,-1,0),-(yc-w0+.00008),0);else pl(s,v(0,-1,0),0,0);
  if(i<n){double y0=yc+w0,y1=(i+1)*pitch-((i+1==n)?.0105:nar);G=g++;tT=v(0,0,h);s=solid(eiche,X);s->off=.12;pl(s,v(1,0,0),0,0);pl(s,v(-1,0,0),t+.004,1);pl(s,v(0,0,1),t,0);pl(s,v(0,0,-1),0,0);
   pl(s,v(-sl/t,-1,0),-y0,0);pl(s,v(-sl/t,1,0),y1,0);tT=v(0,0,0);}}
 ortho=1;cf=nrm(v(-.74,-.62,-.66));cr=nrm(cross(cf,Z));cu=cross(cr,cf);cs_=.58/W;shx=.135;shz=-.128;cp=add(v(-.05,B*.5,0),mul(cf,-3));
 eTop=v(.55,.58,.63);eHor=v(.34,.35,.38);eBot=v(.16,.15,.14);
 V c=v(1.5,-.5,1.7);V f=nrm(mul(c,-1));V u=nrm(cross(f,Z)),w=cross(u,f);light(c,mul(u,.75),mul(w,-.6),v(9.2,8.8,8.2));if(dot(li[0].n,f)<0)li[0].n=mul(li[0].n,-1);expo=1.05;
}

static int farbe(double r,double g,double b,double ro,double f0){return mat(1,0,v(r,g,b),1,1,ro,f0,0);}
static void fest(S*s,double off){s->off=off;s->o=v(0,0,0);}
static void schrank(void){RND=.0012;
 int ei=mat(0,1,v(.88,.72,.52),1.25,1.75,.25,.04,0),bo=mat(0,2,v(.80,.80,.80),1.5,1.35,.3,.035,1),wa=farbe(.80,.81,.80,.5,.02),sw=farbe(.018,.02,.022,.2,.05),so=farbe(.05,.05,.05,.4,.02);
 int bu[5]={farbe(.10,.17,.22,.3,.03),farbe(.60,.58,.52,.3,.03),farbe(.42,.08,.05,.3,.03),farbe(.16,.22,.17,.3,.03),farbe(.75,.73,.68,.3,.03)};
 S*s;double K=2.636,F=.453;
 s=box(-6,8,-8,1.2,-.05,0,bo,X); fest(s,.3);
 box(-6,8,.62,.75,0,4,wa,Z); // Rueckwand
 box(3.52,3.7,-8,.8,0,4,wa,Z); // Kniestock
 s=solid(wa,Z);pl(s,v(-F,0,-1),-(K+.012),0);pl(s,v(0,0,1),4,0);pl(s,v(1,0,0),3.6,0);pl(s,v(-1,0,0),-.28,0);pl(s,v(0,-1,0),8,0);pl(s,v(0,1,0),.8,0);
 s=box(-6,.28,-8,.8,K+.012-.28*F,4,wa,Z);
 // Korpus
 double x0=.30,B=.64;fest(box(x0,x0+5*B+.01,.05,.6,0,.07,so,X),.1);
 box(x0-.02,x0,0,.6,0,K-x0*F,ei,Z);s=&sc[ns-1];fest(s,.2);
 for(int i=0;i<5;i++){double a=x0+i*B,b=a+B;
  if(i!=2){s=solid(ei,Z);pl(s,v(1,0,0),b-.0025,0);pl(s,v(-1,0,0),-(a+.0025),0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.02,0);pl(s,v(0,0,-1),-((i>2)?.475:.075),0);pl(s,v(F,0,1),K-.018,0);fest(s,.2);
   if(i>2){s=box(a+.0025,b-.0025,0,.02,.075,.47,ei,Z);fest(s,.2);box(a+.24,b-.24,-.022,-.012,.415,.425,sw,X);}
   double gx=(i==0||i==3)?b-.045:a+.045;double gz=i>2?.78:1.02;box(gx-.005,gx+.005,-.022,-.012,gz,gz+.16,sw,X);
   s=solid(so,Z);pl(s,v(1,0,0),b,0);pl(s,v(-1,0,0),-a,0);pl(s,v(0,-1,0),-.021,0);pl(s,v(0,1,0),.6,0);pl(s,v(0,0,-1),-.07,0);pl(s,v(F,0,1),K-.02,0);
  }else{
   s=solid(ei,Z);pl(s,v(1,0,0),b,0);pl(s,v(-1,0,0),-a,0);pl(s,v(0,-1,0),-.57,0);pl(s,v(0,1,0),.6,0);pl(s,v(0,0,-1),-.07,0);pl(s,v(F,0,1),K-.02,0);
   for(int k=0;k<2;k++){double q=k?b-.02:a;s=solid(ei,Z);pl(s,v(1,0,0),q+.02,0);pl(s,v(-1,0,0),-q,0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.57,0);pl(s,v(0,0,-1),-.07,0);pl(s,v(F,0,1),K-.018,0);}
   double zs[5]={.075,.47,.83,1.17,1.48};for(int k=0;k<5;k++)box(a+.02,b-.02,.004,.57,zs[k],zs[k]+.022,ei,X);
   s=solid(ei,X);pl(s,v(1,0,0),b,0);pl(s,v(-1,0,0),-a,0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.57,0);pl(s,v(F,0,1),K-.018,0);pl(s,v(-F,0,-1),-(K-.042),0);
   for(int k=1;k<4;k++){double x=a+(k==2?.20:.04);for(int j=0;j<(k==3?6:k==1?9:7);j++){double w=.018+.022*h1(k,j),h=.19+.06*h1(j,k+4);box(x,x+w,.10+.03*h1(j,k),.32,zs[k]+.022,zs[k]+.022+h,bu[(int)(5*h1(j+3,k*2))],Z);x+=w+.001;}}
   box(a+.12,b-.16,.08,.42,.097,.20,bu[4],X);box(a+.15,b-.2,.1,.4,.20,.245,bu[1],X);
  }}
 cam(v(1.72,-4.3,1.22),v(1.72,0,1.22),1.035);
 eTop=v(.50,.55,.62);eHor=v(.50,.52,.56);eBot=v(.3,.3,.3);
 light(v(-1.6,-2.3,1.6),v(0,.8,0),v(0,0,.75),v(20,20,20));expo=1.25;
}
static S*prisma(double x,double y,double r,double z0,double z1,int m){S*s=solid(m,Z);for(int i=0;i<12;i++){double a=i*6.2831853/12;V n=v(cos(a),sin(a),0);pl(s,n,r+n.x*x+n.y*y,0);}pl(s,Z,z1,0);pl(s,v(0,0,-1),-z0,0);s->cyl=1;s->ax=v(x,y,0);return s;}
static void bein(double x,double y,double dx,double dy,double h,double o,double u,int m){ // konisches Bein
 S*s=solid(m,Z);double k=(o-u)/h;pl(s,v(1,0,dx>0?0:-k),dx>0?x+o/2:x-o/2+u,0);pl(s,v(-1,0,dx>0?-k:0),dx>0?-(x+o/2-u):-(x-o/2),0);pl(s,v(0,1,dy>0?0:-k),dy>0?y+o/2:y-o/2+u,0);pl(s,v(0,-1,dy>0?-k:0),dy>0?-(y+o/2-u):-(y-o/2),0);pl(s,Z,h,0);pl(s,v(0,0,-1),0,0);}
static void tisch(void){RND=.002;
 int nu=mat(0,3,v(.60,.47,.37),1.15,1.45,.2,.04,0),bo=mat(0,2,v(.86,.80,.72),1.6,1.35,.3,.035,1),wa=farbe(.66,.68,.66,.6,.015),ra=farbe(.8,.8,.78,.4,.02),sw=farbe(.02,.022,.025,.25,.05),ke=farbe(.62,.63,.60,.3,.05);
 S*s;s=box(-8,8,-8,2.6,-.05,0,bo,X);s->off=.2;box(-8,8,2.2,2.4,0,4,wa,Z);box(-8,8,2.18,2.2,0,.09,ra,X);
 // Fensterwand links
 double wx=-3.1;box(wx-.2,wx,-8,-1.9,0,4,wa,Z);box(wx-.2,wx,1.5,2.4,0,4,wa,Z);box(wx-.2,wx,-1.9,1.5,0,.45,wa,Z);box(wx-.2,wx,-1.9,1.5,2.85,4,wa,Z);box(wx-.2,wx,-.35,-.05,.45,2.85,wa,Z);
 for(int k=0;k<2;k++){double y=k?.725:-1.125;box(wx-.12,wx-.07,y-.03,y+.03,.45,2.85,ra,Z);box(wx-.12,wx-.07,y-.8,y+.8,2.0,2.06,ra,Y);}
 double L=1.6,T=.5;
 double st[4]={-.5,-.27,.02,.24};double en[4]={-.27,.02,.24,.5};
 for(int i=0;i<4;i++){s=box(-L,L,st[i]+.0002,en[i]-.0002,.705,.745,nu,X);}
 for(int i=-1;i<2;i+=2){box(-L+.16,L-.16,i*.40-.011,i*.40+.011,.615,.705,nu,X);box(i*(L-.17)-.011,i*(L-.17)+.011,-.40,.40,.615,.705,nu,Y);for(int j=-1;j<2;j+=2)bein(i*(L-.14),j*(T-.11),i,j,.705,.075,.045,nu);}
 for(int q=-1;q<2;q+=2){double y=q*.92;s=box(-1.35,1.35,y-.16,y+.16,.42,.455,nu,X);for(int i=-1;i<2;i+=2){box(i*1.12-.011,i*1.12+.011,y-.12,y+.12,.35,.42,nu,Y);for(int j=-1;j<2;j+=2)bein(i*1.14,y+j*.12,i,j,.42,.05,.034,nu);}box(-1.12,1.12,y-.011,y+.011,.36,.42,nu,X);}
 prisma(.55,.08,.055,.745,.97,ke);prisma(.36,-.04,.085,.745,.80,ke);prisma(.36,-.04,.072,.801,.802,sw);
 cam(v(1.9,-4.15,1.72),v(-.10,.1,.70),.93);
 eTop=v(.42,.48,.58);eHor=v(.46,.50,.57);eBot=v(.3,.3,.3);
 light(v(-11.5,-2.6,7.6),v(0,.22,0),v(.13,0,.18),v(1,1,1));V f=nrm(sub(v(-.6,.2,.4),li[0].c));V u=nrm(cross(f,Z)),w=cross(u,f);li[0].u=mul(u,.16);li[0].w=mul(w,.16);li[0].n=f;li[0].A=4*.16*.16;li[0].e=v(9200,8300,6900);
 light(v(wx-.3,-.2,1.65),v(0,1.7,0),v(0,0,1.2),v(5.5,6.2,7.4));li[1].n=v(1,0,0);expo=1.35;
}
static void feld(double x0,double x1,double z0,double z1,double y,int m,double k){ // vertiefte Fuellung mit Profilleiste
 box(x0,x1,y+.016,y+.028,z0,z1,m,Z);box(x0+.055,x1-.055,y+.009,y+.017,z0+.055,z1-.055,m,Z);double q=.018;S*s;
 s=solid(m,X);pl(s,v(0,-1,1),-(y)+z0+q-.0,0);pl(s,v(0,0,-1),-z0,0);pl(s,v(0,1,0),y+.02,0);pl(s,v(1,0,0),x1,0);pl(s,v(-1,0,0),-x0,0);pl(s,v(0,-1,0),-(y-.004),0);
 s=solid(m,X);pl(s,v(0,-1,-1),-(y)-z1+q,0);pl(s,v(0,0,1),z1,0);pl(s,v(0,1,0),y+.02,0);pl(s,v(1,0,0),x1,0);pl(s,v(-1,0,0),-x0,0);pl(s,v(0,-1,0),-(y-.004),0);
 s=solid(m,Z);pl(s,v(1,-1,0),-(y)+x0+q,0);pl(s,v(-1,0,0),-x0,0);pl(s,v(0,1,0),y+.02,0);pl(s,v(0,0,1),z1,0);pl(s,v(0,0,-1),-z0,0);pl(s,v(0,-1,0),-(y-.004),0);
 s=solid(m,Z);pl(s,v(-1,-1,0),-(y)-x1+q,0);pl(s,v(1,0,0),x1,0);pl(s,v(0,1,0),y+.02,0);pl(s,v(0,0,1),z1,0);pl(s,v(0,0,-1),-z0,0);pl(s,v(0,-1,0),-(y-.004),0);}
static void fluegel(int sp,int m,int me){ // Blatt 0.70 x 2.50, Bandseite bei x=0, sp=+1 nach rechts, -1 nach links
 double B=.70,st=.105;double z[4]={.22,.98,1.16,2.02};double a=sp>0?0:-B,b=sp>0?B:0;double ti=.042;
 box(a,a+st,0,ti,.008,2.5,m,Z);box(b-st,b,0,ti,.008,2.5,m,Z);
 box(a+st,b-st,0,ti,.008,.22,m,X);box(a+st,b-st,0,ti,.86,.98,m,X);box(a+st,b-st,0,ti,2.02,2.13,m,X);box(a+st,b-st,0,ti,2.40,2.5,m,X);
 feld(a+st,b-st,.22,.86,0,m,0);feld(a+st,b-st,.98,2.02,0,m,0);feld(a+st,b-st,2.13,2.40,0,m,0);
 if(sp<0){double gx=a+.052;box(gx-.02,gx+.02,-.006,0,.94,1.16,me,Z);box(gx-.008,gx+.008,-.055,0,1.08,1.096,me,X);box(gx-.008,gx+.115,-.065,-.05,1.079,1.097,me,X);}
 else box(b-.016,b+.018,-.014,0,.008,2.5,m,Z);}
static void tuer(void){RND=.0018;
 int we=farbe(.74,.73,.68,.10,.045),wa=farbe(.17,.235,.235,.6,.015),w2=farbe(.78,.77,.73,.6,.015),me=farbe(.62,.40,.13,.14,.35),di=mat(0,2,v(.62,.55,.47),1.3,1.45,.2,.045,1);
 S*s;G=50;s=box(-8,8,-8,8,-.05,0,di,Y);s->off=.2;
 double w=.715,h=2.515;box(-8,-w-.02,0,.16,0,4,wa,Z);box(w+.02,8,0,.16,0,4,wa,Z);box(-w-.02,w+.02,0,.16,h+.02,4,wa,X);
 box(-8,8,5,5.2,0,4,w2,Z);box(-3.2,-3,.16,5,0,4,w2,Z);box(-8,8,.2,5,3.4,3.5,w2,X);
 G=0; // Futter und Bekleidung
 box(-w-.02,-w,-.002,.162,0,h+.02,we,Z);box(w,w+.02,-.002,.162,0,h+.02,we,Z);box(-w,w,-.002,.162,h,h+.02,we,X);
 for(int i=-1;i<2;i+=2){double a=i>0?w:-w-.13;box(a,a+.13,-.018,0,0,h+.13,we,Z);double c=i>0?w+.10:-w-.13;box(c,c+.03,-.034,0,0,h+.13,we,Z);double e=i>0?w:-w-.014;box(e,e+.014,-.025,0,.2,h+.014,we,Z);box(i>0?w-.002:-w-.136,i>0?w+.136:-w+.002,-.04,0,0,.2,we,Z);}
 box(-w,w,-.018,0,h,h+.13,we,X);box(-w-.13,w+.13,-.034,0,h+.10,h+.13,we,X);box(-w-.16,w+.16,-.06,0,h+.13,h+.155,we,X);box(-w,w,-.025,0,h,h+.014,we,X);
 for(int i=-1;i<2;i+=2){double a=i>0?w+.135:-8,b=i>0?8:-w-.135;box(a,b,-.018,0,0,.17,we,X);box(a,b,-.026,0,0,.14,we,X);}
 tT=v(-w+.005,.02,0);tA=0;fluegel(1,we,me);
 tT=v(w-.005,.02,0);tA=-.78;fluegel(-1,we,me);tT=v(0,0,0);tA=0;
 cam(v(-.50,-3.9,1.32),v(-.50,0,1.32),.80);shx=.115;
 eTop=v(.42,.45,.5);eHor=v(.36,.39,.44);eBot=v(.2,.2,.2);
 light(v(-3.3,-2.6,1.9),v(0,.7,0),v(0,0,.9),v(12,12.2,12.6));li[0].n=v(1,0,0);
 light(v(2.6,2.6,1.9),v(0,.8,0),v(0,0,.9),v(22,20.5,18));li[1].n=v(-1,0,0);expo=1.3;
}
static void szene(const char*n){if(!strncmp(n,"zinken",6))zinken(atof(n+6));else if(!strcmp(n,"schrank"))schrank();else if(!strcmp(n,"tisch"))tisch();else tuer();}
