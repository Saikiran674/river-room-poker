"use strict";
const TAU=Math.PI*2,$=id=>document.getElementById(id),cv=$("c");
const gl=cv.getContext("webgl2",{antialias:false,alpha:false,powerPreference:"high-performance"});
if(!gl){$("go").textContent="This game needs WebGL 2";throw new Error("no webgl2");}
const HDR=!!(gl.getExtension("EXT_color_buffer_float")||gl.getExtension("EXT_color_buffer_half_float"));
const CF=HDR?gl.RGBA16F:gl.RGBA8,CT=HDR?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
const ANI=gl.getExtension("EXT_texture_filter_anisotropic");
const SUN=norm([-.34,.36,-.87]);

/* ---------- the wave, mirrored from shaders.js ---------- */
const C=7,W0={H:15,L:215,wid:1.1,vr:.2,chop:.7,hol:.4,brk:-140,vb:0,flash:0,size:1};const HW=48,edgeAt=x=>Math.abs(x-W0.brk)-HW,ends=x=>ss(900,600,Math.abs(x)),sgn=v=>v<0?-1:1;let T=0,LV=LEVELS[0];
/* ROOM: running inside a Chips With Chai room. HEAT: the shared heat, whose sea is worked out from its seed and clock (see heat.js). */
const ROOM=location.hash==="#room"&&parent!==window;let HEAT=null;
const secC=k=>k*W0.L+38*Math.sin(k*2.4+T*.09),secW=k=>(46+9*Math.sin(k*4.1))*W0.wid,RS=()=>W0.H*W0.size/16;
function curlAt(x){const k=Math.floor(x/W0.L+.5),w=secW(k),d=edgeAt(x),on=ss(-17,-6,d);return ss(680,560,Math.abs(x))*Math.max((1-ss(w*.38,w,Math.abs(x-secC(k))))*(.93+.07*Math.sin(T*.5+k))*on,on*(1-ss(3,30,d)));}
const brokenAt=x=>1-ss(-20,-5,edgeAt(x));
function ampAt(x){const d=edgeAt(x);return W0.H*W0.size*(1+W0.vr*(.62*Math.sin(x*.023+T*.10+1)+.38*Math.sin(x*.052-T*.16))+.03*Math.sin(x*.13)+.07*curlAt(x))*lerp(.5,1,ss(-46,-3,d))*lerp(.07,1,ends(x));}
function chop(x,zz){const z=zz+C*T,s=Math.sin;return W0.chop*(.30*s(x*.11+z*.17+T*.4)+.24*s(x*-.19+z*.13-T*.5)+.17*s(x*.31+z*.27+T*.9)+.12*s(x*-.47+z*.41+T*1.2)+.08*s(x*.83+z*.59-T*1.5)+.05*s(x*-.71+z*1.13+T*1.9));}
function waveH(x,z){const c=curlAt(x),A=ampAt(x),R=RS(),W=lerp(35,27,c)*R,e=lerp(2.3,3.7,c)+W0.hol*(1-c);
  let h=z>=0?A*Math.pow(Math.max(1-z/W,0),e):A*Math.exp(-z*z/(210*R*R));
  h-=1.3*Math.exp(-(((z-W)/9)**2));
  const far=Math.max(ss(38*R,105*R,z),ss(26*R,80*R,-z));if(far>0)h+=far*(1.35*Math.sin(x*.030+z*.135+T*.42)+1.05*Math.sin(x*-.071+z*.088-T*.36)+.8*Math.sin(x*.012+z*.049+T*.2))*(.65+.35*W0.chop)*ss(520,380,z);
  const f=z/(12*R);if(z>=0&&z<=24*R)h+=W0.vr*3.2*R*Math.sin(x*.085-z*.13/R+T*.35)*Math.max(0,f*(2-f))*(1-c)*ends(x);
  const b=brokenAt(x);if(b>0){const q=(z-10*R)/(7.5*R),u=x*.42,w=z*.55-T*4;h+=b*Math.exp(-q*q)*R*(4.6+1.1*Math.sin(u+Math.sin(w)*1.3)+.8*Math.sin(u*2.3-w*1.4)+.5*Math.sin(u*4.1+w*2.2))*(.45+.55*Math.exp(edgeAt(x)*.012));}
  return h+chop(x,z)*lerp(1.6,.55,ss(50,20,Math.abs(z)));}
/* smoothstep that also runs downhill when a > b, like the GLSL calls above */
const grad=(x,z)=>[(waveH(x+.7,z)-waveH(x-.7,z))/1.4,(waveH(x,z+.7)-waveH(x,z-.7))/1.4];
function sunVis(p){if(p[2]<0)return 1;const t=p[2]/-SUN[2];return ss(-1.2,1.6+t*.05,p[1]+t*SUN[1]-ampAt(p[0]+t*SUN[0])*.97);}

/* ---------- GL set-up ---------- */
function prog(vs,fs){const p=gl.createProgram();
  for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+s.slice(0,90));gl.attachShader(p,h);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};p.u=n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n);return p;}
const seaP=prog(SEA_VS,SEA_FS),skyP=prog(FULL_VS,SKY_FS),joinP=prog(FULL_VS,JOIN_FS),landP=prog(LAND_VS,LAND_FS),bodyP=prog(BODY_VS,BODY_FS),wakeP=prog(WAKE_VS,WAKE_FS),
  ptP=prog(PT_VS,PT_FS),taaP=prog(FULL_VS,TAA_FS),compP=prog(FULL_VS,COMP_FS),blurP=prog(FULL_VS,BLUR_FS),downP=prog(FULL_VS,DOWN_FS),upP=prog(FULL_VS,UP_FS),postP=prog(FULL_VS,POST_FS);
const bindT=(unit,t,target)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target||gl.TEXTURE_2D,t);};
function dataTex(unit,N,d){const t=gl.createTexture();bindT(unit,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ANI)gl.texParameterf(gl.TEXTURE_2D,ANI.TEXTURE_MAX_ANISOTROPY_EXT,8);return t;}
dataTex(0,...noiseTexture());
/* unit: 0 noise, 1 and 3 ocean tiles, 2 sky, 8 foam, 9 cliffs, 10 and 11 spray */
const FILES=[["rip1",1,70446],["rip2",3,75836],["foam",8,275042],["land",9,2010140],["spray",10,82628],["spray_a",11,71896],["sky",12,306656],["sky_a",13,130152]];
const imgTex={},MAXT=gl.getParameter(gl.MAX_TEXTURE_SIZE);
function imageTex(unit,img,clampV){const t=gl.createTexture();bindT(unit,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(clampV)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(ANI)gl.texParameterf(gl.TEXTURE_2D,ANI.TEXTURE_MAX_ANISOTROPY_EXT,8);return t;}
const skyT=gl.createTexture(),skyF=gl.createFramebuffer();
const emptyVao=gl.createVertexArray();
function mesh({attrs,id}){const v=gl.createVertexArray();gl.bindVertexArray(v);
  attrs.forEach(([d,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(id),gl.STATIC_DRAW);return{v,n:id.length};}
function propM(m,mat){const n=m.attrs[0][0].length/3,f=(k,v)=>new Array(n*k).fill(v),w=f(4,0);for(let i=0;i<n;i++)w[i*4]=1;return mesh({attrs:[m.attrs[0],m.attrs[1],[w,4],[f(4,0),4],[f(3,1),3],[f(1,1),1],[f(1,mat),1]],id:m.id});}
const STEP=.7,ROWS=178,rowZ=new Float32Array(360);
/* rows are finest at the crest and around the camera, and stretch out to the horizon */
function placeRows(cz){cz=Math.round(cz/2)*2;const R=RS();for(const sd of[-1,1]){const o=sd<0?0:ROWS,end=sd<0?3600:1500;let z=0;for(let i=0;i<ROWS;i++){rowZ[o+i]=sd*z;
    const cam=Math.abs(sd*z-cz),toWave=Math.max(0,z-(sd>0?42*R:20)),crest=.34+Math.abs(cz)*.0035+z*.012;
    let st=Math.min(crest+toWave*.10,.5+Math.max(0,cam-14)*.045);z=Math.min(end,z+Math.max(st,(end-z)>0&&i>ROWS-26?(end-z)/(ROWS-i)*.55:0));}
    rowZ[o+ROWS-1]=sd*end;}}
const seaM=(()=>{ /* one ribbon: back of the wave, over the lip, under the lip, down the face, out to the beach */
  const xs=[];let v=0,s=STEP;while(v<3600){xs.push(v);if(v>98)s*=1.09;v+=s;}
  const X=[...xs.slice(1).reverse().map(e=>-e),...xs],R=[];
  for(let i=0;i<ROWS;i++)R.push([0,ROWS-1-i]);
  for(let i=0;i<=28;i++)R.push([1,i/28]);for(let i=28;i>=0;i--)R.push([2,i/28]);
  for(let i=0;i<ROWS;i++)R.push([3,ROWS+i]);
  const p=[],r=[],id=[],W=X.length;
  for(const[k,z]of R)for(const x of X){p.push(x);r.push(k,z);}
  for(let j=0;j<R.length-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;id.push(a,a+W,a+1,a+1,a+W,a+W+1);}
  return mesh({attrs:[[p,1],[r,2]],id});})();
const landM=mesh(buildLand()),boardM=propM(buildBoard(),4),glassM=propM(buildBall(0),6),rockM=[1,2,3].map(k=>propM(buildBall(k),5)),finM=propM(buildFin(),7),dolM=propM(buildDolphin(),8);
const surferM=(()=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,bytes(SURFER.verts),gl.STATIC_DRAW);
  [[3,gl.SHORT,false,0],[3,gl.BYTE,true,8],[4,gl.UNSIGNED_BYTE,true,12],[4,gl.UNSIGNED_BYTE,false,16],[3,gl.UNSIGNED_BYTE,true,20],[1,gl.UNSIGNED_BYTE,true,11],[1,gl.SHORT,false,6]].forEach(([n,t,z,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,z,SURFER.stride,o);});
  const id=new Uint16Array(bytes(SURFER.tris).buffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,id,gl.STATIC_DRAW);return{v,n:id.length};})();

/* ---------- render targets ---------- */
let VW=0,VH=0,q=.85,RT={},trash=[];
function target(w,h,opt={}){const t=gl.createTexture();bindT(7,t);gl.texImage2D(gl.TEXTURE_2D,0,opt.depth?gl.DEPTH_COMPONENT24:CF,w,h,0,opt.depth?gl.DEPTH_COMPONENT:gl.RGBA,opt.depth?gl.UNSIGNED_INT:CT,null);
  const f=opt.depth?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  trash.push(()=>gl.deleteTexture(t));if(opt.depth)return{t,w,h};
  const b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);trash.push(()=>gl.deleteFramebuffer(b));return{t,b,w,h};}
/* The picture is always shown at full size (OW x OH). The 3D scene underneath is drawn at a share of that, q,
   and the temporal resolve rebuilds the rest. In auto, q follows how long the graphics card really takes. */
