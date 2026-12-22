"use strict";
/* All GLSL. The wave functions here are mirrored in game.js (waveH and friends): change both together. */
const HEAD=`#version 300 es
precision highp float;
uniform float uT;uniform vec3 uCam,uSun;uniform sampler2D uNoise,uRip,uRip2,uSky,uFoam;
const float C=7.,HW=48.;
uniform vec4 uWv;   /* height, barrel spacing, barrel width, peakiness */
uniform vec4 uWb;   /* centre of the broken section, chop, hollowness, lightning */
uniform vec3 uPal[9];/* zenith, mid sky, haze, haze by the sun, cloud tint, sunlight, water glow, ambient, land */
uniform vec2 uMood; /* storm, night */
uniform float uBias;
`;
const SKYFN=`
vec3 haze(vec3 d){float s=max(dot(d,uSun),0.);
  return mix(uPal[2],uPal[3],pow(s,3.)*.85+.10)+vec3(.9,.7,.5)*uPal[5]*pow(s,16.)*.30*(1.-uMood.x)+uWb.w*.35;}
vec3 skyBase(vec3 d){
  float e=max(d.y,0.),s=max(dot(d,uSun),0.);
  vec3 c=mix(uPal[1],uPal[0],smoothstep(.05,.60,e));
  c=mix(haze(d),c,1.-exp(-e*11.));
  c+=vec3(1.,.78,.55)*uPal[5]*(pow(s,8.)*.20+pow(s,60.)*.6)*(1.-uMood.x*.9);
  return c;}
vec3 sky(vec3 d,float lod){
  d.y=max(d.y,.0005);
  vec4 k=textureLod(uSky,vec2(atan(d.z,d.x)/6.2831853,sqrt(d.y)),lod);
  vec3 b=skyBase(d);
  if(uMood.y>.0&&lod<1.&&k.a<.9){vec2 g=vec2(atan(d.z,d.x)*95.,asin(d.y)*95.);vec2 i=floor(g),f=fract(g)-.5;
    float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453),h2=fract(h*91.7);vec2 o=vec2(h2-.5,fract(h*37.3)-.5)*.7;
    b+=uMood.y*step(.80,h)*smoothstep(.09+.05*h2,.0,length(f-o))*(.35+1.6*h2*h2)*mix(vec3(.65,.8,1.),vec3(1.,.85,.7),h2)*(.7+.3*sin(uT*3.+h*90.))*smoothstep(.0,.15,d.y);
    float mw=texture(uNoise,vec2(g.x*.004+g.y*.006,g.y*.004-g.x*.002)).r;b+=uMood.y*vec3(.030,.040,.075)*smoothstep(.45,.9,mw)*smoothstep(.05,.4,d.y);}
  vec3 c=b*(1.-k.a)+k.rgb*k.rgb*3.*uPal[4];
  if(uMood.x>0.){vec2 p=d.xz/(d.y+.16);float n=texture(uNoise,p*.050+uT*.0022).r*.6+texture(uNoise,p*.13-uT*.003).r*.4,m=texture(uNoise,p*.021+.4+uT*.001).r;
    float sh=smoothstep(.25,.80,n*.7+m*.45);
    vec3 st=mix(uPal[0]*.55,uPal[1]*1.45,sh)*(1.+uWb.w*4.*smoothstep(.35,.75,m));
    c=mix(c,mix(st,haze(d),exp(-d.y*7.)),uMood.x*.94);}
  return c;}
vec3 fogIt(vec3 c,vec3 P){vec3 v=P-uCam;float l=length(v);v/=l;
  float f=1.-exp(-l*.00020-l*l*4e-8);return mix(c,haze(normalize(vec3(v.x,max(v.y,0.),v.z))),f*.93);}
`;
const WAVEFN=`
/* metres outside the broken section; it is the same shape on both sides */
float edgeAt(float x){return abs(x-uWb.x)-HW;}
float ends(float x){return smoothstep(900.,600.,abs(x));}
float curlAt(float x){float L=uWv.y,k=floor(x/L+.5);
  float c=k*L+38.*sin(k*2.4+uT*.09),w=(46.+9.*sin(k*4.1))*uWv.z,d=edgeAt(x);
  float s=(1.-smoothstep(w*.38,w,abs(x-c)))*(.93+.07*sin(uT*.5+k)),on=smoothstep(-17.,-6.,d);
  return max(s*on,on*(1.-smoothstep(3.,30.,d)))*smoothstep(680.,560.,abs(x));}
float brokenAt(float x){return smoothstep(-5.,-20.,edgeAt(x));}
float ampAt(float x){float d=edgeAt(x);
  return uWv.x*(1.+uWv.w*(.62*sin(x*.023+uT*.10+1.)+.38*sin(x*.052-uT*.16))+.03*sin(x*.13)+.07*curlAt(x))*mix(.50,1.,smoothstep(-46.,-3.,d))*mix(.07,1.,ends(x));}
float chop(vec2 p){float z=p.y+C*uT;
  return uWb.y*(.30*sin(p.x*.11+z*.17+uT*.4)+.24*sin(p.x*-.19+z*.13-uT*.5)+.17*sin(p.x*.31+z*.27+uT*.9)+.12*sin(p.x*-.47+z*.41+uT*1.2)+.08*sin(p.x*.83+z*.59-uT*1.5)+.05*sin(p.x*-.71+z*1.13+uT*1.9));}
float waveH(vec2 p){float c=curlAt(p.x),A=ampAt(p.x),z=p.y,h;
  float R=uWv.x/16.,W=mix(35.,27.,c)*R,e=mix(2.3,3.7,c)+uWb.z*(1.-c);
  h=z>=0.?A*pow(max(1.-z/W,0.),e):A*exp(-z*z/(210.*R*R));
  h-=1.3*exp(-pow((z-W)/9.,2.));
  /* open water: long swells to launch off, either side of the wave */
  float far=max(smoothstep(38.*R,105.*R,z),smoothstep(26.*R,80.*R,-z));
  h+=far*(1.35*sin(p.x*.030+z*.135+uT*.42)+1.05*sin(p.x*-.071+z*.088-uT*.36)+.8*sin(p.x*.012+z*.049+uT*.2))*(.65+.35*uWb.y)*smoothstep(520.,380.,z);
  /* steps and wedges running down the face, then the rolling pile of whitewater behind the break */
  float f=z/(12.*R);h+=uWv.w*3.2*R*sin(p.x*.085-z*.13/R+uT*.35)*max(0.,f*(2.-f))*step(0.,z)*step(z,24.*R)*(1.-c)*ends(p.x);
  float b=brokenAt(p.x);
  if(b>0.){float q=(z-10.*R)/(7.5*R),u=p.x*.42,w=z*.55-uT*4.;
    h+=b*exp(-q*q)*R*(4.6+1.1*sin(u+sin(w)*1.3)+.8*sin(u*2.3-w*1.4)+.5*sin(u*4.1+w*2.2))*(.45+.55*exp(edgeAt(p.x)*.012));}
  return h+chop(p)*mix(1.6,.55,smoothstep(50.,20.,abs(z)));}
/* 1 = sunlit, 0 = in the shadow the wave throws towards the beach */
float sunVis(vec3 p){if(p.z<0.)return smoothstep(-60.,-1.,p.z)>.0&&p.y<1.?1.:1.;
  float t=p.z/-uSun.z,y=p.y+t*uSun.y,x=p.x+t*uSun.x;
  return smoothstep(-1.2,1.6+t*.05,y-ampAt(x)*.97);}
`;

