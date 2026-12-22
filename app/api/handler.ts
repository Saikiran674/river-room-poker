import {seatBots,playBot,prepareSolo} from '../live.mjs'
import {advanceClock} from '../night/room.mjs'
import {room,move,view} from '../game.mjs'
async function hash(code:string,pin:string){
 const bytes=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',bytes.encode(String(pin).slice(0,64)),'PBKDF2',false,['deriveBits'])
 const digest=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes.encode(code),iterations:80000},key,256)
 return Array.from(new Uint8Array(digest)).join('.')
}
export async function handleRequest(req:Request,db:any,comment?:((db:any,code:string,g:any)=>Promise<void>) & {content?:(db:any,code:string,g:any)=>Promise<void>},member?:any){
 const reply=(x:any)=>Response.json(x,{headers:{'Cache-Control':'private, no-store'}})
 try{
 const a:any=await req.json(),id=member?'member:'+member.uid:a.id
 if(member&&['create','join','profile'].includes(a.type))Object.assign(a,{name:member.handle,gender:member.gender,face:member.avatar,color:member.color})
 if(!member&&(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)))return reply({error:'Invalid session'})
 if(a.type==="create") await db.prepare("CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER DEFAULT 0, updated INTEGER)").run()
 if(a.type==='create'){
 const code=Array.from(crypto.getRandomValues(new Uint8Array(7)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')
 if(a.blind!==undefined&&(!Number.isInteger(a.blind)||a.blind<1||a.blind>100))return reply({error:'Choose a small blind from 1 to 100.'})
 const start=a.start??1000,seconds=a.seconds??60
 if(!Number.isInteger(start)||start<100||start>10000||start<2*(a.blind??5)||![15,30,45,60,90,120].includes(seconds))return reply({error:'Choose 100 to 10,000 chips, at least the big blind, and a valid timer.'})
 const banter=a.mode&&a.mode!=='poker'&&comment&&["Friendly","Savage","No Mercy"].includes(a.banter)?a.banter:null
 const g={...room(a),solo:a.solo===true,difficulty:['Easy','Medium','Hard'].includes(a.difficulty)?a.difficulty:'Medium',pinHash:a.pin?await hash(code,a.pin):undefined,banter,start,seconds,blind:a.blind??5};move(g,id,{...a,type:'join'})
 if(member)g.ps[0].flair=member.cosmetics?.flair||'none'
 if(g.solo)seatBots(g)
 await db.prepare("INSERT INTO rooms(code,data,updated) VALUES(?,?,?)").bind(code,JSON.stringify(g),Date.now()).run()
 if(comment?.content)void comment.content(db,code,g)
 return reply({...view(g,id),code})
 }
 const code=a.code
 for(let retry=0;retry<12;retry++){
 const row=await db.prepare("SELECT data,rev FROM rooms WHERE code=?").bind(code).first()
 if(!row)return reply({error:'Table not found. Check the code.'})
 const g=JSON.parse(row.data)
 if(g.solo&&g.ps[0]?.id!==id)return reply({error:'This is a solo practice room.'})

 const clearedProposal=!!g.proposal;delete g.proposal
 if(a.type==='night'&&['propose','vote','cancel'].includes(a.op))return reply({error:'Choose a game from the home screen to start a new room.'})
 if(g.language && g.language!=='English')delete g.previousLines
 delete g.language;delete g.liveBanter;delete g.quip;delete g.quipMemory
 if(a.type==='join'&&g.pinHash&&!g.ps.some((q:any)=>q.id===id&&!q.left)&&(!a.pin||await hash(code,a.pin)!==g.pinHash))return reply({error:'Enter the room password.'})
 const prior=g.award||g.round?.commentary
 if(prior?.pendingAI&&Date.now()-prior.at>9000)delete prior.pendingAI
 const hadAward=!!g.award||!!g.round?.commentary
 if(a.type==='audio'||a.type==='video'){
   const video=a.type==='video'
   const speaker=g.ps.find((q:any)=>!q.left&&q.id===id)
   const now=Date.now()
   if(!speaker?.voice||speaker.voice.session!==a.session||now-speaker.voice.at>18000||!Number.isSafeInteger(a.seq)||a.seq<1)return reply({error:'Voice session expired'})
   const frames:Record<string,string>={}
   for(const q of g.ps){
     const target=q.voice?.session
     if(!target||q.left||q===speaker||(video?!speaker.voice.camera:speaker.voice.muted))continue
     const part=a.frames?.[target]
     if(typeof part==='string'&&part.length<=(video?12800:4100))frames[target]=part
   }
   if(Object.keys(frames).length)await db.prepare("INSERT OR REPLACE INTO voice_frames(room,sender,slot,seq,at,body) VALUES(?,?,?,?,?,?)").bind(code,a.session,video?10:a.seq%10,a.seq,now,JSON.stringify(frames)).run()
   const result=await db.prepare("SELECT sender,seq,body FROM voice_frames WHERE room=? AND sender<>? AND at>? AND "+(video?'slot=10':'slot<10')+" ORDER BY seq").bind(code,a.session,now-1800).all()
   return reply({frames:result.results.filter((f:any)=>f.seq>(a.cursor?.[f.sender]||0)&&g.ps.some((q:any)=>q.voice?.session===f.sender&&!q.left)).map((f:any)=>({...f,body:JSON.parse(f.body)[a.session]})).filter((f:any)=>!!f.body)})
 }
 if(a.type==='voice'&&g.ps.some((p:any)=>p.id===id&&!p.left)){
   await db.prepare('CREATE TABLE IF NOT EXISTS voice_frames (room TEXT, sender TEXT, slot INTEGER, seq INTEGER, at INTEGER, body TEXT, PRIMARY KEY(room,sender,slot))').run()
   if(a.stop&&g.ps.some((q:any)=>q.id===id&&q.voice?.session===a.session))await db.prepare('DELETE FROM voice_frames WHERE room=? AND sender=?').bind(code,a.session).run()
   else await db.prepare('DELETE FROM voice_frames WHERE room=? AND at<?').bind(code,Date.now()-3000).run()
 }
 let expired=!g.paused&&g.turn>=0&&Date.now()>g.until
 if(expired){const p=g.ps[g.turn];move(g,p.id,{type:p.bet===g.price?'call':'fold',seq:g.seq})}
 if(!expired&&g.ps.some((q:any)=>q.id===id&&!q.left))expired=advanceClock(g)
 const previousMode=g.mode
 if(!expired&&a.type!=='poll')move(g,id,a)
 if(member){const player=g.ps.find(p=>p.id===id);if(player)player.flair=member.cosmetics?.flair||'none'}
 if(g.solo&&previousMode!==g.mode)seatBots(g)
 if(g.solo){
   if(!expired&&a.type==='poll')expired=playBot(g)
   if(expired||a.type!=='poll')prepareSolo(g,a)
 }
 const reviewing=g.ps.find((p:any)=>p.id===id&&!p.left)
 const heartbeat=reviewing&&Date.now()-(reviewing.ping||0)>15000
 if(heartbeat){
   reviewing.seen=reviewing.ping=Date.now()
   const owner=g.ps.find((p:any)=>p.id===g.host&&!p.left)
   if(!owner||Date.now()-(owner.ping||0)>60000)g.host=id
 }
 if(expired||heartbeat||clearedProposal||a.type!=='poll'){
 const announce=g.mode!=='poker'&&g.round&&comment&&g.banter&&!hadAward&&(g.award||g.round?.commentary)
 if(announce)announce.pendingAI=true
 const result=await db.prepare("UPDATE rooms SET data=?,updated=?,rev=rev+1 WHERE code=? AND rev=?").bind(JSON.stringify(g),Date.now(),code,row.rev).run()
 if(!result.meta.changes)continue
 if(comment?.content)void comment.content(db,code,g)
 if(announce&&comment)void comment(db,code,g).catch(()=>console.warn('Commentary update failed'))
 if(expired&&a.type!=='poll')continue
 }
 if(['react','voice','signal','chat','throw'].includes(a.type))return reply({ok:true})
 return reply(a.type==='leave'?{left:true}:{...view(g,id),code})
 }
 return reply({error:'Table busy. Try again.'})
 }catch(e:any){return reply({error:e.message?.includes('D1')?'Table unavailable. Please retry.':e.message})}
}