let OW=0,OH=0,mode="auto",outK=1,hist=0,fresh=1,frameN=0;
try{const m=localStorage.getItem("bigwave-quality");if(["auto","sharp","fast"].includes(m))mode=m;}catch(e){}
function resize(){
  const dpr=Math.min(devicePixelRatio||1,mode==="fast"?1:2),cap=Math.min(1,Math.sqrt((mode==="sharp"?6.2e6:4.4e6)/(innerWidth*innerHeight*dpr*dpr))),d=dpr*cap*outK;
  const ow=Math.max(64,Math.round(innerWidth*d)),oh=Math.max(64,Math.round(innerHeight*d)),k=mode==="sharp"?1:mode==="fast"?.67:q,w=Math.round(ow*k),h=Math.round(oh*k);
  if(ow===OW&&oh===OH&&w===VW&&h===VH)return;const outSame=ow===OW&&oh===OH;
  if(!outSame){for(const f of trashO)f();trashO=[];OW=cv.width=ow;OH=cv.height=oh;const t=trash;trash=trashO;RT.h=[target(ow,oh),target(ow,oh)];RT.blur=target(ow,oh);RT.dn=[];RT.up=[];
    for(let i=1;i<=6;i++){RT.dn.push(target(Math.max(2,ow>>i),Math.max(2,oh>>i)));if(i<6)RT.up.push(target(Math.max(2,ow>>i),Math.max(2,oh>>i)));}trash=t;fresh=1;}
  VW=w;VH=h;for(const f of trash)f();trash=[];
  RT.col=target(w,h);RT.dep=target(w,h,{depth:1});gl.bindFramebuffer(gl.FRAMEBUFFER,RT.col.b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,RT.dep.t,0);
  let S=0;if(mode==="sharp")try{const l=gl.getInternalformatParameter(gl.RENDERBUFFER,CF,gl.SAMPLES);S=l&&l.length?Math.min(4,l[0]):0;}catch(e){}
  RT.ms=null;if(S>1){const b=gl.createFramebuffer(),c=gl.createRenderbuffer(),z=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);
    gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,S,CF,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);
    gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,S,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)RT.ms=b;trash.push(()=>{gl.deleteFramebuffer(b);gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(z);});}
  RT.pt=target(ow>>1,oh>>1);RT.mix=target(w,h);
}
let trashO=[];
/* ---------- quality control ---------- */
const TQ=gl.getExtension("EXT_disjoint_timer_query_webgl2"),queries=[];let gpuMs=0,tuneT=0,sumT=0,cntT=0,goodT=0,ceil=1,ceilT=0,warm=0;
function gpuBegin(){if(!TQ||queries.length>3)return null;const x=gl.createQuery();gl.beginQuery(TQ.TIME_ELAPSED_EXT,x);return x;}
function gpuEnd(x){if(!x)return;gl.endQuery(TQ.TIME_ELAPSED_EXT);queries.push(x);
  while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){const y=queries.shift(),bad=gl.getParameter(TQ.GPU_DISJOINT_EXT),ms=gl.getQueryParameter(y,gl.QUERY_RESULT)/1e6;gl.deleteQuery(y);if(!bad&&ms>.05&&ms<200)gpuMs=gpuMs?gpuMs*.9+ms*.1:ms;}}
const step05=v=>Math.round(v*20)/20;
function tune(raw){ /* settles for a moment after any change, and climbs back up when there is room */
  if(mode!=="auto"||raw>.25)return;if((warm+=raw)<1.5){gpuMs=0;return;}sumT+=raw;cntT++;if((tuneT+=raw)<.9)return;const avg=sumT/cntT*1e3;tuneT=sumT=cntT=0;ceilT-=.9;if(ceilT<=0)ceil=1;
  let n=q;const slow=avg>19.5;
  if(gpuMs>.3){if(slow&&gpuMs>9||gpuMs>14.5)n=q*Math.max(.8,Math.sqrt(12/Math.max(gpuMs,12.5)));else if(!slow&&gpuMs<9.5)n=q*1.09;}
  else if(slow){goodT=0;ceil=Math.max(.6,q-.05);ceilT=25;n=q*(avg>30?.82:.91);}else if(++goodT>3){goodT=0;n=q*1.08;}
  if(n<.6&&slow&&q<=.6&&outK>.72){outK=Math.max(.7,outK-.12);warm=.6;return;}
  if(n>1&&outK<1&&!slow){outK=Math.min(1,outK+.12);warm=.6;return;}
  n=clamp(step05(n),.6,Math.min(1,ceil));if(n===q&&!slow&&gpuMs>.3&&gpuMs<9.5&&q<1)n=step05(q+.05);if(Math.abs(n-q)>.02){q=n;warm=.6;}
}
const QN={auto:"Quality: auto",sharp:"Quality: sharpest",fast:"Quality: fastest"};
function setMode(m){mode=m;outK=1;q=1;warm=0;$("qual").textContent=QN[m];try{localStorage.setItem("bigwave-quality",m);}catch(e){}}
$("qual").textContent=QN[mode];$("qual").onclick=e=>{e.currentTarget.blur();setMode(mode==="auto"?"sharp":mode==="sharp"?"fast":"auto");};

/* ---------- state ---------- */
const P={x:-120,z:14,y:0,a:0,s:18,air:false,vx:0,vy:0,vz:0,yaw:0,pit:0,wipe:0,lean:0,tuck:0,airT:0,vyS:0,flow:.35,ph:0};
const G={playing:false,level:0,left:0,score:0,shown:0,boards:3,rival:0,rivalShown:0,rivalNext:0,over:0,ready:0,mult:1,multT:0,tube:0,tubes:0,longTube:0,top:0,bigAir:0,trick:"",trickPts:0,floats:0,slow:1,shake:0,boost:0,danger:0,setT:14,set:0,lost:[0,0,0,0,0]};
let SAVE={open:1,stars:[0,0,0,0,0],best:[0,0,0,0,0]};
try{const v=JSON.parse(localStorage.getItem("bigwave-tour"));if(v&&v.stars)SAVE=v;}catch(e){}
const save=()=>{try{localStorage.setItem("bigwave-tour",JSON.stringify(SAVE));}catch(e){}};
const K={},stick={x:0,y:0};let trail=[],trailLen=0;
const axis=()=>[clamp((K.right?1:0)-(K.left?1:0)+stick.x,-1,1),clamp((K.up?1:0)-(K.down?1:0)+stick.y,-1,1)];
function call(big,small){if(!G.playing)return;const d=document.createElement("div");d.textContent=big;if(small){const s=document.createElement("small");s.textContent=small;d.append(s);}$("call").replaceChildren(d);d.onanimationend=()=>d.remove();}
function gain(p){if(G.playing)G.score+=p*(G.set>0?2:1);}
function award(pts,name){pts=Math.round(pts*G.mult*(G.set>0?2:1));if(!G.playing)return pts;G.score+=pts;P.flow=Math.min(1,P.flow+pts/9000+.10);if(pts>G.trickPts){G.trickPts=pts;G.trick=name;}G.mult=Math.min(5,G.mult+1);G.multT=8;return pts;}
function respawn(){if(HEAT)return heatRespawn();const R=RS();let D=sgn(P.x-W0.brk),x=clamp(P.x,-480,480);
  if(Math.abs(P.z)<130){W0.brk=x-D*(HW+66);for(let i=0;i<8&&curlAt(x)>.02;i++){x+=D*14;W0.brk=x-D*(HW+66);}}
  const near=Math.abs(P.z)<130;Object.assign(P,{x:near?x:P.x,z:near?20*R:P.z,a:near?(D>0?-.1:Math.PI+.1):P.a,s:21,air:false,wipe:0,yaw:0,pit:0,vyS:0,lean:0,safe:2.5});P.y=waveH(P.x,P.z);W0.vb=0;trail=[];for(const o of OB)if(o.k!=="glass"&&o.k!=="stack"&&Math.hypot(o.x-P.x,o.z-P.z)<70)o.dead=1;}
function wipeout(why){if(P.wipe>0||P.safe>0&&G.playing)return;P.wipe=2.1;P.why=why;if(G.playing){G.boards--;boards();}P.air=false;G.mult=1;G.multT=0;G.shake=1;call(G.playing&&G.boards<=0?"Out of boards":"Wipeout",why+(G.boards>0?"  ·  "+G.boards+(G.boards>1?" boards":" board")+" left":""));sting(0);splash(P.x,P.y,P.z,150,11,1.2);for(let i=0;i<5;i++)drop();thump(.9);}

/* ---------- spray ---------- */
const NP=6200,FL=10,pd=new Float32Array(NP*FL),pl=new Float32Array(NP),pm=new Float32Array(NP),pg=new Float32Array(NP),pa0=new Float32Array(NP);let pn=0;
function spawn(x,y,z,vx,vy,vz,size,life,al,kind=0,grow=1.6){const i=pn;pn=(pn+1)%NP;const o=i*FL;pd[o]=x;pd[o+1]=y;pd[o+2]=z;pd[o+3]=size;pd[o+4]=vx;pd[o+5]=vy;pd[o+6]=vz;pd[o+7]=0;pd[o+8]=Math.random();pd[o+9]=kind;pl[i]=pm[i]=life;pg[i]=grow;pa0[i]=al;}
function splash(x,y,z,n,v,size){for(let i=0;i<n;i++){const a=Math.random()*6.283,r=Math.random()*v*.8;if(i%3)spawn(x+rnd(.8),y+.1,z+rnd(.8),Math.cos(a)*r,Math.random()*v,Math.sin(a)*r-2,size*(.25+Math.random()*.7),.6+Math.random()*1.1,.62,0,2.6);
  else spawn(x+rnd(.5),y+.2,z+rnd(.5),Math.cos(a)*r*1.6,Math.random()*v*1.5,Math.sin(a)*r*1.6,.03+Math.random()*.035,.8+Math.random()*.6,.85,1,0);}}
function moveSpray(dt){for(let i=0;i<NP;i++){const o=i*FL;if(pl[i]<=0){pd[o+7]=0;continue;}pl[i]-=dt;const k=pd[o+9]>.6,dr=k?.3:1.5;
  pd[o+5]-=(k?14:6.5)*dt;const f=Math.exp(-dr*dt);pd[o+4]*=f;pd[o+5]*=f;pd[o+6]=(pd[o+6]+4)*f-4;
  pd[o]+=pd[o+4]*dt;pd[o+1]+=pd[o+5]*dt;pd[o+2]+=pd[o+6]*dt;pd[o+3]+=pg[i]*dt;
  const t=1-pl[i]/pm[i];if(!k)pd[o+9]=t*.49;pd[o+7]=pa0[i]*Math.min(1,t*12)*(1-t)*(1-t*.35);}}
function waveSpray(dt){
  {const R=RS();let m=Math.floor(dt*(Math.abs(edgeAt(P.x))<150&&Math.abs(P.z)<190?430:90)+Math.random());const near=sgn(P.x-W0.brk);
    while(m--){const u=Math.random(),S=Math.random()<.85?near:-near,at=e=>W0.brk+S*(HW+e);
      if(u<.55){const x=at(-4-Math.random()*16),z=(6+Math.random()*13)*R,y=waveH(x,z);spawn(x,y+.4*R,z,S*(3+Math.random()*9),3+Math.random()*9*R,2+rnd(6),(.8+Math.random()*1.7)*R,.8+Math.random()*1.1,.55,0,3.0);}
      else if(u<.82){const x=at(-18-Math.random()*60),z=(5+Math.random()*12)*R;spawn(x,waveH(x,z)+.2,z,S*2+rnd(3),2+Math.random()*5,rnd(4),(.9+Math.random()*1.6)*R,.9+Math.random(),.36,0,2.6);}
      else{const x=at(-Math.random()*12),z=(8+Math.random()*10)*R;spawn(x,waveH(x,z)+1,z,S*(6+Math.random()*12),6+Math.random()*11,rnd(9),.03+Math.random()*.04,1.2,.85,1,0);}}}
  for(const o of OB)if(o.k==="stack"&&Math.hypot(o.x-P.x,o.z-P.z)<170&&Math.random()<dt*9){const a=Math.random()*TAU,x=o.x+Math.cos(a)*o.s*1.1,z=o.z+Math.sin(a)*o.s*1.1;spawn(x,waveH(x,z)+.3,z,Math.cos(a)*3,5+Math.random()*8,Math.sin(a)*3,1.2+Math.random()*1.5,1.2,.5,0,2.8);}
  let n=Math.floor(dt*330+Math.random());
  while(n--){const x=P.x+rnd(150),c=curlAt(x),A=ampAt(x);
    if(Math.random()<.42){ /* offshore wind tearing mist off the crest */
      if(Math.random()<.25+c*.6)spawn(x,waveH(x,0)+.1,-.3,rnd(1.5),3+Math.random()*(5+c*4),-7-Math.random()*8,.5+Math.random()*1.1,.9+Math.random()*1.1,.26+c*.12,0,2.6);
    }else if(c>.15){ /* the lip exploding on the flat */
      const z=A*.90*c+rnd(1.8),y=waveH(x,z);
      if(c>.55)spawn(x,y+.3,z,rnd(3),3+Math.random()*8,1+Math.random()*5,1.1+Math.random()*1.9,.8+Math.random()*1.2,.46,0,3.2);
      else{const s=.9;spawn(x,waveH(x,0)-c*A*.8,A*.9*c,rnd(1),1+Math.random()*3,-2,.6+Math.random(),.6+Math.random()*.6,.42,0,2.4);}
      if(Math.random()<.3)spawn(x,y+.4,z,rnd(5),6+Math.random()*9,rnd(6),.035,1.1,.8,1,0);
    }}
}