const SEA_VS=HEAD+WAVEFN+`
layout(location=0) in float aX;layout(location=1) in vec2 aR;
uniform mat4 uVP;uniform float uOx;uniform vec3 uRid;uniform vec4 uRow[90];
out vec3 vP,vN;out vec4 vI;/* arc, curl, lip s, kind */
vec3 lip(float x,float s,float inner){
  float c=curlAt(x),A=ampAt(x),y0=waveH(vec2(x,0));
  float rag=texture(uNoise,vec2(x*.021,uT*.05)).r-.5;
  float len=c*(1.+rag*.22);
  vec3 q=vec3(x,y0+len*(1.7*s-(A*.95+1.7)*s*s),A*.90*len*s);
  q.z+=c*s*.35*sin(x*.8+s*7.-uT*5.);
  float z0=1.1*c+.01;
  return q+(1.-s*s)*inner*vec3(0,waveH(vec2(x,z0))-y0,z0);}
void main(){
  float x=aX+uOx,k=aR.x,v=aR.y,e=.4,c=curlAt(x);
  vec3 P,N;float arc,s=0.;
  if(k<.5||k>2.5){int ri=int(v+.5);v=uRow[ri>>2][ri&3];
    float z=k>2.5?v+(1.1*c+.01)*exp(-v*.5):v;
    P=vec3(x,waveH(vec2(x,z)),z);
    float d=max(e,length(vec2(aX,z-uCam.z))*.012);
    N=normalize(vec3(waveH(vec2(x-d,z))-waveH(vec2(x+d,z)),2.*d,waveH(vec2(x,z-d))-waveH(vec2(x,z+d))));
    arc=k>2.5?z-P.y:z-ampAt(x);
  }else{
    s=v;float inn=step(1.5,k);
    P=lip(x,s,inn);
    vec3 a=lip(x+.5,s,inn)-P,b=lip(x,s+.03,inn)-lip(x,s-.03,inn);
    N=cross(b,a);N=length(N)>1e-5?normalize(N):vec3(0,1,0);if(inn>.5)N=-N;
    N=normalize(mix(vec3(0,.5,inn>.5?.86:.2),N,smoothstep(.0,.12,c*s+.02)));
    arc=-ampAt(x)-s*19.*c;
  }
  vec2 q=vec2(x,arc+C*uT);float l=clamp(log2(max(length(vec2(aX,P.z-uCam.z))-60.,1.)*.03+1.)+1.,0.,6.);
  float b=(textureLod(uRip,q/38.+vec2(uT*.004,-uT*.010),l).b-.5)*4.06+(textureLod(uRip,q.yx*vec2(-1,1)/57.+uT*.006,l).b-.5)*4.06*.6;
  P+=N*b*.42*smoothstep(1.2,5.,length(P-uRid))*(1.-.6*step(.5,k)*step(k,2.5));
  vP=P;vN=N;vI=vec4(arc,c,s,k);
  gl_Position=uVP*vec4(P,1);
}`;

