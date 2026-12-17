import {output} from './audio-mix'
// A short encrypted jitter buffer for peers without a working direct route.
const enc=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes))
const dec=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const curve={name:'ECDH',namedCurve:'P-256'}
export async function identity(){
 const keys=await crypto.subtle.generateKey(curve,false,['deriveKey'])
 return {secret:keys.privateKey,pub:enc(new Uint8Array(await crypto.subtle.exportKey('raw',keys.publicKey)))}
}
async function shared(secret:CryptoKey,pub:string){
 const peer=await crypto.subtle.importKey('raw',dec(pub),curve,false,[])
 return crypto.subtle.deriveKey({name:'ECDH',public:peer},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const size=3000,rate=12000
export function relay(ctx:AudioContext,input:MediaStream,session:string,secret:CryptoKey,roster:()=>any[],send:(a:any)=>Promise<any>,report:(n:number)=>void,played?:()=>void){
 const src=ctx.createMediaStreamSource(input),proc=ctx.createScriptProcessor(4096,1,1)
 const keys=new Map<string,Promise<CryptoKey>>(),cursor:any={},next:any={}
 const samples=new Uint8Array(size)
 let filled=0,seq=0,closed=false,running=false,phase=0,energy=0,hang=0
 const key=(v:any)=>{if(!keys.has(v.session))keys.set(v.session,shared(secret,v.pub));return keys.get(v.session)!}
 const started=Date.now()
 const missing=()=>Date.now()-started<6500?[]:roster().filter(v=>v.pub)
 let queue:Uint8Array<ArrayBuffer>[]=[]
 src.connect(proc);proc.connect(ctx.destination)
 proc.onaudioprocess=e=>{
  if(closed||!input.getAudioTracks()[0]?.enabled||!missing().length){filled=0;energy=0;queue=[];return}
  const values=e.inputBuffer.getChannelData(0)
  for(;phase<values.length;phase+=ctx.sampleRate/rate){
    const x=Math.min(1,Math.max(-1,values[Math.floor(phase)]))
    energy+=x*x
    samples[filled++]=128+Math.round(127*Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256))
    if(filled===size){
      if(energy/size>.000004)hang=3
      if(hang>0){queue.push(samples.slice());hang--;if(queue.length>3)queue.shift()}
      energy=0;filled=0
    }
  }
  phase-=values.length
 }
 async function tick(){
  const peers=missing()
  if(closed||running)return
  if(!peers.length){report(0);return}
  running=true
  try{
   const data=queue.shift(),frames:Record<string,string>={}
   if(data&&input.getAudioTracks()[0]?.enabled){
    await Promise.all(peers.map(async v=>{
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(v),data)
      frames[v.session]=enc(iv)+enc(new Uint8Array(cipher))
    }))
   }
   if(closed)return
   const res=await send({session,seq:++seq,frames,cursor})
   if(closed)return
   report(peers.length)
   for(const f of res.frames){
    const v=peers.find(v=>v.session===f.sender)
    if(!v||f.seq<=(cursor[f.sender]||0))continue
    cursor[f.sender]=f.seq
    try{
     const bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:dec(f.body.slice(0,16))},await key(v),dec(f.body.slice(16))))
     if(closed||!missing().some(p=>p.session===f.sender))continue
     const buffer=ctx.createBuffer(1,bytes.length,rate),out=buffer.getChannelData(0)
     bytes.forEach((b,i)=>{const u=(b-128)/127;out[i]=Math.sign(u)*(Math.pow(256,Math.abs(u))-1)/255})
     const dest=ctx.createBufferSource();dest.buffer=buffer;dest.connect(output(ctx,'voice'))
     const time=Math.max(ctx.currentTime+.045,next[f.sender]||0)
     if(time>ctx.currentTime+1)continue
     dest.start(time);next[f.sender]=time+buffer.duration
     if(played&&out.some(x=>Math.abs(x)>.01))played()
    }catch{}
   }
  }catch{report(0)}finally{running=false}
 }
 const timer=setInterval(tick,200)
 return ()=>{closed=true;clearInterval(timer);proc.onaudioprocess=null;src.disconnect();proc.disconnect();keys.clear()}
}

// Low-bandwidth encrypted thumbnails for peers without a direct video route.
// Never persist plaintext or send an image while the camera is disabled.
export function videoRelay(session:string,secret:CryptoKey,camera:()=>MediaStream|null,roster:()=>any[],send:(a:any)=>Promise<any>,render:(a:any)=>void){
 const keys=new Map(),cursor={},canvas=document.createElement('canvas'),video=document.createElement('video')
 const key=v=>{if(!keys.has(v.session))keys.set(v.session,shared(secret,v.pub));return keys.get(v.session)}
 canvas.width=192;canvas.height=144;video.muted=true;video.playsInline=true
 let closed=false,running=false,seq=0,latest={}
 const started=Date.now()
 async function tick(){
 if(running||closed||Date.now()-started<6500)return
 running=true
 try{
 const peers=roster(),input=camera(),frames={}
 if(video.srcObject!==input){video.srcObject=input;if(input)await video.play()}
 if(!peers.length||!input&&!peers.some(p=>p.camera)){
 if(Object.keys(latest).length)render(latest={})
 return
 }
 if(input&&video.readyState>=2){
 canvas.getContext('2d')!.drawImage(video,0,0,192,144)
 const bytes=dec(canvas.toDataURL('image/jpeg',.46).split(',')[1])
 if(bytes.length<9500)await Promise.allSettled(peers.map(async p=>{
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(p),bytes)
 frames[p.session]=enc(iv)+enc(new Uint8Array(cipher))
 }))
 }
 if(closed||camera()!==input)return
 const res=await send({session,frames,cursor,seq:++seq})
 const update={}
 for(const peer of peers.filter(p=>p.camera)){
 const id=peer.session,f=res.frames.find(f=>f.sender===id)
 if(!f){if(latest[id])update[id]=latest[id];continue}
 try{
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:dec(f.body.slice(0,16))},await key(peer),dec(f.body.slice(16)))
 cursor[id]=f.seq
 update[id]='data:image/jpeg;base64,'+enc(new Uint8Array(bytes))
 }catch{}
 }
 if(!closed)render(latest=update)
 }catch{}finally{running=false}
 }
 const timer=setInterval(tick,330)
 return ()=>{closed=true;clearInterval(timer);video.srcObject=null;render({});keys.clear()}
}