/* ---------- the contest: breaking front, sets, props and the rival ---------- */
let OB=[],STK=new Float32Array(24).fill(9999),RV={x:0,y:0,z:9,a:0,air:0,f:[1,0,0],u:[0,1,0],r:[0,0,1],lean:0,ph:0,D:1},spawnT=0,seaT=0,podT=9;
const onWave=()=>P.z<50*RS()&&P.z>-14*RS()&&Math.abs(P.x)<800;
function landmarks(){OB=[];STK.fill(9999);const at=[[-520,-190,14],[-170,-330,19],[230,-230,12],[610,-300,17],[-760,170,13],[330,250,11],[820,120,15]];
  const jit=(i,a)=>{if(!HEAT)return rnd(a);const v=Math.sin(HEAT.seed*.37+i*12.9898)*43758.5453;return(v-Math.floor(v)-.5)*2*a;};
  at.forEach(([x,z,q],i)=>{const o={k:"stack",x:x+jit(i,50),z:z+jit(i+20,35),y:q*.10-2,s:q,m:i%3,p:i*2.1};OB.push(o);STK.set([o.x,o.z,q*1.12],i*3);});}
function scatter(){ /* something to find in whichever direction you head */
  const lv=LV,R=RS(),h=P.air?P.ha:P.a,a=h+rnd(.75),d=75+Math.random()*70;let x=P.x+Math.cos(a)*d,z=P.z+Math.sin(a)*d;if(Math.abs(x)>1250||z>390||z<-700)return;
  if(OB.some(o=>o.k==="stack"&&Math.hypot(o.x-x,o.z-z)<o.s+22))return;
  const face=z>-10*R&&z<36*R&&Math.abs(x)<640,D=sgn(Math.cos(h)),t=Math.random();
  if(face){const up=Math.random()<.5;for(let i=0;i<5;i++)OB.push({k:"glass",x:x+D*i*8,z:(up?21-i*3.9:7+Math.sin(i*1.3)*3.5)*R,s:.62,p:i});return;}
  const rocks=HEAT?0:lv.rocks,danger=t<.24&&(rocks||lv.sharks);
  if(danger){{const v=sgn(rnd(1))*(16+Math.random()*14);x-=Math.sin(h)*v;z+=Math.cos(h)*v;if(z>-10*R&&z<20*R)return;}if(lv.sharks&&(!rocks||Math.random()<.5)){if(OB.filter(o=>o.k==="fin").length<2)OB.push({k:"fin",x,z,s:1.5,p:Math.random()*6,born:T});}
    else for(let i=0;i<3;i++)OB.push({k:"rock",x:x+rnd(16),z:z+rnd(16),s:1.5+Math.random()*1.7,m:Math.random()*3|0,p:Math.random()*6});return;}
  const c=Math.cos(h),q=Math.sin(h),ring=Math.random()<.4;for(let i=0;i<6;i++){const u=ring?Math.cos(i/6*TAU)*7:i*8.5,v=ring?Math.sin(i/6*TAU)*7:Math.sin(i*.9)*5;OB.push({k:"glass",x:x+c*u-q*v,z:z+q*u+c*v,s:.62,p:i});}}
function world(dt){
  const lv=LV,R=RS(),gap=edgeAt(P.x),side=sgn(P.x-W0.brk),wave=onWave();
  /* the broken section hunts you along the wave, from whichever side it is on */
  let want;if(P.wipe>0)want=side*(gap>-14?22:3);else if(!wave)want=side*(gap>40?9:0);
  else want=gap<0?side*2:side*Math.max(G.playing?4:-12,lv.front*(G.playing?1:1.1)+(G.set>0?1.2:0)+clamp((gap-(G.playing?50-G.level*4:105))*.45,G.playing?-3:-24,18)+(P.air?-2:0)+(G.surge>0?clamp((gap-3)*.6,3,11):0));
  W0.vb=lerp(W0.vb,want,1-Math.exp(-dt*2.2));W0.brk=HEAT?breakAt(T):clamp(W0.brk+W0.vb*dt,-820,820);
  if(G.playing&&P.wipe<=0&&!HEAT){if(G.surge>0)G.surge-=dt;else if((G.surgeT-=dt*(wave?1:.25))<=0&&wave){G.surge=3.4+G.level*.25;G.surgeT=G.surge+15-G.level*1.3+Math.random()*6;call("Closing out","Burn flow and outrun it");rumble();}}else G.surge=0;
  G.danger=lerp(G.danger,G.playing&&P.wipe<=0&&wave?ss(20,3,gap):0,1-Math.exp(-dt*6));
  if(HEAT)heatSet();else if(G.playing){if(G.set>0){G.set-=dt;if(G.set<=0){G.setT=15+Math.random()*7;}}else if((G.setT-=dt)<=0&&G.left>9){G.set=11;G.surgeT=Math.max(G.surgeT,7);call("Monster set","Bigger wave. Double points.");rumble();}}
  W0.size=lerp(W0.size,G.set>0?1.34:1,1-Math.exp(-dt*.75));
  if(lv.storm){W0.flash*=Math.exp(-dt*7);if(Math.random()<dt*.16){W0.flash=1;setTimeout(()=>rumble(),500+Math.random()*900);}else if(W0.flash>.25&&Math.random()<dt*9)W0.flash=.9;}else W0.flash=0;
  if(G.playing&&(spawnT-=dt)<=0){spawnT=1.9+Math.random()*.9;scatter();}
  /* dolphins come to surf beside anyone who heads out to open water */
  seaT=G.playing&&!wave&&P.wipe<=0?seaT+dt:0;podT-=dt;
  if(seaT>2.5&&podT<0&&!OB.some(o=>o.k==="dol")){podT=26;call("Dolphins","Stay with them for points");for(let i=0;i<4;i++)OB.push({k:"dol",i,x:P.x-22*Math.cos(P.a)+rnd(6),z:P.z-22*Math.sin(P.a)+rnd(6),s:1.25,p:i*1.7,born:T,h:P.a});}
  let pod=0;
  for(const o of OB){const dx=o.x-P.x,dz=o.z-P.z,h=Math.hypot(dx,dz),px=o.x,pz=o.z;
    if(o.k==="stack"){if(G.playing&&P.wipe<=0&&h<o.s*1.12&&P.y<o.y+o.s*1.3)wipeout("Into the rocks");continue;}
    if(h>300||o.k==="glass"&&Math.abs(o.z)<60&&edgeAt(o.x)<-24)o.dead=1;
    if(o.k==="fin"){if(T-o.born>16)o.dead=1;const k=h<110?13.5+G.level*.5:5;if(h>.1){o.vx=lerp(o.vx||0,-dx/h*k,dt*1.2);o.vz=lerp(o.vz||0,-dz/h*k,dt*1.2);}
      o.x+=o.vx*dt;o.z+=o.vz*dt;if(o.z>-16*R&&o.z<20*R)o.z=o.z>2?20*R:-16*R;o.h=Math.atan2(o.vz,o.vx);o.y=waveH(o.x,o.z)-.25;}
    else if(o.k==="dol"){if(T-o.born>15||Math.abs(P.z)<18*R)o.gone=1;const f=[Math.cos(P.a),Math.sin(P.a)],sd=o.i%2?1:-1,u=4-o.i*3.2,v=sd*(5.5+o.i*1.6),tx=P.x+f[0]*u-f[1]*v,tz=P.z+f[1]*u+f[0]*v,k=o.gone?-.2:1.5;
      const vx=clamp((tx-o.x)*k+P.vx,-40,40),vz=clamp((tz-o.z)*k+P.vz,-40,40);o.vx=lerp(o.vx||P.vx,vx,1-Math.exp(-dt*3));o.vz=lerp(o.vz||P.vz,vz,1-Math.exp(-dt*3));o.x+=o.vx*dt;o.z+=o.vz*dt;o.h=Math.atan2(o.vz,o.vx);
      const q=T*2.7+o.p,w=waveH(o.x,o.z),oy=o.y;o.y=w-.55+Math.sin(q)*(o.gone?-1.2:2.1);o.pt=Math.cos(q)*.75;if(oy!==undefined&&(oy-w)*(o.y-w)<0)splash(o.x,w,o.z,16,4,.7);if(o.gone&&h>45||T-o.born>19)o.dead=1;if(h<16&&!o.gone)pod=1;continue;}
    else if(o.k==="rock")o.y=-1.1-o.s*.1+waveH(o.x,o.z)*.3;
    else o.y=waveH(o.x,o.z)+.35+Math.sin(T*2+o.p)*.12;
    if(o.dead||!G.playing||P.wipe>0)continue;
    const dy=o.y-P.y;
    if(o.k==="glass"){if(h<2.6&&Math.abs(dy)<3.2){o.dead=1;G.floats++;P.flow=Math.min(1,P.flow+.09);const p=100*(G.set>0?2:1);G.score+=p;chime(G.floats);pop("+"+p);splash(o.x,o.y,o.z,14,4,.5);}}
    else if(h<(o.k==="rock"?o.s*1.05+.5:1.5)&&P.y<o.y+(o.k==="rock"?o.s*1.25:1.5)){wipeout(o.k==="rock"?"Hit the reef":"Shark!");}
    else if(!o.near&&h<o.s+2.8&&dx*Math.cos(P.a)+dz*Math.sin(P.a)<0){o.near=1;G.score+=250;pop("Close call +250");}
  }
  if(pod){gain(dt*110);P.flow=Math.min(1,P.flow+dt*.03);}
  OB=OB.filter(o=>!o.dead);
  if(HEAT){friends(dt);return;}
  /* the rival surfs their own line, turning when you turn */
  const px=RV.x,pz=RV.z;RV.ph+=dt*.82;if(Math.abs(P.vx)>5&&wave)RV.D=sgn(P.vx);if(Math.abs(RV.x)>520)RV.D=-sgn(RV.x);
  let tx=wave?P.x+RV.D*(24+12*Math.sin(T*.21)):RV.x+RV.D*20;const bs=sgn((wave?P.x:RV.x)-W0.brk);if(edgeAt(tx)<26||sgn(tx-W0.brk)!==bs)tx=W0.brk+bs*(HW+30);tx=clamp(tx,-560,560);
  RV.v=lerp(RV.v||0,clamp((tx-RV.x)*1.1,-34,34),1-Math.exp(-dt*1.6));RV.x+=RV.v*dt;
  const s=Math.sin(RV.ph);RV.z=(10.5+9.2*s)*R;
  if(s<-.86&&!RV.air&&Math.sin(RV.ph*.5+1)>.1&&curlAt(RV.x)<.3){RV.air=.01;RV.spin=Math.random()<.5?0:TAU*(Math.random()<.5?1:-1);}
  const g=waveH(RV.x,RV.z);if(RV.air){RV.air+=dt/1.35;if(RV.air>=1){RV.air=0;splash(RV.x,g,RV.z,50,5,1);}}
  RV.y=g+(RV.air?Math.sin(RV.air*Math.PI)*5.5*R:0);
  const vz=(RV.z-pz)/Math.max(dt,1e-3)+C*.8,a=Math.atan2(vz,Math.abs(RV.v)>5?RV.v:5*sgn(RV.v||1)),da=Math.atan2(Math.sin(a-RV.a),Math.cos(a-RV.a));RV.a+=da*(1-Math.exp(-dt*5));RV.lean=lerp(RV.lean,clamp(da*3,-1,1),1-Math.exp(-dt*5));
  const[gx,gz]=RV.air?[0,0]:grad(RV.x,RV.z),b=RV.a+(RV.air?(RV.spin||0)*ss(0,1,RV.air):0);let u=norm([-gx,1,-gz]),f=[Math.cos(b),0,Math.sin(b)];f=norm(sub(f,mul(u,dot(f,u))));let rr=cross(f,u);u=norm(add(u,mul(rr,RV.lean*.5)));RV.f=f;RV.u=u;RV.r=cross(f,u);
  if(!RV.air&&Math.random()<dt*70)spawn(RV.x-f[0],RV.y+.15,RV.z-f[2],f[0]*6+rnd(2),2+Math.random()*4,f[2]*6+rnd(3),.25+Math.random()*.4,.7,.5,0,1.8);
  if(G.playing&&T>=G.rivalNext&&G.left>0){const goal=G.target*Math.pow(clamp(1-G.left/lv.time,0,1),1.08),add=Math.max(0,Math.round((goal-G.rival)/10)*10);G.rivalNext=T+3.2+Math.random()*3;if(add>0){G.rival+=add;}}
}