const SEA_FS=HEAD+SKYFN+WAVEFN+`
in vec3 vP,vN;in vec4 vI;layout(location=0) out vec4 o;
uniform vec3 uRid,uRidUp,uRidF;uniform float uRidS;uniform vec3 uStk[8];
float n(vec2 p){return texture(uNoise,p).r;}
void main(){
  float arc=vI.x,c=vI.y,s=vI.z,k=vI.w;
  vec3 V=uCam-vP;float dist=length(V);V/=dist;
  bool isLip=k>.5&&k<2.5;
  vec3 N=normalize(vN);
  float A=ampAt(vP.x),front=smoothstep(-1.5,.5,vP.z);
  vec2 q=vec2(vP.x,arc+C*uT);           /* water-fixed coordinates: they climb the face */
  /* two simulated ocean tiles, each used twice at different scales and headings; mipmaps fade them with distance */
  vec4 r1=texture(uRip,q/38.+vec2(uT*.004,-uT*.010),uBias),r2=texture(uRip,q.yx*vec2(-1,1)/57.+uT*.006,uBias),
       r3=texture(uRip2,q/6.5+vec2(uT*.03,-uT*.09),uBias),r4=texture(uRip2,q.yx*vec2(1,-1)/3.1+vec2(-uT*.11,uT*.07),uBias),r5=texture(uRip2,q/19.+vec2(-uT*.02,-uT*.04),uBias);
  vec2 w1=(r1.rg-.5)*2.,w2=(vec2(-r2.g,r2.r)-vec2(-.5,.5))*2.,w3=(r3.rg-.5)*2.,w4=(vec2(-r4.g,r4.r)-vec2(-.5,.5))*2.,w5=(r5.rg-.5)*2.;
  float face=smoothstep(.15,.6,1.-N.y);
  vec2 g=w1*.72+w2*.45+w5*.62+w3*.62+w4*.42;
  g*=mix(1.,.80,face);
  float lump=(r1.b+r2.b*.6+r5.b*.8)/2.4;      /* 0..1 height of the chop */
  vec3 T=normalize(vec3(1,0,0)-N*N.x),B=cross(T,N);
  vec3 M=normalize(N-T*g.x-B*g.y);
  if(dot(M,V)<.02)M=normalize(M+V*(.02-dot(M,V)));
  float sun=sunVis(vP);
  if(isLip)sun=mix(.75,1.,step(k,1.5));
  /* rider shadow: closest approach of the sun ray to the body and board */
  if(uRidS>0.&&dist<90.){
    vec3 r=uRid-vP;float t=dot(r,uSun);
    vec3 b=r-uSun*t;float h=clamp(-dot(b,uRidUp)/max(1.-pow(dot(uRidUp,uSun),2.),.2),0.,1.7);
    float d1=length(b+uRidUp*h-uSun*dot(uRidUp*h,uSun))-.24;
    float f=clamp(-dot(b,uRidF)/max(1.-pow(dot(uRidF,uSun),2.),.2),-1.,1.);
    float d2=length(b+uRidF*f-uSun*dot(uRidF*f,uSun))-.26;
    sun*=mix(1.,smoothstep(-.05,.28,min(d1,d2)),step(-.3,t)*.85);
  }
  float up=clamp(vP.y/A,0.,1.1);
  /* body colour: navy in the pit, teal in the open, lit from behind near the crest */
  float mott=n(q*vec2(.019,.031)),cells=clamp((lump-.5)*2.6+.5+(r3.b-.5)*.9,0.,1.3);
  vec3 body=mix(vec3(.0025,.026,.050),vec3(.004,.082,.108),.25+.75*sun);
  body*=(.62+.76*cells)*uPal[7]*mix(vec3(1),uPal[5],.35*sun);
  body*=.72+.56*mott;
  float pit=smoothstep(.50,.02,up)*smoothstep(70.,20.,vP.z)*front;
  body=mix(body,vec3(.0015,.016,.040),pit*.75*(1.-sun*.8));
  float back=.45+.55*pow(max(dot(-V,normalize(vec3(uSun.x,.1,uSun.z))),0.),1.5);
  float thin=smoothstep(.36,1.0,up)*front*(1.-smoothstep(18.,28.,vP.z));
  if(isLip)thin=1.;
  float glow=thin*back*(.30+.50*smoothstep(.25,.75,mott)+.95*cells*cells);
  body+=uPal[6]*mix(vec3(.0,.185,.195),vec3(.045,.47,.40),smoothstep(.72,1.05,up+(isLip?.3:0.)))*max(glow,0.);
  if(isLip)body+=uPal[6]*vec3(.10,.30,.23)*(1.-s*.6)*c*(.35+.9*cells)*back;
  body+=uPal[6]*vec3(0,.035,.04)*sun*max(dot(M,uSun),0.);
  /* small swell tops let light through too */
  body+=uPal[6]*vec3(.0,.11,.11)*smoothstep(.4,2.6,vP.y)*(1.-front*step(vP.z,36.))*sun;
  /* reflection, blocked where the wave wall stands in the way */
  float F=.02+.98*pow(1.-max(dot(M,V),0.),5.);
  if(isLip)F*=.5;F*=mix(.85,.42,smoothstep(8.,260.,dist));
  vec3 R=reflect(-V,M);R.y=abs(R.y);
  vec3 rc=sky(normalize(R+vec3(0,.10,0)),4.);rc=mix(rc,vec3(.10,.30,.38)*mix(vec3(1),uPal[6],.5)*dot(rc,vec3(.45,.6,.35)),.45);
  if(vP.z>0.&&R.z<0.&&!isLip){float hit=vP.y+R.y/-R.z*vP.z;rc=mix(vec3(.006,.10,.125)*uPal[7],rc,smoothstep(A*.7,A*1.08,hit));}
  if(k>1.5&&k<2.5)rc=vec3(.01,.12,.15)*uPal[7];
  vec3 col=mix(body,min(rc,vec3(3.)),F*.9);
  /* sun glitter */
  vec3 hv=normalize(V+uSun);float nh=max(dot(M,hv),0.);
  float rough=mix(700.,90.,smoothstep(5.,300.,dist));
  /* widen highlights where the ripples are finer than a pixel, instead of letting them sparkle */
  vec3 mx=dFdx(M),my=dFdy(M);float vr=min((dot(mx,mx)+dot(my,my))*.5,.25);rough=1./(1./rough+vr*.9);
  float sp=pow(nh,rough)*(rough+8.)*.030+pow(nh,40.)*.10;
  col+=vec3(1.,.80,.55)*uPal[5]*min(sp,14.)*sun*(.25+F*3.);

  /* foam: how much belongs here, then the simulated foam sheet decides exactly where */
  float land=A*.90*c,fz=vP.z,amt=0.;
  vec2 dr=vec2(w1.x,w1.y)*1.4;
  float streak=n(vec2(q.x*.022+w1.x*.05,q.y*.0062)),strk2=n(vec2(q.x*.009+.3,q.y*.004)),open=smoothstep(.50,.74,n(q*.0046+.2));
  amt+=smoothstep(.54,.82,streak)*smoothstep(.44,.66,strk2)*.80*smoothstep(-6.,1.,fz)*(1.-smoothstep(26.,60.,fz));
  amt+=open*.52*smoothstep(28.,62.,fz)+open*.44*smoothstep(-8.,-30.,fz)+.055;
  amt+=smoothstep(.70,.95,lump)*.34;                                   /* little whitecaps on the chop */
  if(abs(fz)>70.)for(int i=0;i<8;i++){float d=length(vP.xz-uStk[i].xy)-uStk[i].z*(1.02+.10*sin(atan(vP.z-uStk[i].y,vP.x-uStk[i].x)*5.+float(i)));amt+=1.15*exp(-pow((d-1.)/(2.2+.7*sin(uT*1.1+float(i)*2.)),2.))+.5*smoothstep(16.,2.,d)*step(0.,d);}
  float br=brokenAt(vP.x),SZ=uWv.x/16.;
  amt+=br*1.35*smoothstep(-5.*SZ,1.,fz)*(1.-smoothstep(24.*SZ,46.*SZ,fz+streak*14.));
  if(!isLip){
    amt+=c*1.3*exp(-pow((fz-land-1.)/3.8,2.));
    amt+=c*(.04+.42*smoothstep(.50,.76,streak))*smoothstep(1.,5.,fz)*(1.-smoothstep(land,land+15.,fz));
    amt+=.62*exp(-fz*fz/1.1)*(.30+c)*smoothstep(.35,.6,n(vec2(q.x*.03,uT*.05)));
    amt+=smoothstep(395.,480.,fz)*1.25*smoothstep(.30,.55,n(vec2(q.x*.002,fz*.012+uT*.02)));
  }else{
    float st=n(vec2(q.x*.050,s*.05-uT*.04));
    amt+=smoothstep(.55,1.02,s+(st-.5)*.9)*1.05+(k<1.5?.26+.45*smoothstep(.45,.7,st):.16*smoothstep(.5,.8,st));
    float ragged=texture(uFoam,vec2(q.x/9.,s*1.1-uT*.35)).g*.6+texture(uFoam,vec2(q.x/3.7,s*2.7-uT*.6)).g*.4;
    if(s>.80&&ragged<(s-.80)*4.6)discard;
  }
  vec2 f1=(q+dr)/vec2(15.,19.),f2=(q.yx+dr)/vec2(6.3,-5.3)+.37;
  vec3 a1=texture(uFoam,f1,uBias).rgb,a2=texture(uFoam,f2,uBias).rgb;
  float lace=a1.g*.66+a2.g*.34;lace=smoothstep(.10,.90,lace);
  amt=clamp(amt,0.,1.25);
  float aa=.05+dist*.0011;
  float cov=smoothstep(1.-amt-aa,1.-amt+aa+.16,lace)*smoothstep(0.,.10,amt);
  float thick=smoothstep(.25,1.1,amt+(lace-.5)*.5);
  /* relief: compare foam height towards the sun */
  float hh=a1.b*.55+a2.b*.45;
  vec2 sd=normalize(vec2(dot(uSun,T),dot(uSun,B))+1e-4)*.011;
  float hs=texture(uFoam,f1+sd).b*.55+texture(uFoam,f2+sd.yx*vec2(1,-1)*2.2).b*.45;
  float rel=clamp(.5+(hh-hs)*3.2*(1.-smoothstep(30.,160.,dist)),0.,1.25);
  vec3 fn=normalize(N-T*g.x*.55-B*g.y*.55);
  vec3 fc=uPal[7]*vec3(.200,.245,.345)*(.50+.75*hh)*(.7+.6*rel)+vec3(1.10,.87,.62)*uPal[5]*sun*(.20+.85*max(dot(fn,uSun)*.8+.2,0.))*(.35+1.05*rel*hh*1.5);
  fc+=uPal[6]*vec3(.02,.17,.16)*thin*back*(1.-thick*.6);
  fc=mix(fc*vec3(.62,.86,.92),fc,thick);
  col=mix(col,fc,cov*mix(.70,.97,thick));
  col+=uPal[7]*vec3(.0,.060,.066)*smoothstep(.15,.8,amt)*(1.-cov)*(.35+.65*sun);
  if(uMood.y>0.){ /* stirred-up plankton lights the night water */
    float near=exp(-length(vP-uRid)*.16),st=smoothstep(.10,.75,amt);
    vec3 e=vec3(.015,.42,.95)*cov*(.25+.9*rel*hh)*(.30+.70*smoothstep(.2,.9,amt))+vec3(.0,.20,.55)*(1.-cov)*st*.45;
    e+=vec3(.02,.55,1.)*near*(.35+cells)*.8+vec3(.0,.30,.62)*thin*cells*cells*.55;
    e+=vec3(.2,.9,1.)*step(.985,r3.b*.5+r4.b*.5+.18*amt+.2*near)*1.5;
    col+=e*uMood.y*.34;}
  col*=1.+uWb.w*2.2;
  o=vec4(fogIt(col,vP),1.+(isLip||fz<0.?0.:clamp(N.z/max(N.y,.1),0.,8.)*.125));
}`;

