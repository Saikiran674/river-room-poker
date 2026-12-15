export const throws=['🍅','🥚','💐','😘','🍻','🤣']
export const faces=['👨🏽','👩🏽','🧑🏽','👨🏻‍🦱','👩🏾‍🦱','🧑🏻‍🦰','🧔🏾','👩🏼','🧑🏿','🤠','😎','🦊','👨🏽‍🚀','👩🏽‍🚀','🥷','🧙‍♀️','🦁','🐼','🐯','🐸','🐵','🐲','🦄','🤖']
export const palette=['#edb35e','#70c5f3','#f290aa','#a792fa','#68d7af','#ff895e','#ffc4b4','#59e0e8','#ffe664','#db8cff','#bded73','#ff647e']
export const sounds=['Fanfare','Chimes','Arcade','Silent']
function ok(x,msg='Action unavailable'){if(!x)throw Error(msg)}
export function profile(a){
 return {face:faces.includes(a.face)?a.face:faces[a.gender==='Male'?0:a.gender==='Female'?1:2],color:palette.includes(a.color)?a.color:palette[0]}
}
export const idle=p=>!!p.ping&&Date.now()-p.ping>60000
export function social(g,p,a){
 const now=Date.now()
 if(a.type==='chat'){
  const text=typeof a.text==='string'?a.text.trim().slice(0,280):''
  ok(text&&now-(p.chatAt||0)>=450,'Wait a moment before sending another message.')
  p.chatAt=now
  g.chat=[...(g.chat||[]),{key:crypto.randomUUID(),at:now,text,name:p.name,face:p.face,color:p.color}].slice(-60)
 }else if(a.type==='throw'){
  const q=g.ps.find(q=>!q.left&&q.name===a.target)
  ok(q&&q!==p&&throws.includes(a.emoji)&&now-(p.toss?.at||0)>1500,'Pick another player or wait a moment.')
  p.toss={emoji:a.emoji,target:q.name,at:now}
 }else if(a.type==='profile'){
  Object.assign(p,profile(a))
 }else if(a.type==='voice'){
  ok(typeof a.session==='string'&&/^[a-f0-9-]{36}$/.test(a.session))
  ok(!g.ps.some(q=>q!==p&&q.voice?.session===a.session))
  if(a.stop){if(p.voice?.session===a.session)delete p.voice}
  else p.voice={session:a.session,pub:typeof a.pub==='string'&&a.pub.length===88?a.pub:undefined,camera:!!a.camera,muted:!!a.muted,at:now}
  g.signals=(g.signals||[]).filter(s=>s.at>now-25000&&(!a.stop||(s.to!==a.session&&s.from!==a.session)))
 }else if(a.type==='signal'){
  const q=g.ps.find(q=>!q.left&&q.voice?.session===a.target)
  ok(q&&q!==p&&p.voice?.session===a.session&&typeof a.sdp==='string'&&a.sdp.length<14000&&['offer','answer'].includes(a.kind)&&typeof a.key==='string'&&a.key.length<50)
  g.signals=(g.signals||[]).filter(s=>s.at>now-25000&&!(s.from===a.session&&s.to===a.target))
  g.signals.push({from:a.session,to:a.target,at:now,sdp:a.sdp,kind:a.kind,key:a.key})
 }else if(a.type==='pause'||a.type==='resume'){
  ok(p.id===g.host&&g.turn>=0,'Only the host can pause a hand.')
  if(a.type==='pause'&&!g.paused){g.paused=true;g.remaining=Math.max(0,g.until-now)}
  if(a.type==='resume'&&g.paused){g.paused=false;g.until=now+g.remaining}
 }else if(a.type==='sit'){
  p.away=!p.away;p.ready=false
 }else return false
 return true
}
export function bestFive(cards,score){
 let best=-1,chosen=[]
 for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
  const five=cards.filter((_,k)=>k!==i&&k!==j)
  const s=score(five)
  if(s>best){chosen=five;best=s}
 }
 return chosen
}