/* ---------- physics ---------- */
const nearest=(v,m)=>Math.round(v/m)*m;
let jumpHeld=false;
function pilot(){ /* rides by itself behind the title screen */
  const g=edgeAt(P.x),bs=sgn(P.x-W0.brk);if(!P.pd)P.pd=1;if(Math.abs(P.x)>460)P.pd=-sgn(P.x);if(g<48&&g>-20)P.pd=bs;
  const D=P.pd,c=curlAt(P.x),ahead=curlAt(P.x+45*D),R=RS();let o;
  if(ahead>.15||c>.1)o=clamp((8.6*R-P.z)*.16,-.7,.7);
  else{if(P.z>19*R)P.ph=1;if(P.air||P.z<1)P.ph=0;o=P.ph?-.95:.75;}
  const w=D>0?o:Math.PI-o,d=Math.atan2(Math.sin(w-P.a),Math.cos(w-P.a));
  return P.air?[P.airT<1.0?1:0,0]:[clamp(d*3,-1,1),c>.3?.2:.9];
}
function step(dt){
  T+=dt;if(HEAT)heatClock(dt);world(dt);if(HEAT&&heatHold(dt))return;G.boost=lerp(G.boost,0,1-Math.exp(-dt*4));G.shake*=Math.exp(-dt*4);
  let[ax,ay]=axis(),jump=!!K.jump,fl=!!K.flow;
  if(!G.playing){[ax,ay]=pilot();jump=fl=false;}
  if(P.wipe>0){P.wipe-=dt;P.x+=6*dt;P.z=Math.max(6,P.z-3*dt);P.y=waveH(P.x,P.z)-.7+Math.sin(T*6)*.25;if(Math.random()<.5)splash(P.x,P.y+.6,P.z,3,3,.9);if(P.wipe<=0){if(G.playing&&G.boards<=0)finish();else respawn();}return;}
  if(!P.air){
    P.a+=ax*2.35*(1-P.s/110)*dt;P.lean=lerp(P.lean,ax,1-Math.exp(-dt*7));P.tuck=lerp(P.tuck,Math.max(0,ay)*.8+(jump?.7:0),1-Math.exp(-dt*8));
    const fx=Math.cos(P.a),fz=Math.sin(P.a),[gx,gz]=grad(P.x,P.z),al=gx*fx+gz*fz,sl=1/Math.sqrt(1+al*al);
    let acc=-al*sl*21/Math.max(1,RS()*.95)+2.6+Math.max(0,ay)*5.5+Math.min(0,ay)*17-.0105*P.s*P.s-Math.abs(ax)*1.6;
    if(fl&&P.flow>0){acc+=24;P.flow=Math.max(0,P.flow-dt*.34);G.boost=lerp(G.boost,1,1-Math.exp(-dt*9));}
    P.s=clamp(P.s+acc*dt,7,44);
    const Rz=RS(),df=-C*ss(95*Rz,45*Rz,P.z),db=3.5*ss(45,12,-P.z),en=ends(P.x),drift=en*(P.z>2?df:P.z<-2?db:lerp(db,df,(P.z+2)/4));
    const vx=fx*P.s*sl+clamp(-gx*8,-9,9),vz=fz*P.s*sl+clamp(-gz*8,-11,11)+drift;
    const nx=P.x+vx*dt,nz=P.z+vz*dt,ny=waveH(nx,nz),vyN=(ny-P.y)/dt;
    const fly=P.y+P.vyS*dt-11*dt*dt;
    const pop=jumpHeld&&!jump;jumpHeld=jump;
    if((P.vyS>4.2&&fly>ny+.015)||pop){
      const up=Math.max(P.vyS,0),v=clamp(up*1.02+(pop?6.5:1.5),6.5,17+4*RS());
      /* climbing the face at an angle: arc back down onto it. Straight at the lip, off the back or out at sea: keep flying */
      const back=P.z>0&&P.z<24*RS()&&vz<0&&Math.abs(vz)<Math.abs(vx)*1.25&&en>.5;
      Object.assign(P,{air:true,airT:0,yaw:0,pit:0,vy:v,y:P.y+.05,vz:vz*(back?.18:.88),peak:0,y0:P.y,back});
      const D=Math.abs(vx)>2?sgn(vx):1;P.vx=back?D*clamp(Math.abs(vx),9,30):vx;P.D=D;P.ha=back?(D>0?-.25:Math.PI+.25):Math.atan2(P.vz,P.vx);P.holdX=Math.sign(ax);P.holdY=Math.sign(ay);
      splash(P.x,P.y,P.z,120,8,1.2);if(v>11)whoosh();
    }else{
      P.vyS=lerp(P.vyS,vyN,1-Math.exp(-dt*22));P.x=nx;P.z=nz;P.y=ny;P.vx=vx;P.vz=vz;
      const edge=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;if(P.z>395||P.z<-720||Math.abs(P.x)>1250){if(T-(P.nag||0)>5&&G.playing){P.nag=T;call(P.z>395?"Too shallow":"Too far out","Turn back to the wave");}const t=Math.atan2(-P.z,-P.x),d=Math.atan2(Math.sin(t-P.a),Math.cos(t-P.a));P.a+=clamp(d,-1,1)*3.2*dt;}
      P.z=edge(P.z,-760,425);P.x=edge(P.x,-1300,1300);
      /* fans of spray off the rail, harder in tighter turns */
      const hard=Math.abs(P.lean),rate=(40+hard*hard*620+G.boost*200)*(P.s/20);let n=Math.floor(dt*rate+Math.random());const sd=-Math.sign(P.lean)||1,wx=fx*P.s*.42,wz=fz*P.s*.42;
      while(n--){const k=hard*P.s/22,b=Math.random(),sx=-fz*sd,sz=fx*sd;
        if(Math.random()<.58){const e=Math.random(),out=1+k*9.5*e;spawn(P.x-fx*(.2+b*1.1)+rnd(.15),P.y+.1,P.z-fz*(.2+b*1.1)+rnd(.15),wx*(.6+.6*Math.random())+sx*out+rnd(.9),.8+(1.2+k*8.5)*Math.pow(Math.random(),.8)*(.35+.65*e),wz*(.6+.6*Math.random())+sz*out+rnd(.9),.16+Math.random()*(.16+k*.30),.35+Math.random()*(.45+k*.75),.42+k*.30,0,.9+k*2.2);}
        else spawn(P.x-fx*b,P.y+.15,P.z-fz*b,wx+sx*k*13*Math.random()+rnd(2),2+Math.random()*(2+k*10),wz+sz*k*13*Math.random()+rnd(2),.012+Math.random()*.022,.5+Math.random()*.8,.8,1,0);}
      if(hard>.75&&P.s>24&&Math.random()<dt*1.4)drop();
      trailLen+=P.s*dt;if(!trail.length||trailLen-trail[trail.length-1].l>.55){trail.push({x:P.x-fx*.9,z:P.z-fz*.9,px:-fz,pz:fx,l:trailLen,t:T,s:clamp(P.s/16,.5,1)*(.65+.35*hard)});if(trail.length>190)trail.shift();}
    }
  }else{
    P.airT+=dt;if(!ax||Math.sign(ax)!==P.holdX)P.holdX=0;if(!ay||Math.sign(ay)!==P.holdY)P.holdY=0;
    const X=P.holdX?0:ax,Y=P.holdY?0:ay;P.vy-=20*dt;if(P.back)P.vz+=((P.vy<3?8:1)-P.vz)*dt*1.5;
    const h0=waveH(P.x,P.z),left=P.vy<0?(P.y-h0)/-P.vy:9;
    P.yaw+=X*7.4*dt;P.pit+=Y*7.0*dt;P.lean=lerp(P.lean,X*.6,dt*6);P.tuck=lerp(P.tuck,.75,dt*7);
    if(!X){const g=nearest(P.yaw,Math.PI);P.yaw+=(g-P.yaw)*(1-Math.exp(-dt*(left<.75?11:3)));}
    if(!Y){const g=nearest(P.pit,TAU);P.pit+=(g-P.pit)*(1-Math.exp(-dt*(left<.75?10:2.5)));}
    P.x+=P.vx*dt;P.z+=P.vz*dt;P.y+=P.vy*dt;P.peak=Math.max(P.peak,P.y-P.y0);
    const h=waveH(P.x,P.z);
    if(P.y<=h&&P.vy<0){P.y=h;P.air=false;jumpHeld=false;
      const offY=Math.abs(P.yaw-nearest(P.yaw,Math.PI)),offP=Math.abs(P.pit-nearest(P.pit,TAU));
      if(offY>1.18||offP>1.2){wipeout(offP>1.2?"Not enough flip":"Landed sideways");return;}
      const half=Math.round(Math.abs(P.yaw)/Math.PI),fp=Math.round(P.pit/TAU),flips=Math.abs(fp),names=[];
      if(flips)names.push((flips>1?["","","Double ","Triple "][Math.min(3,flips)]:"")+(fp>0?"Frontflip":"Backflip"));if(half)names.push(half*180+"");
      if(P.airT>.75){const nm=names.join(" ")||(P.peak>9?"Skyscraper":"Big air"),pts=award(150+P.peak*40+half*400+flips*900,nm);call(nm,"+"+pts.toLocaleString()+"  ·  "+Math.round(P.peak*3.28)+" ft");G.bigAir=Math.max(G.bigAir,P.peak);}
      P.safe=Math.max(P.safe,.5);P.a=P.back?(P.D>0?.42:Math.PI-.42):P.ha;P.s=clamp(Math.hypot(P.vx,P.back?0:P.vz)*.95+4,15,36);P.yaw=P.pit=0;P.vyS=0;
      splash(P.x,P.y,P.z,150,6+P.airT*3,1.3);G.shake=Math.min(1,P.airT*.4);if(P.airT>.8){drop();drop();}thump(.35+P.airT*.2);
    }
  }
  const c=curlAt(P.x),land=ampAt(P.x)*.9*c,inTube=!P.air&&c>.42&&P.z>1&&P.z<land-1.2;
  if(inTube){G.tube+=dt;gain(dt*220);}
  else if(G.tube>0){if(G.tube>1.2){const pts=award(G.tube*320,"Barrel");G.tubes++;G.longTube=Math.max(G.longTube,G.tube);call("Barrelled","+"+pts.toLocaleString()+"  ·  "+G.tube.toFixed(1)+" s deep");splash(P.x,P.y,P.z,60,6,1);}G.tube=0;}
  if(!P.air&&c>.5&&Math.abs(P.z-land)<1.1&&T-(P.hit||0)>1){P.hit=T;P.s*=.72;splash(P.x,P.y+1,P.z,170,9,1.7);G.shake=.8;for(let i=0;i<4;i++)drop();thump(.6);}
  /* riding close to the break pays more, right up until it eats you */
  const gap=edgeAt(P.x),R=RS();P.safe=Math.max(0,P.safe-dt);
  G.pocket=!P.air&&gap<34&&gap>0&&P.z<34*R&&P.z>-2;
  if(!P.safe&&gap<-3&&P.z<40*R&&P.z>-5&&P.y<waveH(P.x,P.z)+2.5*R){wipeout("Buried by the whitewater");return;}
  if(G.playing){G.top=Math.max(G.top,P.s);if((G.multT-=dt)<=0)G.mult=1;P.flow=Math.min(1,P.flow+dt*.018);
    if(!P.air&&P.z<34*R&&P.z>-4)gain(dt*(8+(G.pocket?120:0)));
    if((G.left=HEAT?HEAT.seconds-heatAge():G.left-dt)<=0)finish();}
}