/* foam trail left on the water behind the board */
const WAKE_VS=HEAD+WAVEFN+`
layout(location=0) in vec4 aP;layout(location=1) in vec3 aQ;uniform mat4 uVP;out vec3 vP;out vec4 vU;
void main(){vP=aP.xyz;vU=vec4(aP.w,aQ);vec4 g=uVP*vec4(aP.xyz,1);g.z-=.0012*g.w;gl_Position=g;}`;
const WAKE_FS=HEAD+SKYFN+WAVEFN+`
in vec3 vP;in vec4 vU;layout(location=0) out vec4 o;
void main(){float x=vU.x,age=vU.y,len=vU.z,str=vU.w;
  float e=abs(x)*(1.+.6*(texture(uNoise,vec2(len*.031,x*.02)).r-.5)*smoothstep(0.,.2,age));
  float edge=exp(-pow((e-.70)/.22,2.)),mid=exp(-e*e*6.)*(1.-smoothstep(.0,.45,age)),wd=.34+age*3.4;
  vec3 f=texture(uFoam,vec2(x*wd,len)/7.).rgb,f2=texture(uFoam,vec2(x*wd,len).yx/3.1).rgb;
  float p=f.b*.5+f2.b*.5,am=clamp((edge*.95+mid*1.4+.34*(1.-e))*(1.02-age)*str*1.0,0.,1.05);
  float head=smoothstep(.004,.05,age);am*=.35+.65*head;
  float a=smoothstep(1.-am-.07,1.-am+.16,smoothstep(.1,.9,f.g*.6+f2.g*.4))*(1.-smoothstep(.55,1.,age))*smoothstep(1.,.85,e);
  float sun=sunVis(vP);
  vec3 c=uPal[7]*vec3(.215,.26,.36)*(.45+.95*p)+vec3(1.10,.87,.62)*uPal[5]*sun*(.15+1.15*p)+uMood.y*vec3(.02,.34,.80)*(1.-age)*(.4+p);
  o=vec4(fogIt(c,vP)*a,a);}`;

const FULL_VS=`#version 300 es
out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,.99999,1);}`;

