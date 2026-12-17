import {output} from './audio-mix'
import {headers} from './session'
import {identity,relay,videoRelay} from './relay'
import {useEffect,useRef,useState} from 'react'
import {Mic,MicOff,PhoneOff} from 'lucide-react'
export async function post(code:string,type:string,fields:any){
 const res=await fetch('/api',{method:'POST',headers:headers(),body:JSON.stringify({id:localStorage.riverId,code,type,...fields}),signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error('Connection interrupted')
 const data:any=await res.json()
 if(data.error)throw Error(data.error)
 return data
}
export function Voice({g}:{g:any}){
 const [session,set]=useState(''),[muted,mute]=useState(false),[msg,M]=useState(''),[count,C]=useState(0),[busy,B]=useState(false)
 const pair=useRef<any>(null),[relayed,via]=useState(0)
 const stream=useRef<MediaStream|null>(null),peers=useRef(new Map<string,any>()),current=useRef(''),audio=useRef<AudioContext|null>(null)
 const [frames,frame]=useState({})
 const camera=useRef<MediaStream|null>(null),[cam,show]=useState(false)
 function publish(media:MediaStream|null){
 camera.current?.getTracks().forEach(t=>t.stop());camera.current=media;show(!!media)
 for(const x of peers.current.values())x.sender?.replaceTrack(media?.getVideoTracks()[0]||null).catch(()=>M('Camera unavailable'))
 }
 async function toggleVideo(){
 if(camera.current)return publish(null)
 B(true)
 try{
 const media=await navigator.mediaDevices.getUserMedia({video:{width:320,height:240,frameRate:12}})
 if(current.current!==session){media.getTracks().forEach(t=>t.stop());return}
 media.getVideoTracks()[0].onended=()=>publish(null)
 publish(media)
 }catch{M('Check camera access.')}finally{B(false)}
 }
 const game=useRef(g);game.current=g
 function drop(id:string){
  const x=peers.current.get(id);if(!x)return
  peers.current.delete(id);x.pc.close();x.src?.disconnect();x.el?.pause()
 }
 function stop(){
  publish(null);const old=current.current;current.current=''
  stream.current?.getTracks().forEach(t=>t.stop());stream.current=null
  for(const id of peers.current.keys())drop(id)
  audio.current?.close().catch(()=>{});audio.current=null
  if(old)post(g.code,'voice',{session:old,stop:true}).catch(()=>{})
  set('');via(0);C(0);M('');mute(false)
 }
 useEffect(()=>{window.addEventListener('pagehide',stop);return()=>{window.removeEventListener('pagehide',stop);stop()}},[])
 async function start(){
  M('');B(true)
  const key=crypto.randomUUID();current.current=key
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error('Voice requires a browser with microphone access.')
   const ctx=audio.current=new AudioContext();await ctx.resume()
   const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
   if(current.current!==key){input.getTracks().forEach(t=>t.stop());return}
   stream.current=input;pair.current=await identity()
   input.getAudioTracks()[0].onended=stop
   await post(g.code,'voice',{session:key,pub:pair.current.pub,muted:false})
   if(current.current===key)set(key)
  }catch(e:any){stop();M(e.name==='NotAllowedError'?'Allow microphone access to join voice.':'Could not start voice. Check your microphone and retry.')}
  finally{B(false)}
 }
 useEffect(()=>{
  if(!session)return
  stream.current?.getAudioTracks().forEach(t=>t.enabled=!muted)
  const beat=()=>post(g.code,'voice',{session,pub:pair.current.pub,muted,camera:cam}).then(()=>M('')).catch(()=>M('Reconnecting voice…'))
  beat();const t=setInterval(beat,5500);return()=>clearInterval(t)
 },[session,muted,cam])
 useEffect(()=>{
  if(!session)return
  const seen=new Set<string>()
  const stopVideo=videoRelay(session,pair.current.secret,()=>camera.current,()=>game.current.ps.filter((p,i)=>i!==game.current.me&&p.voice?.pub&&peers.current.get(p.voice.session)?.pc.connectionState!=='connected').map(p=>p.voice),data=>post(g.code,'video',data),frame)
  const stopRelay=relay(audio.current!,stream.current!,session,pair.current.secret,
    ()=>game.current.ps.filter((p:any,i:number)=>i!==game.current.me&&p.voice&&peers.current.get(p.voice.session)?.pc.connectionState!=='connected').map((p:any)=>p.voice),
    data=>post(g.code,'audio',data),via)
  async function connect(target:string,offer?:any){
   drop(target)
   const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]})
   const key=offer?.key||crypto.randomUUID()
   const x:any={pc,key,born:Date.now()};peers.current.set(target,x)
   const valid=()=>current.current===session&&peers.current.get(target)===x
   pc.ontrack=e=>{
     if(!valid()||!audio.current)return
     const media=new MediaStream([e.track])
     if(e.track.kind==='video'){x.video=media;return}
     x.el=new Audio();x.el.muted=true;x.el.srcObject=media;x.el.play().catch(()=>{})
     x.src=audio.current.createMediaStreamSource(media);x.src.connect(output(audio.current,'voice'))
   }
   try{
    const input=stream.current!
    pc.addTrack(input.getAudioTracks()[0],input)
    if(offer)await pc.setRemoteDescription({type:'offer',sdp:offer.sdp})
    const channel=offer?pc.getTransceivers().find(t=>t.receiver.track.kind==='video'):pc.addTransceiver('video',{direction:'sendrecv'})
    if(channel){
     channel.direction='sendrecv'
     x.sender=channel.sender
     if(camera.current)await x.sender.replaceTrack(camera.current.getVideoTracks()[0])
    }
    await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer())
    if(pc.iceGatheringState!=='complete')await new Promise<void>(done=>{
     const t=setTimeout(done,2500)
     pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);done()}}
    })
    if(valid())await post(g.code,'signal',{target,session,key,kind:offer?'answer':'offer',sdp:pc.localDescription!.sdp})
   }catch{if(valid())x.failed=true}
  }
  function sync(){
   const state=game.current
   const ids:string[]=state.ps.filter((p:any,i:number)=>i!==state.me&&p.voice).map((p:any)=>p.voice.session)
   for(const id of peers.current.keys())if(!ids.includes(id))drop(id)
   for(const id of ids){
     const x=peers.current.get(id)
     if(session<id&&(!x||((x.failed||x.pc.connectionState==='failed')&&Date.now()-x.born>5000)||(x.pc.connectionState!=='connected'&&Date.now()-x.born>17500)))void connect(id)
   }
   for(const s of state.signals||[]){
     if(s.to!==session||seen.has(s.key)||!ids.includes(s.from))continue
     seen.add(s.key)
     if(s.kind==='offer'&&session>s.from)void connect(s.from,s)
     if(s.kind==='answer'){
      const x=peers.current.get(s.from)
      if(x?.key===s.key)x.pc.setRemoteDescription({type:'answer',sdp:s.sdp}).catch(()=>x.failed=true)
     }
   }
   C([...peers.current.values()].filter(x=>x.pc.connectionState==='connected').length)
  }
  sync();const timer=setInterval(sync,750)
  return()=>{clearInterval(timer);stopRelay();stopVideo()}
 },[session])
 const others=g.ps.filter((p:any,i:number)=>i!==g.me&&p.voice).length
 return <div className="audioBar">{!session?<button aria-label={busy?'Joining voice':'Join voice'} disabled={busy} onClick={start}><Mic/>{busy?'Joining…':'Join voice'}</button>:<>
 <button aria-label={muted?'Unmute':'Mute'} onClick={()=>{audio.current?.resume();mute(!muted)}}>{muted?<MicOff/>:<Mic/>}{muted?'Unmute':'Mute'}</button>
 <span>{!others?'Waiting for friends':relayed&&count<others?'Voice relay':count===others?count+' connected':count+'/'+others+' connected · Retrying'}</span>
 <button aria-label="Toggle camera" disabled={busy} onClick={toggleVideo}>{cam?'Camera off':'📷 Camera'}</button>
 <div className="videoN">{g.ps.map((p,i)=>{
 const media=i===g.me?camera.current:p.voice?.camera&&peers.current.get(p.voice.session)?.video
 const jpeg=i!==g.me&&p.voice?.camera&&frames[p.voice.session]
 if(jpeg)return <div key={p.name}><img alt={p.name} src={jpeg}/>{p.name} · relay</div>
 return media&&<div key={p.name}><video autoPlay muted playsInline ref={el=>{if(el&&el.srcObject!==media)el.srcObject=media}}/>{p.name}</div>
 })}</div>
 <button title="Leave voice"  aria-label="Leave voice" onClick={stop}><PhoneOff/></button></>}{msg&&<span role="alert">{msg}</span>}</div>
}