/* ---------- camera and lens ---------- */
let cam=[0,8,30],look=[0,0,0],roll=0,fov=70,camA=0,drops=[],cineT=0;
function drop(){drops.push([Math.random(),.15+Math.random()*.85,.005+Math.random()*.011,.8]);if(drops.length>4)drops.shift();}
/* keep a point that is inside the curl below the falling lip, sliding it towards the face if there is no room */
function underLip(p){const c=curlAt(P.x);if(c<.3||P.z<0||P.z>ampAt(P.x)*.9*c)return;const k=curlAt(p[0]);if(k<.3)return;const A=ampAt(p[0]),L=A*.9*k,y0=waveH(p[0],0),lip=z=>{const s=z/L;return y0+k*(1.7*s-(A*.95+1.7)*s*s);};
  if(p[2]>L+3)return;p[2]=Math.min(p[2],L*.8);for(let i=0;i<14&&p[2]>1.5&&lip(p[2])-waveH(p[0],p[2])<2.6;i++)p[2]-=L*.05;p[1]=Math.max(Math.min(p[1],lip(p[2])-1.3),waveH(p[0],p[2])+.6);}
function moveCamera(dt,snap){
  const wantA=P.air?(P.back?(P.D>0?-.35:Math.PI+.35):P.ha):Math.atan2(P.vz*.55+Math.sin(P.a)*P.s*.45,P.vx*.55+Math.cos(P.a)*P.s*.45);
  camA+=Math.atan2(Math.sin(wantA-camA),Math.cos(wantA-camA))*(snap?1:1-Math.exp(-dt*(P.air?1.3:2.6)));
  const c=curlAt(P.x),tube=!P.air&&P.z<ampAt(P.x)*.9*c?ss(.35,.8,c):0,f=[Math.cos(camA),0,Math.sin(camA)];
  const R=RS(),back=lerp(P.air?9.4:7.6,5.8,tube)+G.boost*1.2+G.danger*1.2,face=ss(42*R,14*R,P.z)*ss(-6,6,P.z)*(1-tube);
  let w=[P.x-f[0]*back,P.y+lerp(P.air?.7:2.9,1.35,tube),P.z-f[2]*back+face*(3.4+2.2*R)];
  const l=[P.x+f[0]*5,P.y+lerp(P.air?.6:1.0,1.5,tube)+face*.9,P.z+f[2]*5-face*2.6];
  if(!G.playing&&!G.spec){cineT+=dt;const a=Math.sin(cineT*.13),z=(40+5*a)*R;w=[P.x+13*R+6*a,Math.max(3.4*R,waveH(P.x+13*R+6*a,z)+2.6),z];l[0]=P.x-5*R;l[1]=5.5*R;l[2]=0;}
  if(tube>.05){const land=ampAt(P.x)*.9*c;w[2]=lerp(w[2],Math.min(w[2],Math.max(P.z+.5,land*.60)),tube);if(Math.hypot(w[0]-P.x,w[2]-P.z)<4.5)w[0]=P.x-sgn(P.vx||f[0])*lerp(Math.abs(w[0]-P.x),5.2,tube);}
  w[1]=Math.max(w[1],waveH(w[0],w[2])+(tube>.5?.9:1.5));if(!P.air&&G.playing)underLip(w);
  if(snap){cam=w;look=l;}
  cam[0]+=P.vx*dt*.86;look[0]+=P.vx*dt*.93;
  const k=1-Math.exp(-dt*(P.air?3.6:5.2)),k2=1-Math.exp(-dt*8);cam=mix3(cam,w,k);look=mix3(look,l,k2);
  cam[1]=Math.max(cam[1],waveH(cam[0],cam[2])+.7);if(!P.air&&G.playing)underLip(cam);
  roll=lerp(roll,(P.air?0:P.lean*.17)*(G.playing?1:.3),1-Math.exp(-dt*4));fov=lerp(fov,66+clamp(P.s-16,0,26)*.62+G.boost*11,1-Math.exp(-dt*3));
  for(const d of drops){d[3]-=dt*.42;d[1]-=dt*.035*d[2]*30;}drops=drops.filter(d=>d[3]>0);
}

/* ---------- surfer pose: two-bone limbs reaching for the board and for balance ---------- */
const boneM=new Float32Array(15*16),BF=[[0,0,1],[0,0,1],[0,0,1],[0,0,1],[0,0,1],[0,0,1],[0,0,1],[0,0,1],[0,0,1],[0,1,0],[0,0,1],[0,0,1],[0,1,0],[0,.3,1],[0,.3,1]];
const frameOf=(d,h)=>{const y=norm(d),x=norm(cross(y,h)),z=cross(x,y);return[x,y,z];};
function reach(a,t,l1,l2,pole){let d=sub(t,a),L=len(d);const m=(l1+l2)*.995;if(L>m){t=add(a,mul(d,m/L));d=sub(t,a);L=m;}
  const u=mul(d,1/L),k=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-k*k)),p=norm(sub(pole,mul(u,dot(pole,u))));return[add(a,add(mul(u,k),mul(p,h))),t];}
const bl=(a,b)=>len(sub(BIND[b],BIND[a])),UA=bl('sL','eL'),FA=bl('eL','hL'),TH=bl('pL','kL'),SN=bl('kL','aL');
let pose=null;
function poseRider(dt){
  const B=BIND,k=clamp(.42+P.tuck*.42+Math.abs(P.lean)*.22+.05*Math.sin(T*3.1),0,1),L=P.lean,g=P.air?clamp(P.airT*3,0,1):0,w=P.wipe>0?1:0;
  const dk=.062; /* deck height */
  const pel=[-.05-.03*L,.95-.42*k+dk,-.10-.15*k+.12*L];
  const sp=norm([.10+.24*k,1-.42*k,.12+.52*k-.10*L]),che=add(pel,mul(sp,.32)),nec=add(che,mul(norm([.14+.14*k,1,.10+.25*k]),.21)),hea=add(nec,mul(norm([.26,1,.10]),.25));
  const tw=norm([lerp(.55,.25,g)+.2*L,-.12,1]),rt=norm(cross([0,1,0],tw)),up=norm([.12,1,.15]);
  const sh=s=>add(add(che,add(mul(up,.10),mul(tw,.05))),mul(rt,s*.212));
  const sL=sh(1),sR=sh(-1),wob=Math.sin(T*4.3)*.05;
  let hL=add(sL,[.50,-.02+.18*L+wob-.10*k,.16+.10*L]),hR=add(sR,[-.46,.10-.26*L-wob+.10*k,.10-.16*L]);
  if(g){hR=mix3(hR,[-.10,dk+.05,.27],g*.95);hL=mix3(hL,add(sL,[.34,.44,-.12]),g);}
  if(w){hL=add(sL,[.3,.4+.2*Math.sin(T*9),.1]);hR=add(sR,[-.3,.4+.2*Math.cos(T*8),.1]);}
  const[eL,hL2]=reach(sL,hL,UA,FA,[.1,-1,-.35]),[eR,hR2]=reach(sR,hR,UA,FA,[-.1,-1,-.35]);
  const hipL=add(pel,[.11,-.03,.024]),hipR=add(pel,[-.11,-.03,.024]),aL=[.46,.072+dk+.02,-.03],aR=[-.44,.072+dk,-.04];
  const[kL]=reach(hipL,aL,TH,SN,[.55,.1,1]),[kR]=reach(hipR,aR,TH,SN,[-.15,.1,1]);
  const tL=add(aL,[.05,-.042,.14]),tR=add(aR,[-.01,-.042,.146]),gL=add(hL2,mul(norm(add(sub(hL2,eL),[0,-.03,.04])),.1)),gR=add(hR2,mul(norm(add(sub(hR2,eR),[0,-.05,.05])),.1));
  const now={pel,che,nec,hea,sL,eL,hL:hL2,sR,eR,hR:hR2,pL:hipL,kL,aL,tL,pR:hipR,kR,aR,tR,gL,gR};
  if(!pose)pose=now;const e=1-Math.exp(-dt*13);for(const n in now)pose[n]=mix3(pose[n],now[n],e);
  const PF=[norm([.18,0,1]),tw,norm([1,-.12,.38]),[0,.2,1],[0,.2,1],[0,.2,1],[0,.2,1],norm([.5,0,1]),norm([.4,0,1]),[0,1,0],norm([-.1,0,1]),norm([-.1,0,1]),[0,1,0],[0,.3,1],[0,.3,1]];
  BONES.forEach(([a,b],i)=>{const F=frameOf(sub(B[b],B[a]),BF[i]),Q=frameOf(sub(pose[b],pose[a]),PF[i]),o=i*16;
    for(let c=0;c<3;c++)for(let r=0;r<3;r++)boneM[o+c*4+r]=Q[0][r]*F[0][c]+Q[1][r]*F[1][c]+Q[2][r]*F[2][c];
    for(let r=0;r<3;r++)boneM[o+12+r]=pose[a][r]-(boneM[o+r]*B[a][0]+boneM[o+4+r]*B[a][1]+boneM[o+8+r]*B[a][2]);boneM[o+15]=1;});
}
let RF=[1,0,0],RU=[0,1,0],RR=[0,0,1];
function riderFrame(dt){let f,u;
  if(P.air){const a=P.ha+P.yaw;f=[Math.cos(a),clamp(P.vy*.022,-.4,.4),Math.sin(a)];u=[0,1,0];}
  else{const[gx,gz]=grad(P.x,P.z);u=norm([-gx,1,-gz]);f=[Math.cos(P.a),0,Math.sin(P.a)];}
  f=norm(sub(f,mul(u,dot(f,norm(u)))));if(!P.air){f=norm(sub(f,mul(u,dot(f,u))));}else f=norm([Math.cos(P.ha+P.yaw),clamp(P.vy*.022,-.4,.4),Math.sin(P.ha+P.yaw)]);
  let r=norm(cross(f,u));u=cross(r,f);
  const ln=P.lean*(P.air?.3:.62);u=norm(add(u,mul(r,ln)));r=cross(f,u);
  if(P.air&&P.pit){const c=Math.cos(P.pit),s=Math.sin(P.pit),f2=add(mul(f,c),mul(u,-s));u=add(mul(u,c),mul(f,s));f=f2;}
  if(P.wipe>0){const t=T*5;f=norm([Math.cos(t),.6*Math.sin(t*.8),Math.sin(t)]);r=norm(cross(f,[.2,1,0]));u=cross(r,f);}
  const e=P.air||P.wipe>0?1:1-Math.exp(-dt*16);RF=norm(mix3(RF,f,e));RU=mix3(RU,u,e);RU=norm(sub(RU,mul(RF,dot(RU,RF))));RR=cross(RF,RU);}