/* the cloud panorama ships as colour plus opacity; join them into one texture */
const JOIN_FS=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB;void main(){o=vec4(texture(uA,vU).rgb,texture(uB,vU).r);}`;

const SKY_FS=HEAD+SKYFN+`
in vec2 vU;layout(location=0) out vec4 o;uniform vec3 uF,uR,uU;uniform vec2 uJit;
void main(){
  vec2 p=vU*2.-1.-uJit;vec3 d=normalize(uF+uR*p.x+uU*p.y);
  vec3 c=sky(d,0.);
  float cl=textureLod(uSky,vec2(atan(d.z,d.x)/6.2831853,sqrt(max(d.y,.0005))),0.).a;
  c+=mix(vec3(1.,.86,.64)*26.*uPal[5],vec3(2.6,2.8,3.)*(.7+.5*texture(uNoise,vec2(dot(d,normalize(cross(uSun,vec3(0,1,0)))),d.y)*9.).r),uMood.y)*smoothstep(mix(.99935,.99952,uMood.y),mix(.99975,.99960,uMood.y),dot(d,uSun))*(1.-cl)*(1.-uMood.x);
  /* far islands out to sea */
  float a=atan(d.x,-d.z),e=d.y;
  float is=0.;
  is=max(is,.021*exp(-pow((a-.52)/.035,2.))*(.7+.6*texture(uNoise,vec2(a*.9,.2)).r));
  is=max(is,.012*exp(-pow((a-.80)/.022,2.)));is=max(is,.017*exp(-pow((a+1.02)/.04,2.))*(.6+.8*texture(uNoise,vec2(a*1.3,.7)).r));
  if(e<is-.001)c=mix(vec3(.10,.19,.24)*uPal[8],haze(d),.52);
  if(e<0.)c=haze(vec3(d.x,0,d.z));
  o=vec4(c,1);
}`;

const LAND_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;uniform mat4 uVP;uniform float uOx;out vec3 vP;out vec2 vT;
void main(){vP=aP+vec3(uOx,0,0);vT=aU;gl_Position=uVP*vec4(vP,1);}`;
const LAND_FS=HEAD+SKYFN+`
in vec3 vP;in vec2 vT;layout(location=0) out vec4 o;uniform sampler2D uLand;
void main(){
  vec3 g=texture(uLand,vT,uBias).rgb;g=g*g*1.5*uPal[8]*(1.+uWb.w*3.);
  float a=texture(uNoise,vec2(vP.x*.031,vP.y*.037+vP.z*.02)).r,b=texture(uNoise,vec2(vP.x*.11,vP.y*.13+vP.z*.06)).r;
  g*=.62+.48*a+.32*b;
  float cloud=smoothstep(.38,.62,texture(uNoise,vP.xz*.00036+uT*.0007).r);
  g*=mix(vec3(.50,.56,.66),vec3(1.08),cloud);
  float m=exp(-max(vP.y,0.)*.028)*.30;
  o=vec4(mix(fogIt(g,vP),haze(normalize(vP-uCam)),m*.7),1);
}`;

