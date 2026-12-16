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
static S*prisma(double x,double y,double r,double z0,double z1,int m){S*s=solid(m,Z);for(int i=0;i<12;i++){double a=i*6.2831853/12;V n=v(cos(a),sin(a),0);pl(s,n,r+n.x*x+n.y*y,0);}pl(s,Z,z1,0);pl(s,v(0,0,-1),-z0,0);s->cyl=1;s->ax=v(x,y,0);return s;}
// Buch: steht auf z0, Ruecken vorn bei y0, neig>0 lehnt nach links. Zwei feine Streifen als Praegung.
static void buch(double x,double z0,double w,double h,double y0,double tief,double neig,int m,int praeg){
 double c=cos(neig),t=sin(neig);V r=v(c,0,t),o=v(-t,0,c);S*s=solid(m,Z);
 double dx=x*c+z0*t,dz=-x*t+z0*c;pl(s,r,dx+w,0);pl(s,mul(r,-1),-dx,0);pl(s,o,dz+h,0);pl(s,mul(o,-1),-dz,0);pl(s,v(0,1,0),y0+tief,0);pl(s,v(0,-1,0),-y0,0);
 if(praeg>=0)for(int k=0;k<2;k++){double a=k?h*.70:h*.80,b=k?h*.71:h*.81;s=solid(praeg,Z);pl(s,r,dx+w-.0015,1);pl(s,mul(r,-1),-dx-.0015,1);pl(s,o,dz+b,1);pl(s,mul(o,-1),-dz-a,1);pl(s,v(0,1,0),y0+.01,1);pl(s,v(0,-1,0),-y0+.0003,1);}}
