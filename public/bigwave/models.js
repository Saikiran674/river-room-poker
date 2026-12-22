"use strict";
/* Vector maths, noise textures and every mesh. Nothing here is loaded: it is all built from formulas. */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>mul(a,1/(len(a)||1)),mix3=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const rnd=a=>(Math.random()-.5)*2*a;
function mmul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function minv(m){const r=new Float64Array(32),o=new Float32Array(16);
  const a=[0,1,2,3].map(i=>[m[i],m[4+i],m[8+i],m[12+i],+(i==0),+(i==1),+(i==2),+(i==3)]);
  for(let i=0;i<4;i++){let p=i;for(let j=i;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=0;k<8;k++)a[i][k]/=d;
    for(let j=0;j<4;j++)if(j!==i){const f=a[j][i];for(let k=0;k<8;k++)a[j][k]-=f*a[i][k];}}
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[j*4+i]=a[i][4+j];return o;}

let seed=11;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
function latticeNoise(N,cells,oct,gain){ /* tileable fbm, 0..1 */
  const out=new Float32Array(N*N);let a=1,tot=0;
  for(let o=0;o<oct;o++,cells*=2,a*=gain){tot+=a;
    const L=Float32Array.from({length:cells*cells},rand);
    for(let y=0;y<N;y++){const Y=y*cells/N,j=Y|0,f=Y-j,v=f*f*f*(f*(f*6-15)+10),j1=(j+1)%cells;
      for(let x=0;x<N;x++){const X=x*cells/N,i=X|0,g=X-i,u=g*g*g*(g*(g*6-15)+10),i1=(i+1)%cells;
        out[y*N+x]+=a*((L[j*cells+i]*(1-u)+L[j*cells+i1]*u)*(1-v)+(L[j1*cells+i]*(1-u)+L[j1*cells+i1]*u)*v);}}}
  let lo=1e9,hi=-1e9;for(const v of out){if(v<lo)lo=v;if(v>hi)hi=v;}
  for(let i=0;i<out.length;i++)out[i]=(out[i]-lo)/(hi-lo);return out;}
function noiseTexture(){const N=512,f=latticeNoise(N,8,6,.55),d=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){d[i*4]=clamp((f[i]-.5)*1.25+.5,0,1)*255;d[i*4+3]=255;}return[N,d];}
const bytes=b=>{const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;};
/* sea cliffs: an eroded height map, repeating every LANDW metres */
const LANDW=5200;
function buildLand(){const{nx,nz}=LAND,h=new Uint16Array(bytes(LAND.h).buffer),p=[],u=[],id=[],SZ=2,R=Math.floor((nz-1)/SZ)+1;
  for(let j=0;j<R;j++)for(let i=0;i<=nx;i++){const J=Math.min(nz-1,j*SZ),d=Math.pow(J/(nz-1),1.35);p.push(i/nx*LANDW,h[J*nx+i%nx]/100-10,560+d*1150);u.push(i/nx,d);}
  const W=nx+1;for(let j=0;j<R-1;j++)for(let i=0;i<nx;i++){const a=j*W+i;id.push(a,a+1,a+W,a+1,a+W+1,a+W);}
  return{attrs:[[p,3],[u,2]],id};}

/* surfer: anatomical body, shorts and hair strands on a 15-bone skeleton (see assets/surfer.js) */
const BIND=SURFER.joints;
const BONES=[["pel","che"],["che","nec"],["nec","hea"],["sL","eL"],["eL","hL"],["sR","eR"],["eR","hR"],["pL","kL"],["kL","aL"],["aL","tL"],["pR","kR"],["kR","aR"],["aR","tR"],["hL","gL"],["hR","gR"]];

function buildBoard(){ /* length along x, nose at +1 */
  const NL=48,NA=20,p=[],n=[],id=[];
  const at=(t,a)=>{const x=lerp(-.98,1.06,t),w=.245*Math.pow(Math.sin(Math.PI*Math.pow(clamp(t*.90+.085,0,1),.86)),.62)*(t>.97?Math.sqrt(Math.max(0,(1-t)/.03)):1),th=.034*Math.pow(Math.sin(Math.PI*clamp(t*.94+.03,0,1)),.5);
    const c=Math.cos(a),s=Math.sin(a);return[x,.03+.14*Math.pow(Math.max(0,x),2.6)+.035*Math.pow(Math.max(0,-x),2)+Math.sign(s)*Math.pow(Math.abs(s),.8)*th,Math.sign(c)*Math.pow(Math.abs(c),.8)*w];};
  for(let i=0;i<=NL;i++)for(let j=0;j<=NA;j++){const t=i/NL,a=j/NA*Math.PI*2,q=at(t,a),u=sub(at(Math.min(1,t+.01),a),at(Math.max(0,t-.01),a)),v=sub(at(t,a+.05),at(t,a-.05));
    p.push(...q);n.push(...norm(cross(u,v).map(e=>-e)));if(i<NL&&j<NA){const k=i*(NA+1)+j;id.push(k,k+1,k+NA+1,k+1,k+NA+2,k+NA+1);}}
  for(const z of[-.13,0,.13]){const b=p.length/3,x=z?-.62:-.80;p.push(x+.12,.03,z,x-.03,.03,z,x-.07,-.11,z*1.1);for(let i=0;i<3;i++)n.push(0,0,1);id.push(b,b+1,b+2,b,b+2,b+1);}
  const c=p.length/3;return{attrs:[[p,3],[n,3],[Array.from({length:c*4},(_,i)=>i%4?0:1),4],[new Array(c*4).fill(0),4]],id};}