/* skinned surfer and board */
const BODY_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aW;layout(location=3) in vec4 aI;layout(location=4) in vec3 aC;layout(location=5) in float aO;layout(location=6) in float aM;
uniform mat4 uVP,uM;uniform float uScl;uniform mat4 uB[15];out vec3 vP,vN,vL,vC;out float vO;flat out float vM;
void main(){mat4 s=uB[int(aI.x)]*aW.x+uB[int(aI.y)]*aW.y+uB[int(aI.z)]*aW.z+uB[int(aI.w)]*aW.w;vec3 p=aP*uScl;
  if(aM>1.5&&aM<2.5)p+=vec3(sin(uT*9.+aP.y*60.),0.,sin(uT*7.3+aP.x*50.))*.0035*smoothstep(.5,1.,aO);
  vec4 w=uM*(s*vec4(p,1));vP=w.xyz;vL=p;vC=aC*aC;vO=aO;vM=aM;vN=mat3(uM)*(mat3(s)*aN);gl_Position=uVP*w;}`;
const BODY_FS=HEAD+SKYFN+`
in vec3 vP,vN,vL,vC;in float vO;flat in float vM;layout(location=0) out vec4 o;uniform float uSunV,uFlow,uRival;
float n(vec2 p){return texture(uNoise,p).r;}
void main(){
  vec3 V=normalize(uCam-vP),N=normalize(vN),c=vC;if(dot(N,V)<0.&&vM>.5)N=-N;
  float ao=vO,gl=.5,pw=60.,wrap=.0,fz=.04;vec3 sss=vec3(0);
  if(vM>7.5){ /* dolphin: dark back, pale belly, wet all over */
    float b=smoothstep(-.10,.09,vL.y+.05*sin(vL.x*3.)+.03*(n(vL.xz)-.5));c=mix(vec3(.42,.43,.44),vec3(.065,.085,.11),b);
    c=mix(c,vec3(.01),smoothstep(.028,.018,length(vec2(vL.x-.78,vL.y-.025))));gl=1.;pw=130.;fz=.05;ao=.95;
  }else if(vM>6.5){ /* shark fin */
    c=mix(vec3(.075,.095,.11),vec3(.16,.18,.19),smoothstep(.1,1.,vL.y)*.6+n(vL.xy*.9)*.5);gl=.8;pw=70.;
  }else if(vM>5.5){ /* glass fishing float in its rope net */
    float a=atan(vL.z,vL.x)*3.,b=asin(clamp(vL.y,-1.,1.))*3.6;float w=min(abs(fract((a+b)*.55)-.5),abs(fract((a-b)*.55)-.5));
    float rope=1.-smoothstep(.055,.085,w);float rim=pow(1.-max(dot(N,V),0.),2.);
    c=mix(vec3(1.,.42,.04)*(.45+.9*rim),vec3(.42,.32,.19)*(.6+.6*n(vL.xy*6.)),rope);gl=1.-.8*rope;pw=400.;fz=.06;ao=1.;
    sss=vec3(1.2,.5,.08)*(1.-rope);
  }else if(vM>4.5){ /* wet basalt */
    float q=n(vP.xz*.045+vP.y*.021)*.5+n(vec2(vP.x+vP.z,vP.y*2.2)*.11)*.3+n(vP.xy*.31)*.2;c=mix(vec3(.022,.022,.024),vec3(.135,.115,.092),q);
    c=mix(c,vec3(.045,.085,.020)*(.6+q),smoothstep(.35,.7,N.y+(q-.5)*.8)*smoothstep(4.,9.,vP.y));c*=mix(.45,1.,smoothstep(.2,2.6,vP.y));
    N=normalize(N+vec3(q-.5,n(vP.yz*.09)-.5,n(vP.xy*.13)-.5)*1.7);gl=.9;pw=55.;fz=.05;ao=.8;
  }else if(vM>3.5){ /* board: glassed white deck, coral rails, one pinline, wax by the back foot */
    float t=vL.x,w=abs(vL.z),r1=t+w*.55;
    c=vec3(.80,.77,.69);
    c=mix(c,vec3(.72,.030,.018),smoothstep(.355,.360,r1));
    c=mix(c,vec3(.93,.38,.04),smoothstep(.008,.004,abs(r1-.315)-.020));
    c=mix(c,vec3(.02,.13,.17),smoothstep(.006,.003,abs(r1-.262)-.007));
    c=mix(c,vec3(.72,.030,.018),step(t+w*.4,-.74));
    c=mix(c,vec3(.04),(1.-smoothstep(.003,.003+fwidth(w)*1.5,w))*min(1.,.012/max(fwidth(w),1e-4)));
    float wax=smoothstep(.45,.7,n(vL.xz*2.2))*smoothstep(.62,.30,abs(t+.05))*step(.5,N.y*0.+1.);
    c=mix(c,vec3(.74,.73,.70),wax*.45);
    c+=vec3(1.,.35,.05)*uFlow*.35;gl=mix(1.,.35,wax);pw=260.;fz=.05;ao=1.;
  }else if(vM>2.5){gl=1.;pw=300.;
  }else if(vM>1.5){ /* wet, sun-bleached hair */
    c*=.35+.75*ao;gl=.35;pw=22.;wrap=.35;
  }else if(vM>.5){ /* board shorts */
    float y=vL.y,x=vL.x,f=n(vec2(x*2.6+vL.z*1.7,y*.85))*.6+n(vec2(x*6.+vL.z*4.,y*2.1))*.4;
    N=normalize(N+vec3((f-.5)*1.3,(f-.5)*.4,(n(vec2(vL.z*3.,y))-.5)*1.1));
    float side=smoothstep(.012,.0,abs(abs(x)-.185)-.032),wv=sin((x+vL.z)*31.+sin(y*24.)*1.3);
    c=mix(vec3(.012,.020,.040),vec3(.020,.075,.095),smoothstep(-.1,.1,wv));
    c=mix(c,vec3(.62,.035,.02),step(y,.80+.014*sin(x*50.))*step(.0,1.));
    c=mix(c,vec3(.72,.66,.54),step(abs(y-.812-.014*sin(x*50.)),.006));
    c=mix(c,vec3(.72,.66,.54),step(1.022,y));
    c*=.65+.6*f;gl=.12;pw=14.;wrap=.15;
  }else{ /* skin: pores, tan variation, red light bleeding past the shadow edge, salt-water sheen */
    float p=n(vL.xy*3.1+vL.z*2.),q=n(vL.xy*17.+vL.z*13.);
    c*=vec3(.88)+vec3(.20,.24,.26)*(p-.2)+.10*(q-.5);
    N=normalize(N+(q-.5)*.16*vec3(1,.5,-1));
    float drops=smoothstep(.70,.80,n(vL.xy*9.+vL.z*7.+3.));
    gl=.42+.7*drops;pw=mix(34.,140.,drops);wrap=.18;fz=.035;
    sss=vec3(.55,.10,.045);
  }
  if(uRival>.5&&vM>.5&&vM<4.5){if(vM>3.5||vM<1.5)c=uRival<1.5?c.bgr*vec3(.9,1.1,1.):uRival<2.5?c.grb*vec3(1.,.75,1.4):uRival<3.5?vec3(c.r,c.r*.60+c.g*.4,c.b*.6):uRival<4.5?vec3(c.r*.55+c.g*.4,c.g,c.r*.9):vec3(dot(c,vec3(.9,.3,.2)));
    else c*=uRival<1.5?.22:uRival<2.5?.55:uRival<3.5?.12:uRival<4.5?.35:.9;}
  float d=dot(N,uSun),l=max((d+wrap)/(1.+wrap),0.)*uSunV;
  vec3 sunC=vec3(3.0,2.25,1.48)*uPal[5];
  float up=N.y*.5+.5;
  vec3 amb=mix(vec3(.10,.24,.26),vec3(.46,.56,.70),up)*ao*(.80+.20*uSunV);
  amb+=vec3(.30,.24,.18)*max(dot(N,V),0.)*ao;
  amb*=mix(uPal[7],vec3(1),.25)*(1.+uWb.w*3.);amb+=uMood.y*vec3(.01,.16,.32)*(1.-up);
  vec3 r=c*(amb*1.15+sunC*l*mix(.55,1.,ao));
  r+=c*sss*sunC*uSunV*smoothstep(-.35,.05,d)*smoothstep(.45,.05,d)*.55;
  float nv=max(dot(N,V),0.),fr=fz+(1.-fz)*pow(1.-nv,5.);
  vec3 R=reflect(-V,N);
  r+=mix(vec3(.02,.09,.11),sky(vec3(R.x,abs(R.y),R.z),4.),smoothstep(-.3,.2,R.y))*fr*gl*ao*.9;
  float nh=max(dot(N,normalize(V+uSun)),0.);
  r+=sunC*(pow(nh,pw)*(pw+8.)*.0125+pow(nh,pw*.25)*.05)*gl*uSunV*max(d+.1,0.)*ao;
  /* rim where the low sun wraps round from behind */
  r+=c*vec3(3.6,2.3,1.2)*uPal[5]*pow(1.-nv,3.)*max(dot(-V,uSun),0.)*uSunV*ao*(vM<.5?1.2:.7);
  o=vec4(r,0.);   /* alpha 0 keeps the rider out of the motion blur */
}`;

/* spray: camera-facing puffs stretched along their motion, drawn at half size with soft depth */
const PT_VS=HEAD+WAVEFN+`
layout(location=0) in vec4 aP;layout(location=1) in vec4 aV;/* vel, alpha*/layout(location=2) in vec2 aS;/* seed, kind or age */
uniform mat4 uVP;uniform vec3 uR,uU,uF,uRid;out vec2 vQ;out vec4 vC;out float vZ;out vec3 vL;flat out vec4 vS;
void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  bool drop=aS.y>.5;
  vec2 v=vec2(dot(aV.xyz,uR),dot(aV.xyz,uU));float sp=length(v);
  vec2 d=sp>.01?v/sp:vec2(1,0);
  float st=1.+min(sp*(drop?.10:.035),drop?6.:.8);
  vec2 k=d*q.x*st+vec2(-d.y,d.x)*q.y;
  vec3 P=aP.xyz+(uR*k.x+uU*k.y)*aP.w;
  vZ=dot(P-uCam,uF);
  /* turn sprite space at random, and carry the sun direction into it */
  float a=aS.x*61.,ca=cos(a),sa=sin(a);mat2 m=mat2(ca,sa,-sa,ca);
  vQ=m*q*.97;
  vec3 s=vec3(dot(uSun,uR),dot(uSun,uU),dot(uSun,uF));vec2 ls=m*vec2(dot(s.xy,d),dot(s.xy,vec2(-d.y,d.x)));
  float sun=sunVis(aP.xyz+vec3(0,aP.w*.4,0));
  vec3 dir=normalize(aP.xyz-uCam);float mu=max(dot(dir,uSun),0.);
  vL=vec3(ls,s.z);
  vC=vec4(uPal[5]*vec3(1.,.78,.545)*sun*(1.55+1.3*pow(mu,6.)),aV.w*(drop?smoothstep(1.,4.,vZ):smoothstep(2.5,11.,vZ)));
  /* thin out whatever drifts between the lens and the surfer */
  vec3 tr=uRid-uCam;float rz=length(tr),off=length(cross(dir,tr));vC.a*=mix(1.,.22,smoothstep(aP.w+2.6,aP.w*.5+.6,off)*smoothstep(rz+.3,rz-1.,vZ)*float(!drop));
  float id=floor(fract(aS.x*7.13)*16.);
  vS=vec4(mod(id,4.),floor(id/4.),aS.y,m[0][1]);
  gl_Position=aV.w<=.002?vec4(2,2,2,1):uVP*vec4(P,1);
}`;
const PT_FS=HEAD+`
in vec2 vQ;in vec4 vC;in float vZ;in vec3 vL;flat in vec4 vS;layout(location=0) out vec4 o;uniform sampler2D uDepth,uSp,uSpA;uniform vec2 uPx;uniform vec2 uNF;
void main(){
  float z=texture(uDepth,gl_FragCoord.xy*uPx).r;
  float lin=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));
  bool drop=vS.z>.5;
  float soft=clamp((lin-vZ)/(drop?.05:.9),0.,1.),a,l;vec3 amb=vec3(.215,.255,.345)*uPal[7]*(1.+uWb.w*3.)+uMood.y*vec3(.0,.035,.085);
  if(drop){float r=length(vQ)/.97;a=smoothstep(1.,.2,r);l=.75;}
  else{
    vec2 uv=clamp(vec2(vQ.x,-vQ.y)*.5+.5,.004,.996);
    uv=(uv+vS.xy)*.25;
    vec2 g=texture(uSpA,uv).rg;vec3 c=texture(uSp,uv).rgb;c*=c;g.g*=g.g;
    float age=vS.z*2.;               /* sheets tear open as they age */
    a=smoothstep(age*.42,age*.42+.62,g.r)*smoothstep(.96,.70,length(vQ));
    vec3 L=vL*vL;
    l=c.r*L.x*step(0.,vL.x)+c.g*L.x*step(vL.x,0.)+(vL.y>0.?c.b:.35*(1.-c.b)+.15)*L.y+(vL.z>0.?g.g*1.15:.62)*L.z;
    amb*=.62+.75*c.b;
  }
  a*=soft*vC.a;if(a<.004)discard;
  o=vec4((vC.rgb*l+amb)*a,a);
}`;

const COMP_FS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA,uB;out vec4 o;
void main(){vec4 a=texture(uA,vU),b=texture(uB,vU);o=vec4(a.rgb*(1.-b.a)+b.rgb,mix(a.a,1.,b.a));}`;
/* temporal resolve: jittered frames are reprojected and gathered into a full-resolution picture */
const TAA_FS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA,uH,uDepth;uniform mat4 uInv,uPrev;uniform vec3 uFlow;uniform vec2 uSz,uJ,uOut;uniform float uReset;out vec4 o;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
vec3 cat(sampler2D t,vec2 uv,vec2 sz){vec2 p=uv*sz,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;
  vec2 a=(c-1.)/sz,b=(c+w2/w)/sz,d=(c+2.)/sz;
  vec3 r=texture(t,vec2(b.x,a.y)).rgb*w.x*w0.y+texture(t,vec2(a.x,b.y)).rgb*w0.x*w.y+texture(t,b).rgb*w.x*w.y+texture(t,vec2(d.x,b.y)).rgb*w3.x*w.y+texture(t,vec2(b.x,d.y)).rgb*w.x*w3.y;
  float k=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y;return max(r/k,0.);}