/* ---------- drawing ---------- */
const WK=192,wakeD=new Float32Array(WK*3*7),wakeV=gl.createVertexArray(),wakeB=gl.createBuffer();
gl.bindVertexArray(wakeV);gl.bindBuffer(gl.ARRAY_BUFFER,wakeB);gl.bufferData(gl.ARRAY_BUFFER,wakeD.byteLength,gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
{const id=[];for(let i=0;i<WK-1;i++)for(let j=0;j<2;j++){const a=i*3+j;id.push(a,a+1,a+3,a+1,a+4,a+3);}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(id),gl.STATIC_DRAW);}
const ptV=gl.createVertexArray(),ptB=gl.createBuffer();gl.bindVertexArray(ptV);gl.bindBuffer(gl.ARRAY_BUFFER,ptB);gl.bufferData(gl.ARRAY_BUFFER,pd.byteLength,gl.DYNAMIC_DRAW);
[[4,0],[4,16],[2,32]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,FL*4,o);gl.vertexAttribDivisor(i,1);});
let prevVP=null,vpNow,wakeHead=[];
function moveTrail(dt){for(const p of trail){const g=p.z>0&&p.z<36?(waveH(p.x,p.z+.6)-waveH(p.x,p.z-.6))/1.2:0;p.z-=C*dt/Math.sqrt(1+g*g);}while(trail.length&&T-trail[0].t>5.2)trail.shift();}
function full(p,t){gl.useProgram(p);if(t!==undefined){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.b:null);gl.viewport(0,0,t?t.w:OW,t?t.h:OH);}gl.bindVertexArray(emptyVao);}
function render(dt){
  resize();
  const sk=G.shake*.22,cp=add(cam,[rnd(sk),rnd(sk),rnd(sk)]),F=norm(sub(look,cp));let R=norm(cross(F,[0,1,0])),U=cross(R,F);
  {const c=Math.cos(roll),s=Math.sin(roll),R2=add(mul(R,c),mul(U,-s));U=add(mul(U,c),mul(R,s));R=R2;}
  frameN++;const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;},jx=hal(frameN%16+1,2)-.5,jy=hal(frameN%16+1,3)-.5;
  const asp=OW/OH,th=Math.tan((asp<1?fov*1.18:fov)*Math.PI/360)*(asp<1?1:Math.min(1,1.9/asp)),n=.25,f=7000;
  const pr=new Float32Array([1/(th*asp),0,0,0,0,1/th,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
  const view=new Float32Array([R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,-dot(R,cp),-dot(U,cp),dot(F,cp),1]);
  const vp=vpNow=mmul(pr,view);if(!prevVP){prevVP=vp;fresh=1;}pr[8]=-2*jx/VW;pr[9]=-2*jy/VH;const vpJ=mmul(pr,view);
  const use=p=>{gl.useProgram(p);gl.uniform1i(p.u("uNoise"),0);gl.uniform1i(p.u("uRip"),1);gl.uniform1i(p.u("uSky"),2);gl.uniform1i(p.u("uRip2"),3);gl.uniform1i(p.u("uFoam"),8);gl.uniform1i(p.u("uLand"),9);gl.uniform1i(p.u("uSp"),10);gl.uniform1i(p.u("uSpA"),11);gl.uniform1f(p.u("uT"),T);gl.uniform3fv(p.u("uCam"),cp);gl.uniform3fv(p.u("uSun"),SUN);gl.uniformMatrix4fv(p.u("uVP"),false,vpJ);gl.uniform1f(p.u("uBias"),Math.log2(VW/OW)-.30);gl.uniform4f(p.u("uWv"),W0.H*W0.size,W0.L,W0.wid,W0.vr);gl.uniform4f(p.u("uWb"),W0.brk,W0.chop,W0.hol,W0.flash);gl.uniform3fv(p.u("uPal"),PAL);gl.uniform2f(p.u("uMood"),MOOD[0],MOOD[1]);};
  gl.bindFramebuffer(gl.FRAMEBUFFER,RT.ms||RT.col.b);gl.viewport(0,0,VW,VH);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  /* rider */
  use(bodyP);const o=[P.x,P.y+.03,P.z],I=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const place=(o,F,U,R,S)=>gl.uniformMatrix4fv(bodyP.u("uM"),false,new Float32Array([F[0]*S,F[1]*S,F[2]*S,0,U[0]*S,U[1]*S,U[2]*S,0,R[0]*S,R[1]*S,R[2]*S,0,...o,1]));
  const lit=q=>gl.uniform1f(bodyP.u("uSunV"),sunVis([q[0],q[1]+1,q[2]])*(1-.75*ss(.4,.8,curlAt(q[0]))*(q[2]<13&&!P.air?1:0)));
  const surfer=(o,F,U,R,rival)=>{place(o,F,U,R,1.14);lit(o);gl.uniform1f(bodyP.u("uRival"),rival);gl.uniform1f(bodyP.u("uFlow"),rival?0:Math.max(G.boost,G.playing&&P.safe>.6?.22+.22*Math.sin(T*14):0));
    gl.uniformMatrix4fv(bodyP.u("uB"),false,boneM);gl.uniform1f(bodyP.u("uScl"),1/16000);gl.bindVertexArray(surferM.v);gl.drawElements(gl.TRIANGLES,surferM.n,gl.UNSIGNED_SHORT,0);
    gl.uniformMatrix4fv(bodyP.u("uB[0]"),false,I);gl.uniform1f(bodyP.u("uScl"),1);gl.bindVertexArray(boardM.v);gl.drawElements(gl.TRIANGLES,boardM.n,gl.UNSIGNED_INT,0);};
  if(!G.spec)surfer(o,RF,RU,RR,HEAT?Math.max(0,HEAT.seat):0);
  if(HEAT){for(const f of HEAT.friends)if(f.on)surfer([f.x,f.y+.03,f.z],f.f,f.u,f.r,f.i);}else surfer([RV.x,RV.y+.03,RV.z],RV.f,RV.u,RV.r,1);
  gl.uniform1f(bodyP.u("uRival"),0);gl.uniform1f(bodyP.u("uFlow"),0);
  for(const q of OB){const m=q.k==="glass"?glassM:q.k==="fin"?finM:q.k==="dol"?dolM:rockM[q.m],a=q.k==="glass"?T*.6+q.p:q.k==="fin"||q.k==="dol"?(q.h||0)+Math.sin(T*2+q.p)*.10:q.p,c=Math.cos(a),d=Math.sin(a);if(q.k==="glass"&&Math.hypot(q.x-cp[0],q.z-cp[2])>260)continue;
    if(q.k==="dol"){const k=Math.sin(q.pt||0),h=Math.cos(q.pt||0);place([q.x,q.y,q.z],[c*h,k,d*h],[-c*k,h,-d*k],[-d,0,c],q.s);lit([q.x,q.y,q.z]);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);continue;}
    place([q.x,q.y,q.z],[c,0,d],[0,1,0],[-d,0,c],q.s);lit([q.x,q.y,q.z]);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);}
  placeRows(cp[2]);use(seaP);gl.uniform4fv(seaP.u("uRow"),rowZ);gl.uniform3fv(seaP.u("uStk"),STK);gl.uniform1f(seaP.u("uOx"),Math.round(cp[0]/STEP)*STEP);gl.uniform3fv(seaP.u("uRid"),o);gl.uniform3fv(seaP.u("uRidUp"),RU);gl.uniform3fv(seaP.u("uRidF"),RF);gl.uniform1f(seaP.u("uRidS"),1);
  gl.bindVertexArray(seaM.v);gl.drawElements(gl.TRIANGLES,seaM.n,gl.UNSIGNED_INT,0);
  use(landP);gl.bindVertexArray(landM.v);const par=cp[0]*.72,b0=Math.floor((cp[0]-par)/LANDW-.5);
  for(let i=0;i<3;i++){gl.uniform1f(landP.u("uOx"),par+(b0+i)*LANDW-LANDW*.0);gl.drawElements(gl.TRIANGLES,landM.n,gl.UNSIGNED_INT,0);}
  use(skyP);gl.uniform2f(skyP.u("uJit"),2*jx/VW,2*jy/VH);gl.uniform3fv(skyP.u("uF"),F);gl.uniform3fv(skyP.u("uR"),mul(R,th*asp));gl.uniform3fv(skyP.u("uU"),mul(U,th));gl.bindVertexArray(emptyVao);gl.depthFunc(gl.LEQUAL);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  /* wake ribbon */
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if(trail.length>2){let j=0;for(const p of trail){const age=(T-p.t)/5.2,w=(.10+.24*ss(0,.05,age))+age*3.4*(.6+.4*p.s);for(let i=-1;i<2;i++){const x=p.x+p.px*w*i,z=p.z+p.pz*w*i;wakeD.set([x,waveH(x,z)+.05,z,i,age,p.l,p.s],j);j+=7;}}
    use(wakeP);gl.bindVertexArray(wakeV);gl.bindBuffer(gl.ARRAY_BUFFER,wakeB);gl.bufferSubData(gl.ARRAY_BUFFER,0,wakeD,0,j);gl.drawElements(gl.TRIANGLES,(trail.length-1)*12,gl.UNSIGNED_SHORT,0);}
  gl.disable(gl.BLEND);gl.depthMask(true);
  if(RT.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.col.b);gl.blitFramebuffer(0,0,VW,VH,0,0,VW,VH,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);}
  gl.disable(gl.DEPTH_TEST);
  /* spray at half size */
  bindT(4,RT.dep.t);gl.bindFramebuffer(gl.FRAMEBUFFER,RT.pt.b);gl.viewport(0,0,RT.pt.w,RT.pt.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  use(ptP);gl.uniform1i(ptP.u("uDepth"),4);gl.uniform2f(ptP.u("uPx"),1/RT.pt.w,1/RT.pt.h);gl.uniform2f(ptP.u("uNF"),n,f);gl.uniform3fv(ptP.u("uR"),R);gl.uniform3fv(ptP.u("uU"),U);gl.uniform3fv(ptP.u("uF"),F);gl.uniform3f(ptP.u("uRid"),P.x,P.y+.9,P.z);
  gl.enable(gl.BLEND);gl.bindVertexArray(ptV);gl.bindBuffer(gl.ARRAY_BUFFER,ptB);gl.bufferSubData(gl.ARRAY_BUFFER,0,pd);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,NP);gl.disable(gl.BLEND);
  bindT(5,RT.col.t);bindT(6,RT.pt.t);full(compP,RT.mix);gl.uniform1i(compP.u("uA"),5);gl.uniform1i(compP.u("uB"),6);gl.drawArrays(gl.TRIANGLES,0,3);
  const hN=RT.h[hist^1],hO=RT.h[hist];hist^=1;const iv=minv(vp);
  bindT(5,RT.mix.t);bindT(6,hO.t);full(taaP,hN);gl.uniform1i(taaP.u("uA"),5);gl.uniform1i(taaP.u("uH"),6);gl.uniform1i(taaP.u("uDepth"),4);gl.uniformMatrix4fv(taaP.u("uInv"),false,iv);gl.uniformMatrix4fv(taaP.u("uPrev"),false,prevVP);gl.uniform3f(taaP.u("uFlow"),0,0,-C*dt);gl.uniform2f(taaP.u("uSz"),VW,VH);gl.uniform2f(taaP.u("uOut"),OW,OH);gl.uniform2f(taaP.u("uJ"),jx,jy);gl.uniform1f(taaP.u("uReset"),fresh);fresh=0;gl.drawArrays(gl.TRIANGLES,0,3);
  bindT(5,hN.t);full(blurP,RT.blur);gl.uniform1i(blurP.u("uA"),5);gl.uniform1i(blurP.u("uDepth"),4);gl.uniformMatrix4fv(blurP.u("uInv"),false,iv);gl.uniformMatrix4fv(blurP.u("uPrev"),false,prevVP);gl.uniform3f(blurP.u("uFlow"),0,0,-C*dt);gl.uniform1f(blurP.u("uAmt"),Math.min(1.6,.0032/Math.max(dt,.004)));gl.drawArrays(gl.TRIANGLES,0,3);
  prevVP=vp;
  /* bloom pyramid */
  let src=RT.blur;for(let i=0;i<6;i++){const t=RT.dn[i];bindT(5,src.t);full(downP,t);gl.uniform1i(downP.u("uA"),5);gl.uniform2f(downP.u("uPx"),.5/t.w,.5/t.h);gl.uniform1f(downP.u("uTh"),i?0:.72);gl.drawArrays(gl.TRIANGLES,0,3);src=t;}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=4;i>=0;i--){const t=RT.up[i];gl.disable(gl.BLEND);bindT(5,RT.dn[i].t);full(downP,t);gl.uniform1i(downP.u("uA"),5);gl.uniform2f(downP.u("uPx"),0,0);gl.uniform1f(downP.u("uTh"),0);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);bindT(5,src.t);full(upP,t);gl.uniform1i(upP.u("uA"),5);gl.uniform2f(upP.u("uPx"),1/src.w,1/src.h);gl.drawArrays(gl.TRIANGLES,0,3);src=t;}
  gl.disable(gl.BLEND);
  bindT(5,RT.blur.t);bindT(6,RT.up[0].t);bindT(7,RT.dn[3].t);full(postP,null);gl.uniform1i(postP.u("uA"),5);gl.uniform1i(postP.u("uBloom"),6);gl.uniform1i(postP.u("uRay"),7);
  const sx=dot(SUN,R)/(th*asp),sy=dot(SUN,U)/th,sz=dot(SUN,F);gl.uniform3f(postP.u("uSunS"),sx/sz*.5+.5,sy/sz*.5+.5,sz>.05?ss(.05,.45,sz):0);
  const dv=new Float32Array(48);drops.forEach((d,i)=>dv.set([d[0],d[1],d[2],Math.min(1,d[3]*1.6)],i*4));gl.uniform4fv(postP.u("uDrop"),dv);gl.uniform1f(postP.u("uAsp"),asp);gl.uniform1f(postP.u("uBoost"),G.boost);gl.uniform1f(postP.u("uT"),T%10);gl.uniform1f(postP.u("uExp"),EXP);gl.uniform1f(postP.u("uSharp"),mode==="sharp"?.55:.70);gl.uniform2f(postP.u("uPx"),1/OW,1/OH);gl.uniform1f(postP.u("uRain"),MOOD[0]*(G.tube>.2?.3:1));gl.uniform1f(postP.u("uDanger"),G.danger*.8);
  gl.drawArrays(gl.TRIANGLES,0,3);
}

