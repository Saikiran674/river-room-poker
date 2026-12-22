"use strict";
/* Room heats. The page around the game (app/night/Surf.tsx) passes heats, friends' poses and scores in with
   postMessage and takes this surfer's pose and score back. Everyone's sea matches because the swell, the broken
   section, the sets and the islands depend only on the heat's seed and clock. Floats and sharks are personal. */
const TINTS=["#ff7a5c","#5aa2ff","#4fe08a","#ffd24a","#c58cff","#ffffff"];
const tell=m=>parent.postMessage({bigwave:1,...m},location.origin);
const heatAge=()=>(performance.now()-HEAT.t0)/1000;
/* the whitewater sweeps back and forth along the wave, starting out at one end */
const breakAt=t=>{const a=Math.max(0,t-50);return HEAT.side*(270*Math.cos(a*.052)+115*Math.cos(a*.083));};
const r3=v=>Math.round(v*1000)/1000;
function heatClock(dt){const want=50+heatAge(),d=want-T;T=Math.abs(d)>.6?want:T+d*Math.min(1,dt*3);}
function heatSet(){const a=heatAge()-20,k=a<0?-1:a%30;const was=G.set;G.set=k>=0&&k<11?11-k:0;if(G.set>0&&was<=0&&G.playing){call("Monster set","Bigger wave. Double points.");rumble();}}
function heatHold(){
  const a=heatAge();
  if(G.spec){const l=HEAT.friends.filter(f=>f.on).sort((x,y)=>y.score-x.score)[0];if(!l)return false;
    P.vx=lerp(P.vx,l.vx,.12);P.vz=lerp(P.vz,l.vz,.12);if(Math.hypot(l.x-P.x,l.z-P.z)>60){P.x=l.x;P.z=l.z;}Object.assign(P,{x:l.x,y:l.y,z:l.z,a:Math.atan2(l.f[2],l.f[0]),s:Math.hypot(l.vx,l.vz),air:false,wipe:0,lean:0});HEAT.watch=l.name;return true;}
  if(G.playing&&a<0){G.left=HEAT.seconds;P.y=waveH(P.x,P.z);P.vx=P.vz=0;P.safe=3;const n=Math.ceil(-a);if(n<=3&&n!==HEAT.n){HEAT.n=n;call(String(n));if(ac)note(440,ac.currentTime,.18,.18,"triangle");}return true;}
  if(G.playing&&HEAT.n>0){HEAT.n=0;call("Go","Highest score wins");if(ac)note(880,ac.currentTime,.4,.2,"triangle");}
  return false;
}
function heatRespawn(){
  const R=RS();if(HEAT.first){HEAT.first=0;Object.assign(P,{x:(HEAT.seat-(HEAT.names.length-1)/2)*10,z:92*R,a:-Math.PI/2,s:20});}
  else if(Math.abs(P.z)<130){let D=sgn(P.x-W0.brk),x=W0.brk+D*(HW+75);if(Math.abs(x)>520){D=-D;x=W0.brk+D*(HW+75);}for(let i=0;i<8&&curlAt(x)>.02;i++)x+=D*12;Object.assign(P,{x,z:24*R,a:D>0?-.1:Math.PI+.1,s:21});}
  Object.assign(P,{air:false,wipe:0,yaw:0,pit:0,vyS:0,lean:0,safe:3});P.y=waveH(P.x,P.z);trail=[];for(const o of OB)if(o.k==="fin")o.dead=1;
}
function friends(){
  const at=T-.2;
  for(const f of HEAT.friends){const b=f.buf,l=b[b.length-1];f.on=!!l&&T-l[0]<3&&!(l[10]&4);if(!f.on)continue;
    while(b.length>2&&b[1][0]<=at)b.shift();const p=b[0],n=b[1]||p,gap=n[0]-p[0],k=gap>0?clamp((at-p[0])/gap,0,1.6):0,m=i=>p[i]+(n[i]-p[i])*k;
    f.x=m(1);f.y=m(2);f.z=m(3);if(gap>0){f.vx=(n[1]-p[1])/gap;f.vz=(n[3]-p[3])/gap;}
    f.f=norm([m(4),m(5),m(6)]);f.u=[m(7),m(8),m(9)];f.u=norm(sub(f.u,mul(f.f,dot(f.u,f.f))));f.r=cross(f.f,f.u);
    if(!(l[10]&1)){f.y=Math.max(f.y,waveH(f.x,f.z)-(l[10]&2?1:.1));if(Math.random()<.8&&Math.hypot(f.vx,f.vz)>6)spawn(f.x-f.f[0],f.y+.15,f.z-f.f[2],f.f[0]*6+rnd(2),2+Math.random()*4,f.f[2]*6+rnd(3),.25+Math.random()*.4,.7,.5,0,1.8);}
  }
}
function heatSend(){
  if(!HEAT||HEAT.seat<0)return;const now=performance.now(),a=heatAge();
  if(!G.spec&&G.playing&&now-HEAT.posed>85){HEAT.posed=now;tell({k:"pose",d:[r3(T),r3(P.x),r3(P.y),r3(P.z),...RF.map(r3),...RU.map(r3),(P.air?1:0)|(P.wipe>0?2:0),Math.round(G.score),G.boards]});}
  if(G.playing&&a>1&&now-HEAT.told>2500){HEAT.told=now;report(false);}
}
const report=done=>tell({k:"ride",id:HEAT.id,v:{t:clamp(Math.floor(heatAge()*10),0,HEAT.seconds*10),score:Math.round(G.score),boards:Math.max(0,G.boards),done,best:(G.trick||"").slice(0,40)}});
function heatDone(){const out=G.boards<=0;G.score=Math.round(G.score);G.playing=false;G.danger=0;P.wipe=0;report(true);sting(out?-1:0);watch();}
function watch(){G.spec=true;G.playing=false;$("hud").classList.remove("on");$("touch").classList.remove("on");$("call").replaceChildren();}
function heatHud(){
  if(!HEAT.friends.length)HEAT.top="";
  if((HEAT.tick=(HEAT.tick||0)+1)%8)return;
  const all=[...HEAT.friends.map(f=>({n:f.name,s:f.score,b:f.boards,i:f.i,gone:f.left})),...(HEAT.seat>=0?[{n:"You",s:Math.round(G.score),b:G.boards,i:HEAT.seat,me:1}]:[])].sort((a,b)=>b.s-a.s),o=all.find(x=>!x.me);
  G.rival=o?o.s:0;HEAT.top=o?o.n:"";
  $("rank").replaceChildren(...all.map(x=>{const d=document.createElement("div"),n=document.createElement("span"),v=document.createElement("b");d.className=(x.me?"me":"")+(x.b<=0||x.gone?" out":"");d.style.setProperty("--t",TINTS[x.i]);n.textContent=x.n;v.textContent=x.s.toLocaleString();d.append(n,v);return d;}));
  const w=$("watch");w.hidden=!G.spec;if(G.spec)w.textContent=(HEAT.seat<0?"":"Your score is locked in. ")+(HEAT.friends.some(f=>f.on)?"Watching "+HEAT.watch:"Waiting for the heat to end");
}
function startHeat(d){
  if(HEAT&&HEAT.id===d.id){Object.assign(HEAT,{t0:performance.now()-d.age});return;}
  dropTags();const me=d.surfers[d.seat],over=d.seat<0||me.done;setLevel(d.stop);G.target=LV.target;
  HEAT={id:d.id,seed:d.seed,side:d.seed%2?1:-1,seconds:d.seconds,seat:d.seat,names:d.names,t0:performance.now()-d.age,first:1,n:9,posed:0,told:performance.now(),top:"",watch:"",
    friends:d.names.map((name,i)=>({name,i,buf:[],on:false,score:d.surfers[i].score,boards:d.surfers[i].boards,left:d.surfers[i].left,x:0,y:0,z:0,vx:0,vz:0,f:[1,0,0],u:[0,1,0],r:[0,0,1]})).filter(f=>f.i!==d.seat)};
  for(const f of HEAT.friends){f.tag=$("rmark").cloneNode(true);f.tag.removeAttribute("id");f.tag.className="ftag";f.tag.style.color=TINTS[f.i];$("hud").append(f.tag);}
  T=50+d.age/1000;W0.size=1;W0.brk=breakAt(T);for(const k in K)K[k]=false;stick.x=stick.y=0;
  Object.assign(G,{playing:!over,spec:over,left:d.seconds,score:me?me.score:0,shown:me?me.score:0,boards:me?me.boards:3,rival:0,rivalShown:0,mult:1,multT:0,tube:0,tubes:0,longTube:0,top:0,bigAir:0,trick:me?me.best:"",trickPts:0,floats:0,set:0,surge:0,danger:0});
  landmarks();spawnT=3;seaT=0;podT=6;P.flow=.5;respawn();boards();document.body.classList.add("play");document.body.classList.toggle("alone",!HEAT.friends.length);$("hud").classList.toggle("on",!over);$("stopname").textContent=LV.name;moveCamera(.016,true);prevVP=null;
  if(!over&&matchMedia("(hover:none)").matches)$("touch").classList.add("on");if(!over){call(LV.name,"Get ready");audio();}focus();cv.focus();
}
const dropTags=()=>document.querySelectorAll(".ftag").forEach(e=>e.remove());
function endHeat(stop){dropTags();HEAT=null;G.playing=G.spec=false;$("watch").hidden=true;$("rank").replaceChildren();$("hud").classList.remove("on");$("touch").classList.remove("on");$("call").replaceChildren();$("pops").replaceChildren();document.body.classList.remove("play");if(stop!==undefined&&(stop!==G.level||!roomReady.idle)){setLevel(stop);demo();}roomReady.idle=1;}
function roomReady(){document.body.classList.add("room");$("menu").hidden=true;
  addEventListener("message",e=>{if(e.origin!==location.origin||e.source!==parent||!e.data||!e.data.bigwave)return;const d=e.data;
    if(d.k==="heat"){roomReady.idle=0;startHeat(d);}
    else if(d.k==="idle")endHeat(d.stop);
    else if(d.k==="over"){if(HEAT)endHeat();}
    else if(d.k==="pose"&&HEAT){const f=HEAT.friends.find(f=>f.name===d.name);if(f&&Array.isArray(d.d)&&d.d.length===13){const l=f.buf[f.buf.length-1];if(!l||d.d[0]>l[0]){f.buf.push(d.d);if(f.buf.length>12)f.buf.shift();f.score=Math.max(f.score,d.d[11]);f.boards=d.d[12];}}}
    else if(d.k==="scores"&&HEAT)for(const f of HEAT.friends){const v=d.surfers[f.i];f.score=Math.max(f.score,v.score);f.boards=Math.min(f.boards,v.boards);f.left=v.left;}
    else if(d.k==="sound"){muted=!d.on;if(master)master.gain.value=muted?0:.8;}
  });
  for(const v of["pointerdown","keydown"])addEventListener(v,()=>{if(HEAT)audio();});
  tell({k:"ready"});}