void main(){
  vec2 px=1./uSz,uv=vU+uJ*px,sp=uv*uSz,ce=floor(sp)+.5;
  vec3 m=vec3(0),m2=vec3(0),lo=vec3(9.),hi=vec3(0);float W=0.,zn=1.,al=1.,slope=1.;vec2 zu=vU;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=ce+vec2(x,y);vec4 s=texture(uA,q*px);vec3 c=tm(s.rgb);
    vec2 d=q-sp;float w=exp(-dot(d,d)*.9);m+=c*w;m2+=c*c*w;W+=w;   /* smooth weights, so the limits never step from texel to texel */
    al=min(al,s.a);float z=texture(uDepth,q*px).r;if(z<zn){zn=z;zu=vU+vec2(x,y)*px;slope=s.a;}}
  m/=W;vec3 sd=sqrt(max(m2/W-m*m,0.));
  vec3 acc=tm(cat(uA,uv,uSz));acc=clamp(acc,m-sd*2.2,m+sd*2.2);
  float st=max(slope-1.,0.)*8.;vec3 flow=vec3(0.,-uFlow.z*st,uFlow.z)/(1.+st);
  vec4 p=uInv*vec4(vec3(zu,zn)*2.-1.,1);p/=p.w;if(zn<.99995)p.xyz-=flow;vec4 h=uPrev*vec4(p.xyz,1);
  float rider=1.-smoothstep(.2,.8,al);vec2 v=(zu-(h.xy/h.w*.5+.5))*(1.-rider),hu=vU-v;
  vec3 hr=tm(cat(uH,hu,uOut)),dl=hr-m,lim=sd*1.5+.006;
  float ov=max(abs(dl.r)/lim.r,max(abs(dl.g)/lim.g,abs(dl.b)/lim.b));   /* pull towards the local mean instead of cutting per channel */
  vec3 hc=ov>1.?m+dl/ov:hr;
  acc=mix(acc,m,.75*smoothstep(1.,3.,ov)*(1.-rider));
  float a=mix(.11,.20,clamp(length(v*uOut)/40.,0.,1.));a=mix(a,.72,smoothstep(1.,3.2,ov));a=mix(a,min(a,.30)+.02,rider);
  vec2 n=ce-sp;a*=mix(1.,mix(.65,1.25,exp(-dot(n,n)*3.)),smoothstep(1.6,.8,ov));
  if(uReset>.5||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.||h.w<0.)a=1.;
  o=vec4(un(mix(hc,acc,a)),min(texture(uA,uv).a,1.));
}`;
/* camera motion blur from depth */
const BLUR_FS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA,uDepth;uniform mat4 uInv,uPrev;uniform vec3 uFlow;uniform float uAmt;out vec4 o;
void main(){
  float z=texture(uDepth,vU).r;vec4 p=uInv*vec4(vec3(vU,z)*2.-1.,1);p/=p.w;
  if(z<.99995)p.xyz-=uFlow;
  vec4 q=uPrev*vec4(p.xyz,1);vec2 v=(vU-(q.xy/q.w*.5+.5))*uAmt;
  float l=length(v);v*=min(1.,.040/max(l,1e-5))*smoothstep(.0015,.006,l);
  vec4 c0=texture(uA,vU);v*=c0.a;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  vec3 s=c0.rgb*1.;float w=1.;
  for(int i=0;i<11;i++){vec4 c=texture(uA,vU+v*((float(i)+j)/10.-.5));float k=step(.6,c.a);s+=c.rgb*k;w+=k;}
  o=vec4(s/w,1);
}`;
const DOWN_FS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA;uniform vec2 uPx;uniform float uTh;out vec4 o;
void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=min(texture(uA,vU+d*uPx).rgb,vec3(12.));}
  c*=.25;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.2,l);}o=vec4(c,1);}`;
const UP_FS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA;uniform vec2 uPx;out vec4 o;
void main(){vec3 c=texture(uA,vU).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uA,vU+d*uPx).rgb*2.;}
  c+=(texture(uA,vU+vec2(uPx.x*2.,0)).rgb+texture(uA,vU-vec2(uPx.x*2.,0)).rgb+texture(uA,vU+vec2(0,uPx.y*2.)).rgb+texture(uA,vU-vec2(0,uPx.y*2.)).rgb);
  o=vec4(c/16.*.85,1);}`;