/* ---------- HUD ---------- */
const pc=$("prof").getContext("2d");
let mapS=.62;
function profile(){ /* chart of the water around you: open sea at the top, beach at the bottom */
  const w=380,h=250,pals=HEAT?HEAT.friends.filter(f=>f.on):[RV];
  let fit=.62;if(HEAT)for(const f of pals)fit=Math.min(fit,160/Math.max(1,Math.abs(f.x-P.x)),92/Math.max(1,Math.abs(f.z-P.z)));mapS+=(clamp(fit,.17,.62)-mapS)*.12;
  const S=mapS,cx=w/2,cy=h/2,X=x=>cx+(x-P.x)*S,Y=z=>cy+(z-P.z)*S;pc.setTransform(1,0,0,1,0,0);pc.clearRect(0,0,w,h);pc.save();pc.beginPath();pc.roundRect(0,0,w,h,16);pc.clip();
  pc.fillStyle="#04304acc";pc.fillRect(0,0,w,h);pc.fillStyle="#e7cf98";pc.fillRect(0,Y(520),w,h);
  const x0=P.x-cx/S,x1=P.x+cx/S;for(let x=x0;x<x1;x+=5){const e=ends(x);if(e<.03)continue;const b=brokenAt(x),c=curlAt(x),t=(b>.5?46:24+c*12)*RS()*e*S;pc.fillStyle=b>.5?"#fff":c>.4?"#5ff2d0":"#19a7b4";pc.globalAlpha=b>.5?.95:.55+.45*e;pc.fillRect(X(x),Y(0),5*S+1,Math.max(3,t));}
  pc.globalAlpha=1;for(const o of OB){pc.fillStyle=o.k==="glass"?"#ffb347":o.k==="fin"?"#ff4a2e":o.k==="dol"?"#a9d0ff":"#7d8a8f";pc.beginPath();pc.arc(X(o.x),Y(o.z),o.k==="stack"?o.s*S*1.1:o.k==="fin"?7:o.k==="rock"?5:4,0,7);pc.fill();}
  
const dart=(x,y,a,k,fill,line)=>{pc.save();pc.translate(x,y);pc.rotate(a);pc.scale(k,k);pc.fillStyle=fill;pc.strokeStyle=line;pc.lineWidth=4;pc.lineJoin="round";pc.beginPath();pc.moveTo(17,0);pc.lineTo(-11,-10);pc.lineTo(-6,0);pc.lineTo(-11,10);pc.closePath();pc.stroke();pc.fill();pc.restore();};
  dart(cx,cy,P.air?P.ha:P.a,1,"#fff2d8","#ff4a2e");
  /* others go on top, pinned to the edge when they are off the chart, each with an initial */
  for(const f of pals){const x=clamp(X(f.x),18,w-18),y=clamp(Y(f.z),34,h-16),c=HEAT?TINTS[f.i]:"#4b9bff";dart(x,y,Math.atan2(f.f[2],f.f[0]),1,c,"#ffffff");
    const n=(HEAT?f.name:LV.rival).slice(0,8);pc.font="900 21px Archivo,sans-serif";pc.textAlign="center";const t=pc.measureText(n).width/2+4,tx=clamp(x,t,w-t);pc.lineWidth=6;pc.strokeStyle="#03202e";pc.strokeText(n,tx,y-18);pc.fillStyle="#fff";pc.fillText(n,tx,y-18);}
  pc.restore();}
let hudN=0;
const fmt=n=>Math.round(n).toLocaleString();
function pop(t){if(!G.playing)return;const d=document.createElement("div");d.textContent=t;$("pops").append(d);d.onanimationend=()=>d.remove();}
function boards(){[...$("lives").children].forEach((e,i)=>e.classList.toggle("gone",i>=G.boards));}
function hud(dt){
  if(HEAT)heatHud();if(!G.playing)return;
  const k=1-Math.exp(-dt*10);G.shown+=(G.score-G.shown)*k;G.rivalShown+=(G.rival-G.rivalShown)*k*.5;$("score").textContent=fmt(G.shown);$("rs").textContent=fmt(G.rivalShown);
  const lead=G.shown-G.rivalShown,sh=clamp(.5+lead/(G.target*.5)*.5,.04,.96);$("tug").style.transform=`scaleX(${sh})`;$("lead").textContent=Math.abs(lead)<40?"Level":lead>0?"You lead by "+fmt(lead):(HEAT?HEAT.top:LV.rival)+" leads by "+fmt(-lead);$("lead").classList.toggle("bad",lead<-40);
  const m=$("mult"),x=G.mult*(G.set>0?2:1);m.textContent="×"+x+(G.tube>.3?"  in the barrel":G.pocket?"  in the pocket":G.set>0?"  monster set":"");m.style.opacity=x>1||G.tube>.3||G.pocket?1:0;
  const t=Math.max(0,Math.ceil(G.left));$("time").textContent=(t/60|0)+":"+String(t%60).padStart(2,"0");$("time").classList.toggle("bad",t<=10);
  $("mph").textContent=Math.round((P.air?Math.hypot(P.vx,P.vy):P.s)*2.237);
  $("fill").setAttribute("y",136*(1-P.flow));$("board").classList.toggle("full",P.flow>.97);
  if(++hudN%2===0)profile();
  const gap=edgeAt(P.x),ch=$("chase"),bx0=W0.brk+sgn(P.x-W0.brk)*HW,cs=(bx0-P.x)*-Math.sin(camA)+(10*RS()-P.z)*Math.cos(camA);ch.style.opacity=P.wipe>0||!onWave()?0:clamp((52-gap)/14,0,1);ch.firstElementChild.textContent=Math.max(0,Math.round(gap*3.28))+" ft";ch.classList.toggle("bad",gap<17);ch.classList.toggle("right",cs>0);
  const mark=(el,p,txt,vis)=>{const v=[0,1,3].map(r=>vpNow[r]*p[0]+vpNow[4+r]*p[1]+vpNow[8+r]*p[2]+vpNow[12+r]);let sx=v[0]/Math.abs(v[2])*.5+.5,sy=.5-v[1]/Math.abs(v[2])*.5;if(v[2]<0)sx=sx>.5?1:0;
    el.style.opacity=vis;el.firstChild.nodeValue=txt;el.style.transform=`translate(${clamp(sx*innerWidth,66,innerWidth-66)}px,${clamp(sy,.2,.7)*innerHeight-60}px) translateX(-50%)`;};
  /* point at the nearest barrel ahead of you, or back at the wave when you are out at sea */
  const off=P.wipe>0?0:1,D=sgn(Math.cos(P.air?P.ha:P.a));let bx=null,bd=1e9;for(let n=-3;n<=3;n++){const c=secC(n);if(Math.abs(c)>560||edgeAt(c)<6)continue;const x=c-D*secW(n)*.55,d=(x-P.x)*D;const cost=d>4?d:900-d;if(cost<bd){bd=cost;bx=x;}}
  if(!onWave()){const x=clamp(P.x,-520,520),d=Math.hypot(P.x-x,P.z);mark($("mark"),[x,16*RS(),2],"Wave "+Math.round(d*3.28)+" ft",off*clamp((d-60)/40,0,1));}
  else if(bx!==null){const d=Math.abs(bx-P.x);mark($("mark"),[bx,9*RS(),9*RS()],"Barrel "+Math.round(d*3.28)+" ft",G.tube>0?0:off*clamp((d-12)/20,0,1));}else $("mark").style.opacity=0;
  if(HEAT)for(const f of HEAT.friends)mark(f.tag,[f.x,f.y+3.1,f.z],f.name+"  "+Math.round(Math.hypot(f.x-P.x,f.z-P.z)*3.28)+" ft",f.on?1:0);else mark($("rmark"),[RV.x,RV.y+3.1,RV.z],LV.rival,Math.hypot(RV.x-P.x,RV.z-P.z)<260?off*.95:0);
}
/* ---------- choosing a stop, starting and ending a heat ---------- */
let PAL=new Float32Array(27),MOOD=[0,0],EXP=1;
function setLevel(i){G.level=i;LV=LEVELS[i];PAL.set(LV.pal.flat());MOOD=[LV.storm,LV.night];EXP=LV.exp;Object.assign(W0,{H:LV.H,L:LV.L,wid:LV.wid,vr:LV.vr,chop:LV.chop,hol:LV.hol,size:1,flash:0});G.target=goalOf(i);prevVP=null;}
const goalOf=i=>Math.round(LEVELS[i].target*Math.pow(.88,Math.min(5,G.lost[i]))/100)*100;
function cards(){const box=$("tour");box.replaceChildren(...LEVELS.map((l,i)=>{const b=document.createElement("button"),open=i<SAVE.open;b.className="stop"+(i===G.level?" on":"")+(open?"":" locked");b.disabled=!open;b.style.setProperty("--a",l.css[0]);b.style.setProperty("--b",l.css[1]);b.style.setProperty("--c",l.css[2]);
    const n=document.createElement("strong"),p=document.createElement("span"),st=document.createElement("em");n.textContent=l.name;p.textContent=open?l.ft+" vs "+l.rival:"Beat "+LEVELS[i-1].rival+" to unlock";st.textContent="★".repeat(SAVE.stars[i])+"☆".repeat(3-SAVE.stars[i]);st.setAttribute("aria-label",SAVE.stars[i]+" of 3 stars");b.append(n,p,st);
    b.onclick=()=>{setLevel(i);demo();cards();b.blur();};return b;}));
  const g=$("brief");g.textContent=LV.note+" Outscore "+LV.rival+" ("+fmt(goalOf(G.level))+") in "+LV.time+" seconds.";const on=box.children[G.level];if(on)box.scrollLeft=on.offsetLeft-40;}
function demo(){landmarks();P.safe=0;P.air=false;P.wipe=0;P.x=-60;P.z=20;P.pd=1;W0.brk=-200;respawn();P.safe=0;RV.x=P.x+30;RV.v=20;moveCamera(.016,true);}
function start(){for(const e of["menu","result"])$(e).hidden=true;$("hud").classList.add("on");document.body.classList.add("play");setLevel(G.level);
  Object.assign(G,{playing:true,left:LV.time,score:0,shown:0,boards:3,rival:0,rivalShown:0,rivalNext:T+4,mult:1,multT:0,tube:0,tubes:0,longTube:0,top:0,bigAir:0,trick:"",trickPts:0,floats:0,setT:22,set:0,surge:0,surgeT:13,danger:0});
  for(const k in K)K[k]=false;landmarks();spawnT=3;seaT=0;podT=6;P.flow=.5;P.x=0;P.z=20;W0.brk=-150;W0.size=1;respawn();W0.brk=-150;Object.assign(P,{x:0,z:92*RS(),a:-1.15,s:22});P.y=waveH(P.x,P.z);RV.x=36;RV.v=15;RV.D=1;boards();$("rn").textContent=LV.rival;$("stopname").textContent=LV.name;moveCamera(.016,true);prevVP=null;if(matchMedia("(hover:none)").matches)$("touch").classList.add("on");
  call(LV.name,"Beat "+LV.rival+": "+fmt(G.target));audio();cv.focus();}