function buildBall(k){ /* 0 a smooth ball, otherwise a jagged sea rock */
  const A=k?36:28,B=k?24:18,p=[],id=[],n=[],f=(t,a)=>{let d=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];if(!k)return d;
    let r=1;for(let i=0;i<9;i++){const q=norm([Math.sin(i*7.1+k*3),Math.sin(i*3.7+k*5)*.9+.2,Math.cos(i*5.3+k*2)]),h=.62+.24*Math.abs(Math.sin(i*2.9+k));r=Math.min(r,h/Math.max(dot(d,q),.001));}
    r+=.05*Math.sin(d[0]*9+k)*Math.sin(d[1]*11)*Math.sin(d[2]*8+k*2);return[d[0]*r*1.25,d[1]*r*1.45,d[2]*r*1.05];};
  for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const t=clamp(j/B,.001,.999)*Math.PI,a=i/A*Math.PI*2,q=f(t,a);p.push(...q);n.push(...norm(cross(sub(f(t,a-.03),f(t,a+.03)),sub(f(t+.03,a),f(t-.03,a)))));if(j<B&&i<A){const o=j*(A+1)+i;id.push(o,o+1,o+A+1,o+1,o+A+2,o+A+1);}}
  return{attrs:[[p,3],[n,3]],id};}
function buildFin(){const N=14,M=8,p=[],n=[],id=[];for(const s of[1,-1]){const o=p.length/3;for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const v=j/N,u=i/M,lead=.75-1.15*v-.35*v*v*v,trail=-.62+(-.42)*Math.pow(v,1.6)-.10*Math.sin(v*3.14)*-1,x=lerp(trail,Math.max(lead,trail+.03),u),w=.085*(1-v*.85)*Math.sin(Math.PI*Math.pow(u,.7));p.push(x,v*1.05-.1,s*w);n.push(...norm([(u-.45)*.35,.12,s]));if(j<N&&i<M){const a=o+j*(M+1)+i;id.push(a,a+1,a+M+1,a+1,a+M+2,a+M+1);}}}return{attrs:[[p,3],[n,3]],id};}

function buildDolphin(){const NL=40,NA=18,p=[],n=[],id=[],tri=(...v)=>{const b=p.length/3,q=norm(cross(sub(v[1],v[0]),sub(v[2],v[0])));for(const e of v){p.push(...e);n.push(...q);}id.push(b,b+1,b+2,b,b+2,b+1);};
  const at=(t,a)=>{const x=lerp(1.22,-1.15,t);let r=.235*Math.pow(Math.sin(Math.PI*Math.pow(clamp(t,0.002,.998),.72)),.85)*(1-.25*t);if(t<.13)r=Math.min(r,.040+.30*Math.max(0,t-.055));if(t>.9)r=Math.max(r,.028);const cy=.02-.05*t*t+(t<.12?-.045:0);return[x,cy+Math.sin(a)*r*(t>.75?1.15:1.02),Math.cos(a)*r*(t>.75?.6:.94)];};
  for(let i=0;i<=NL;i++)for(let j=0;j<=NA;j++){const t=i/NL,a=j/NA*Math.PI*2,q=at(t,a),c=at(t,a+Math.PI);p.push(...q);const u=sub(at(Math.min(1,t+.01),a),at(Math.max(0,t-.01),a)),v=sub(at(t,a+.05),at(t,a-.05));let N=norm(cross(u,v));if(dot(N,sub(q,c))<0)N=mul(N,-1);n.push(...N);if(i<NL&&j<NA){const k=i*(NA+1)+j;id.push(k,k+1,k+NA+1,k+1,k+NA+2,k+NA+1);}}
  tri([.12,.20,0],[-.26,.17,0],[-.24,.44,0]);
  for(const s of[1,-1]){tri([.52,-.08,s*.15],[.30,-.10,s*.16],[.18,-.26,s*.40]);tri([-1.02,-.03,0],[-1.10,-.03,s*.03],[-1.36,-.02,s*.34]);tri([-1.02,-.03,0],[-1.36,-.02,s*.34],[-1.20,-.03,s*.30]);tri([-1.10,-.03,0],[-1.22,-.03,s*.02],[-1.36,-.02,s*.34]);}
  return{attrs:[[p,3],[n,3]],id};}