const POST_FS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA,uBloom,uRay;uniform vec3 uSunS;uniform vec4 uDrop[12];uniform float uAsp,uBoost,uT,uExp,uRain,uDanger,uSharp;uniform vec2 uPx;out vec4 o;
vec3 T(vec2 u){vec3 c=texture(uA,u).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 uv=vU;float dr=0.;
  for(int i=0;i<12;i++){vec4 d=uDrop[i];if(d.w<=0.)continue;
    vec2 k=(vU-d.xy)*vec2(uAsp,1.);k.y*=.86;float r=length(k)/d.z;
    if(r<1.){float m=smoothstep(1.,.55,r)*d.w;uv-=(vU-d.xy)*m*1.2;dr+=.6*m*(.10-.32*smoothstep(.55,.98,r)*step(k.y,0.)+.12*smoothstep(.4,.9,r)*step(0.,k.y));}}
  vec2 cc=uv-.5;
  float ab=.0005*(1.+uBoost*5.)*dot(cc,cc)*4.;
  vec3 c=vec3(texture(uA,uv+cc*ab).r,texture(uA,uv).g,texture(uA,uv-cc*ab).b);
  { /* contrast-adaptive sharpening, held inside the local range so edges don't ring */
    vec3 e=T(uv),n=T(uv+vec2(0,uPx.y)),s=T(uv-vec2(0,uPx.y)),a=T(uv+vec2(uPx.x,0)),b=T(uv-vec2(uPx.x,0));
    vec3 mn=min(e,min(min(n,s),min(a,b))),mx=max(e,max(max(n,s),max(a,b)));vec3 amp=sqrt(clamp(min(mn,1.-mx)/max(mx,.001),0.,1.));
    vec3 k=-amp*uSharp*.19;vec3 x=clamp((e+(n+s+a+b)*k)/(1.+4.*k),mn*.94,min(mx*1.05,vec3(.996)));
    vec3 d=x/max(1.-max(x.r,max(x.g,x.b)),.004)-e/max(1.-max(e.r,max(e.g,e.b)),.004);c=max(c+d,0.);}
  if(uBoost>.01){vec3 b=c;for(int i=1;i<7;i++)b+=texture(uA,uv-cc*float(i)*.011*uBoost*smoothstep(.1,.5,length(cc))).rgb;c=b/7.;}
  c+=texture(uBloom,uv).rgb*.085;
  if(uSunS.z>0.){vec2 st=(uSunS.xy-uv)/26.;vec2 p=uv;vec3 g=vec3(0);float w=1.;
    p+=st*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
    for(int i=0;i<24;i++){p+=st;g+=min(texture(uRay,p).rgb,vec3(3.))*w;w*=.955;}
    c+=g*vec3(1.,.84,.62)*.0062*uSunS.z;}
  if(uRain>0.){for(int i=0;i<3;i++){float f=float(i),sc=26.+22.*f;vec2 p=vec2((vU.x-.5)*uAsp+(vU.y-.5)*(.16+.05*f),vU.y)*vec2(sc,1.3+.4*f);p.y+=uT*(3.6-.5*f)+h1(floor(p.x)+f*31.)*9.;
      float k=h1(floor(p.x)*1.7+floor(p.y)*13.+f*7.),x=fract(p.x)-.2-.6*k,y=fract(p.y);
      c+=uRain*vec3(.16,.18,.20)*step(.55,k)*smoothstep(.05,.0,abs(x))*smoothstep(0.,.1,y)*smoothstep(.42,.1,y)*(1.-.25*f);}}
  c*=1.+dr;
  c=aces(c*.90*uExp);
  c=mix(c,c*vec3(1.15,.45,.38)+vec3(.10,.0,.0),uDanger*smoothstep(.25,.85,length((vU-.5)*vec2(1.2,1.)))*(.75+.25*sin(uT*9.)));
  c=pow(c,vec3(1./2.2));
  c=mix(c,c*c*(3.-2.*c),.46);
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.02);
  c+=mix(vec3(-.010,.002,.012),vec3(.026,.008,-.026),l);
  c*=1.-.34*pow(length((vU-.5)*vec2(1.05,1.))*1.25,3.);
  c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)*.008;
  o=vec4(c,1);
}`;