function finish(){if(!G.playing)return;if(HEAT)return heatDone();const s=Math.round(G.score),i=G.level,out=G.boards<=0;G.rival=out?Math.max(G.rival,G.target):Math.max(G.rival,Math.round(G.target*(.97+Math.random()*.05)/10)*10);
  const win=!out&&s>G.rival,stars=win?1+(s>G.rival*1.5?1:0)+(G.boards===3?1:0):0,best=s>SAVE.best[i];
  G.playing=false;G.danger=0;P.wipe=0;if(win){SAVE.open=Math.max(SAVE.open,Math.min(LEVELS.length,i+2));SAVE.stars[i]=Math.max(SAVE.stars[i],stars);G.lost[i]=0;}else G.lost[i]++;if(best)SAVE.best[i]=s;save();
  $("hud").classList.remove("on");$("touch").classList.remove("on");document.body.classList.remove("play");$("call").replaceChildren();$("pops").replaceChildren();
  const champ=win&&i===LEVELS.length-1,R=$("result");R.hidden=false;R.className=win?"win":"lose";
  $("verdict").textContent=champ?"Champion":win?"You win":out?"Wiped out":"You lose";
  $("why").textContent=champ?"You beat "+LV.rival+" on the monster and took the tour.":win?"You beat "+LV.rival+" by "+fmt(s-G.rival)+"."+(i+1<LEVELS.length&&SAVE.open===i+2?" "+LEVELS[i+1].name+" is open.":""):out?"Three boards gone. "+LV.rival+" takes the heat.":LV.rival+" beat you by "+fmt(G.rival-s)+".";
  $("stars").textContent="★".repeat(stars)+"☆".repeat(3-stars);
  const mx=Math.max(s,G.rival,1);$("ys").textContent=fmt(s);$("os").textContent=fmt(G.rival);$("on").textContent=LV.rival;$("yb").style.transform=`scaleX(${Math.max(.02,s/mx)})`;$("ob").style.transform=`scaleX(${Math.max(.02,G.rival/mx)})`;
  $("facts").textContent=[(best?"New best":"Best "+fmt(SAVE.best[i])),G.trick?"Best move "+G.trick+" "+fmt(G.trickPts):"",G.tubes?"Longest barrel "+G.longTube.toFixed(1)+" s":"No barrels","Top speed "+Math.round(G.top*2.237)+" mph",G.floats+" floats"].filter(Boolean).join("  ·  ");
  $("ease").textContent=!win&&G.lost[i]<=5?LV.rival+" eases off a little next time: beat "+fmt(goalOf(i))+".":"";
  const nx=$("next");nx.textContent=win&&!champ?"Next: "+LEVELS[i+1].name:win?"Surf it again":"Try again";nx.onclick=()=>{if(win&&!champ)setLevel(i+1);start();};
  sting(win?1:-1);demo();setTimeout(()=>nx.focus({preventScroll:true}),700);}
$("back").onclick=()=>{$("result").hidden=true;$("menu").hidden=false;setLevel(Math.min(G.level,SAVE.open-1));demo();cards();};

/* ---------- input ---------- */
const MAP={ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",Space:"jump",ShiftLeft:"flow",ShiftRight:"flow"};
addEventListener("keydown",e=>{const k=MAP[e.code];if(!G.playing){if(e.code==="Enter"&&!$("go").disabled&&!$("menu").hidden&&document.activeElement.tagName!=="BUTTON"){e.preventDefault();start();}return;}if(k){K[k]=true;e.preventDefault();}});
addEventListener("keyup",e=>{if(MAP[e.code])K[MAP[e.code]]=false;});
addEventListener("blur",()=>{for(const k in K)K[k]=false;});
$("go").onclick=e=>{e.currentTarget.blur();start();};
for(const[id,k]of[["tj","jump"],["tb","flow"]]){const b=$(id);b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);K[k]=true;});for(const v of["pointerup","pointercancel"])b.addEventListener(v,()=>K[k]=false);}
{const t=$("touch"),nub=$("nub");let id=null,ox=0,oy=0;t.style.touchAction="none";
 t.addEventListener("pointerdown",e=>{if(id!==null)return;id=e.pointerId;ox=e.clientX;oy=e.clientY;nub.style.display="block";nub.style.left=ox+"px";nub.style.top=oy+"px";});
 t.addEventListener("pointermove",e=>{if(e.pointerId!==id)return;const dz=v=>Math.abs(v)<.18?0:clamp(v,-1,1);stick.x=dz((e.clientX-ox)/52);stick.y=dz(-(e.clientY-oy)/52);nub.style.left=clamp(e.clientX,ox-52,ox+52)+"px";nub.style.top=clamp(e.clientY,oy-52,oy+52)+"px";});
 for(const v of["pointerup","pointercancel"])t.addEventListener(v,e=>{if(e.pointerId===id){id=null;stick.x=stick.y=0;nub.style.display="none";}});}

/* ---------- sound: everything is shaped noise ---------- */
let ac,master,sea,wind,buf,white,muted=false;
function audio(){try{if(ac){ac.resume();return;}ac=new AudioContext();master=ac.createGain();master.gain.value=muted?0:.8;master.connect(ac.destination);
  buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);const d=buf.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.03*w)/1.02;d[i]=l*2.6+w*.06;}
  white=ac.createBuffer(1,ac.sampleRate*1.2,ac.sampleRate);{const w=white.getChannelData(0);for(let i=0;i<w.length;i++)w[i]=Math.random()*2-1;}
  const mk=t=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.loop=true;f.type=t;g.gain.value=0;s.connect(f).connect(g).connect(master);s.start();return{f:f.frequency,g:g.gain,s};};
  sea=mk("lowpass");wind=mk("bandpass");}catch(e){ac=null;}}
function hit(freq,dur,vol,type){if(!ac||muted)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=buf;f.type=type;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(freq*(type==="lowpass"?.15:3),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(master);s.start(t,Math.random()*2,dur);}
const note=(f,t,d,v,type="triangle",f2)=>{if(!ac||muted)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.02);};
const chime=n=>{if(ac)[0,1].forEach(i=>note([659,784,880,1047,1319][n%5]*(i+1),ac.currentTime+i*.05,.35,.10,"sine"));};
const sting=k=>{if(!ac)return;const t=ac.currentTime;(k>0?[392,494,587,784,988]:k<0?[330,294,262,196]:[196,147]).forEach((f,i)=>{note(f,t+i*(k>0?.11:.20),k>0?.7:.9,.16);note(f/2,t+i*(k>0?.11:.20),.9,.12,"sawtooth");});};
const rumble=()=>hit(260,2.6,2.2,"lowpass");
/* a drum line that fills in as things get dangerous */
let beatT=0,beatN=0;
function music(){if(!ac||muted||!G.playing)return;const now=ac.currentTime,sp=60/(116+G.level*5)/4;if(beatT<now)beatT=now+.05;const hot=G.danger>.25||G.set>0||G.left<15;
  while(beatT<now+.14){const n=beatN++%32,q=n%16,t=beatT,root=[55,55,65.4,49][(beatN>>5)%4];
    if([0,6,10].includes(q)||hot&&q===13)note(120,t,.28,.5,"sine",38);
    if(q===4||q===12){hitAt(1900,.12,.26,"bandpass",t);note(210,t,.09,.12,"triangle",120);}
    if(q%2===0||hot)hitAt(7500,.035,q%4===2?.13:.06,"highpass",t);
    if([0,3,6,8,11,14].includes(q))note(root*(q===11?1.5:q===14?2:1),t,.2,hot?.17:.11,"sawtooth");
    if(hot&&q%4===2)note(root*[8,9.5,12,9.5][(n>>2)%4],t,.16,.035,"square");
    beatT+=sp;}}
function hitAt(freq,dur,vol,type,t){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=white;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(master);s.start(t,Math.random(),dur+.02);}
const thump=v=>hit(1400,.9,v*1.6,"lowpass"),whoosh=()=>hit(500,.8,1.1,"bandpass");
$("snd").onclick=e=>{e.currentTarget.blur();muted=!muted;e.currentTarget.textContent=muted?"Sound off":"Sound on";if(master)master.gain.value=muted?0:.8;};
function mixSound(){if(!ac)return;music();const t=ac.currentTime,c=curlAt(P.x),tb=G.tube>0?1:0;sea.f.setTargetAtTime(P.air?420:lerp(900,2600,c)*(tb?.28:1),t,.12);sea.g.setTargetAtTime((G.playing?.55:.3)*(P.air?.5:1)+c*.4+G.danger*.9,t,.15);wind.f.setTargetAtTime(500+P.s*45,t,.1);wind.g.setTargetAtTime(clamp(P.s/40,.1,1)*(P.air?1.1:.5)*(G.playing?1:.3)+Math.abs(P.lean)*.35,t,.1);}

/* ---------- loop ---------- */
let hidden=false;addEventListener('visibilitychange',()=>{hidden=document.hidden;if(ac)hidden?ac.suspend():ac.resume();});
function tick(dt){G.slow=HEAT?1:lerp(G.slow,P.air&&P.airT>.35&&Math.abs(P.vy)<5.5&&P.peak>6?.55:1,1-Math.exp(-dt*7));const d=dt*G.slow;step(d);riderFrame(d);poseRider(d);moveTrail(d);waveSpray(d);moveSpray(d);moveCamera(d);}
let last=0,frames=0,acc=0;
function frame(t){const raw=(t-last)/1000||.016,dt=clamp(raw,.004,.04);last=t;if(HEAT){for(let left=Math.min(raw,.3);left>.001;left-=.034)tick(Math.min(.034,left));heatSend();}else tick(dt);{const g=gpuBegin();render(dt*G.slow);gpuEnd(g);}hud(dt);mixSound();
  tune(raw);
  requestAnimationFrame(frame);}
async function loadArt(){
  const tot=FILES.reduce((a,f)=>a+f[2],0);let got=0;const show=()=>$("go").textContent="Loading "+Math.min(99,Math.round(got/tot*100))+"%";show();
  await Promise.all(FILES.map(async([name,unit,size])=>{const r=await fetch("assets/"+name+".webp?v=1");if(!r.ok)throw new Error(name+" "+r.status);const b=await r.blob(),opt={premultiplyAlpha:"none",colorSpaceConversion:"none"},big=/land|sky/.test(name)&&(MAXT<8192||matchMedia("(hover:none)").matches);let i=await createImageBitmap(b,opt);if(big){const s=await createImageBitmap(i,{...opt,resizeWidth:4096,resizeHeight:Math.round(i.height*4096/i.width),resizeQuality:"high"});i.close();i=s;}got+=size;show();
    imgTex[name]=imageTex(unit,i,/land|sky|spray/.test(name));imgTex[name].size=[i.width,i.height];i.close();}));
  const[w,h]=imgTex.sky.size;bindT(2,skyT);gl.texStorage2D(gl.TEXTURE_2D,8,gl.RGBA8,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,skyF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,skyT,0);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.useProgram(joinP);gl.uniform1i(joinP.u("uA"),12);gl.uniform1i(joinP.u("uB"),13);gl.bindVertexArray(emptyVao);bindT(2,null);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);bindT(2,skyT);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteTexture(imgTex.sky);gl.deleteTexture(imgTex.sky_a);
  $("go").disabled=false;$("go").textContent="Paddle out";cards();if(ROOM)roomReady();
}
setLevel(Math.min(SAVE.open,LEVELS.length)-1);landmarks();P.x=-60;P.ha=0;W0.brk=-200;respawn();P.safe=0;RV.x=P.x+30;riderFrame(1);poseRider(1);moveCamera(.016,true);for(let i=0;i<150;i++)tick(1/60);
window.__g={tick,render,hud,setMode,info:()=>({OW,OH,VW,VH,q,outK,mode,gpuMs}),setLevel,demo,cards,W0,LEVELS,RV,world,get OB(){return OB},cam:(c,l)=>{cam=c;look=l;roll=0;},start,finish,P,G,K,curlAt,waveH,secC,secW,ampAt,snap:()=>{moveCamera(.016,true);prevVP=null;},set q(v){q=v;}};
loadArt().then(()=>requestAnimationFrame(frame)).catch(e=>{console.error(e);$("go").textContent="Couldn't load the art. Refresh to retry.";});