static void schrank(void){RND=.0012;
 // Vier Fronten aus ruhigem, gerade gewachsenem Furnier: jede mit eigenem Ausschnitt und leicht eigenem Ton.
 // Schublade und Tuer darueber teilen sich den Ausschnitt, die Maserung laeuft also durch.
 double ton[4]={1.0,.955,.985,1.03},aus[4]={.13,.47,.79,.31};int fr[4];for(int i=0;i<4;i++)fr[i]=mat(0,2,v(1.03*ton[i],1.48*ton[i],2.02*ton[i]),1.3,2.1,.25,.04,0);
 int ei=fr[0],bo=mat(0,1,v(.54,.49,.44),1.5,1.35,.3,.035,1),wa=farbe(.80,.81,.80,.5,.02),sw=farbe(.018,.02,.022,.2,.05),so=farbe(.035,.035,.036,.4,.02);
 int bu[6]={farbe(.055,.085,.115,.3,.03),farbe(.62,.585,.50,.3,.03),farbe(.30,.085,.05,.3,.03),farbe(.13,.16,.125,.3,.03),farbe(.70,.68,.62,.3,.03),farbe(.36,.29,.20,.3,.03)};
 int gold=farbe(.52,.42,.24,.25,.05),ton1=farbe(.50,.485,.45,.25,.045),lein=farbe(.45,.44,.40,.5,.02),lein2=farbe(.40,.39,.355,.5,.02),papier=farbe(.74,.70,.60,.5,.02);
 S*s;double K=2.636,F=.453,SF=.006; // SF = Schattenfuge zur Schraege: 6 mm
 s=box(-6,8,-8,1.2,-.05,0,bo,X); fest(s,.3);
 box(-6,8,.62,.75,0,4,wa,Z); // Rueckwand
 box(3.506,3.7,-8,.8,0,4,wa,Z); // Kniestock
 s=solid(wa,Z);pl(s,v(-F,0,-1),-(K+SF),0);pl(s,v(0,0,1),4,0);pl(s,v(1,0,0),3.6,0);pl(s,v(-1,0,0),-.28,0);pl(s,v(0,-1,0),8,0);pl(s,v(0,1,0),.8,0);
 s=box(-6,.28,-8,.8,K+SF-.28*F,4,wa,Z);
 // Korpus
 double x0=.30,B=.64,xr=x0+5*B;fest(box(x0,xr,.05,.6,0,.07,so,X),.1);
 s=solid(ei,Z);pl(s,v(1,0,0),x0,0);pl(s,v(-1,0,0),-(x0-.02),0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.6,0);pl(s,v(0,0,-1),0,0);pl(s,v(F,0,1),K,0);fest(s,.2);
 s=solid(so,X);pl(s,v(1,0,0),xr+.006,0);pl(s,v(-1,0,0),-(x0-.018),0);pl(s,v(0,-1,0),-.012,0);pl(s,v(0,1,0),.62,0);pl(s,v(F,0,1),K+SF+.002,0);pl(s,v(-F,0,-1),-(K-.004),0); // dunkel hinter der Fuge
 box(xr-.001,xr+.006,.012,.6,0,1.05,so,Z);
 for(int i=0,f=0;i<5;i++){double a=x0+i*B,b=a+B;
  if(i!=2){int m=fr[f];double of=aus[f];f++;s=solid(m,Z);pl(s,v(1,0,0),b-.0015,0);pl(s,v(-1,0,0),-(a+.0015),0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.02,0);pl(s,v(0,0,-1),-((i>2)?.473:.075),0);pl(s,v(F,0,1),K,0);fest(s,of);
   if(i>2){s=box(a+.0015,b-.0015,0,.02,.075,.470,m,Z);fest(s,of);box(a+.24,b-.24,-.022,-.012,.415,.425,sw,X);}
   double gx=(i==0||i==3)?b-.045:a+.045;double gz=i>2?.78:1.02;box(gx-.005,gx+.005,-.022,-.012,gz,gz+.16,sw,X);
   s=solid(so,Z);pl(s,v(1,0,0),b,0);pl(s,v(-1,0,0),-a,0);pl(s,v(0,-1,0),-.021,0);pl(s,v(0,1,0),.6,0);pl(s,v(0,0,-1),-.07,0);pl(s,v(F,0,1),K-.003,0);
  }else{
   s=solid(fr[1],Z);pl(s,v(1,0,0),b,0);pl(s,v(-1,0,0),-a,0);pl(s,v(0,-1,0),-.36,0);pl(s,v(0,1,0),.6,0);pl(s,v(0,0,-1),-.07,0);pl(s,v(F,0,1),K-.003,0);fest(s,.62);
   for(int k=0;k<2;k++){double q=k?b-.02:a;s=solid(ei,Z);pl(s,v(1,0,0),q+.02,0);pl(s,v(-1,0,0),-q,0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.36,0);pl(s,v(0,0,-1),-.07,0);pl(s,v(F,0,1),K,0);fest(s,.2+.3*k);}
   double zs[5]={.075,.47,.83,1.17,1.48};for(int k=0;k<5;k++)fest(box(a+.02,b-.02,.004,.36,zs[k],zs[k]+.022,fr[k%4],X),.15+.17*k);
   s=solid(ei,X);pl(s,v(1,0,0),b,0);pl(s,v(-1,0,0),-a,0);pl(s,v(0,-1,0),0,0);pl(s,v(0,1,0),.36,0);pl(s,v(F,0,1),K,0);pl(s,v(-F,0,-1),-(K-.024),0);fest(s,.4);
   double e=a+.02,z;
   // Fach 4: hohe Buecher, das letzte lehnt an
   z=zs[3]+.022;{double w[7]={.034,.022,.028,.041,.019,.026,.03},h[7]={.232,.205,.226,.247,.198,.214,.22},y[7]={.052,.066,.058,.045,.07,.06,.056};int m[7]={0,4,5,3,1,0,2};double x=e+.004;for(int j=0;j<7;j++){buch(x,z,w[j],h[j],y[j],.17,0,bu[m[j]],(j%2)?-1:gold);x+=w[j]+.0008;}buch(x+.056,z,.024,.222,.062,.165,.25,bu[4],-1);}
   // Fach 3: liegender Stapel, daneben ein Gefaess aus Steinzeug
   z=zs[2]+.022;{double h[4]={.034,.026,.038,.022},w[4]={.27,.25,.235,.20},d[4]={.0,.008,.004,.02};int m[4]={0,1,2,4};for(int j=0;j<4;j++){double xl=b-.33+d[j];box(xl,xl+w[j],.05+d[j],.24,z,z+.0025,bu[m[j]],X);box(xl+.004,xl+w[j],.054+d[j],.236,z+.0025,z+h[j]-.0025,papier,X);box(xl,xl+w[j],.05+d[j],.053+d[j],z,z+h[j],bu[m[j]],X);box(xl+.05,xl+.053,.0497+d[j],.051+d[j],z+.001,z+h[j]-.001,gold,X);box(xl+w[j]-.053,xl+w[j]-.05,.0497+d[j],.051+d[j],z+.001,z+h[j]-.001,gold,X);box(xl,xl+w[j],.05+d[j],.24,z+h[j]-.0025,z+h[j],bu[m[j]],X);z+=h[j]+.0005;}}
   z=zs[2]+.022;prisma(a+.16,.17,.066,z,z+.142,ton1);prisma(a+.16,.17,.069,z+.1425,z+.160,ton1);prisma(a+.16,.17,.014,z+.160,z+.178,fr[2]);
   // Fach 2: Ordnerhohe Baende links, wenige kleine rechts
   z=zs[1]+.022;{double w[5]={.045,.045,.045,.03,.026},h[5]={.292,.292,.292,.25,.238};int m[5]={3,3,3,1,5};double x=e+.004;for(int j=0;j<5;j++){buch(x,z,w[j],h[j],j<3?.05:.062,.2,0,bu[m[j]],j<3?gold:-1);x+=w[j]+.0008;}buch(x+.06,z,.021,.236,.066,.17,.22,bu[0],gold);}
   // Fach 1: zwei Leinenkaesten mit Deckel und Griffschild
   z=zs[0]+.022;for(int j=0;j<2;j++){double xl=a+.045+j*.285,h=j?.215:.215,w=.262;box(xl+.003,xl+w-.003,.053,.33,z,z+h-.052,lein2,Z);box(xl,xl+w,.05,.333,z+h-.05,z+h,lein,X);box(xl+w/2-.034,xl+w/2+.034,.0505,.054,z+.085,z+.115,gold,X);box(xl+w/2-.030,xl+w/2+.030,.0498,.054,z+.089,z+.111,papier,X);}
  }}
 cam(v(1.72,-4.3,1.22),v(1.72,0,1.22),1.035);
 eTop=v(.50,.55,.62);eHor=v(.50,.52,.56);eBot=v(.3,.3,.3);
 light(v(-1.6,-2.3,1.6),v(0,.8,0),v(0,0,.75),v(20,20,20));expo=1.25;
}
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
