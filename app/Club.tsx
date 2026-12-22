import {Scores} from './night/Hub'
import {useEffect,useRef,useState} from 'react'
import {faces,palette,throws} from './social.mjs'
import {post,Voice} from './Voice'
import {MessageCircle,Trophy,Settings,Send,Mic,MicOff,MoreHorizontal} from 'lucide-react'

export function Identity({prefs,update,entering=false,creating=false,registered=false}:{prefs:any,update:any,entering?:boolean,creating?:boolean,registered?:boolean}){
 const [pack,swap]=useState(faces.indexOf(prefs.face)>11?1:0)
 return <div className="identity">
 {entering&&<><label>Gender<select required value={prefs.gender||''} onChange={e=>update({...prefs,gender:e.target.value,face:faces[e.target.value==='Male'?0:1]})}>
 <option value="" disabled>Select gender</option><option value="Male">Male</option><option value="Female">Female</option></select></label>
 <small>Only your avatar is shared. Pick any look.</small></>}
 {!registered&&<><div className="lookChai"><b style={{background:prefs.color}}>{prefs.face||'🧑🏽'}</b><button type="button" aria-pressed={!pack} onClick={()=>swap(0)}>Classic</button><button type="button" aria-pressed={!!pack} onClick={()=>swap(1)}>Arcade</button><button type="button" onClick={()=>update({...prefs,face:faces[pack*12+Math.floor(Math.random()*12)],color:palette[Math.floor(Math.random()*palette.length)]})}>Shuffle</button></div>
 <div className="swatches">{faces.slice(pack*12,pack*12+12).map(face=><button key={face} type="button" aria-pressed={prefs.face===face} style={{background:prefs.face===face?prefs.color:undefined}} onClick={()=>update({...prefs,face})}>{face}</button>)}</div>
 <div className="swatches">{palette.map(color=><button key={color} type="button" aria-label={'Avatar color '+color} aria-pressed={prefs.color===color} style={{background:color}} onClick={()=>update({...prefs,color})}>{prefs.color===color?'✓':''}</button>)}</div>
 </>}

 </div>
}
export function Avatar({p,active,left,seconds,click}:any){
 return <button type="button" className="portrait" data-flair={p.flair} aria-label={'React to '+p.name} onClick={click} style={{background:active?'conic-gradient('+(left<=10?'#ff876d':'#ffcf68')+' '+Math.min(100,100*left/seconds)+'%,#062e27 0)':p.color||palette[0]}}>
 <span style={{background:p.color||palette[0]}}>{p.face||faces[2]}</span>{p.voice&&<em>{p.voice.muted?<MicOff/>:<Mic/>}</em>}</button>
}
const positions=[
 [],[[50,100]],[[50,100],[50,0]],[[50,100],[14,16],[86,16]],
 [[50,100],[3,50],[50,0],[97,50]],
 [[50,100],[3,54],[28,3],[72,3],[97,54]],
 [[32,98],[3,50],[32,2],[68,2],[97,50],[68,98]],
 [[50,100],[23,94],[3,43],[32,2],[68,2],[97,43],[77,94]],
 [[50,100],[23,94],[3,50],[23,6],[50,0],[77,6],[97,50],[77,94]],
 [[50,100],[24,96],[3,64],[6,28],[32,2],[68,2],[94,28],[97,64],[76,96]],
 [[50,100],[24,96],[3,68],[3,32],[24,4],[50,0],[76,4],[97,32],[97,68],[76,96]]
]
export function seatStyle(g:any,i:number){
 const list=g.ps.map((p:any,j:number)=>j).filter((j:number)=>!g.ps[j].left||g.ps[j].cards.length)
 const n=list.length,slot=(list.indexOf(i)-list.indexOf(g.me)+n)%n
 const [x,y]=positions[Math.min(10,n)]?.[slot]||[50,50]
 const mobile=n<5?[[50,98],[50,2]]:null
 const [mx,my]=n===1?[50,98]:n===2?mobile![slot]:n===3?[[50,98],[19,6],[81,6]][slot]:n===4?[[76,96],[24,96],[24,4],[76,4]][slot]:n===5?[[50,99],[9,72],[22,5],[78,5],[91,72]][slot]:n===6?[[50,99],[9,74],[9,26],[50,1],[91,26],[91,74]][slot]:n===7?[[50,99],[9,74],[9,29],[26,4],[74,4],[91,29],[91,74]][slot]:n===8?[[74,96],[26,96],[9,72],[9,28],[26,4],[74,4],[91,28],[91,72]][slot]:n===9?[[74,96],[26,96],[7,75],[7,50],[7,25],[26,4],[74,4],[93,25],[93,75]][slot]:[[74,96],[26,96],[7,75],[7,50],[7,25],[26,4],[74,4],[93,25],[93,50],[93,75]][slot]||[50,50]
 // A third seat on each end leaves room for the board on narrow screens.
 const narrow = n===5?[[73,100],[27,100],[14,0],[50,0],[86,0]]:
   n===6?[[50,100],[14,100],[14,0],[50,0],[86,0],[86,100]]:
   n===7?[[50,100],[14,100],[0,50],[26,0],[74,0],[100,50],[86,100]]:
   n===8?[[50,100],[14,100],[0,50],[14,0],[50,0],[86,0],[100,50],[86,100]]:
   n===9?[[50,100],[14,100],[0,68],[0,32],[14,0],[50,0],[86,0],[100,50],[86,100]]:
   n===10?[[50,100],[14,100],[0,68],[0,32],[14,0],[50,0],[86,0],[100,32],[100,68],[86,100]]:null
 const [cx,cy]=narrow?.[slot]||[mx,my]
 return {'--cx':cx+'%','--cy':cy+'%','--sx':x+'%','--sy':y+'%','--mx':mx+'%','--my':my+'%'} as any
}
export function Lounge({g,send,target,aim,prefs,update,compact=false}:any){
 const [tab,panel]=useState(''),[msg,write]=useState(''),[error,E]=useState(''),[busy,B]=useState(false)
 const [read,seen]=useState(''),bottom=useRef<HTMLDivElement>(null)
 const chat=g.chat||[],last=chat.at(-1)?.key,me=g.ps[g.me]
 const active=target?'Throw':tab
 function toggle(t:string){aim('');panel(active===t?'':t);E('')}
 useEffect(()=>{if(active==='Chat'){seen(last);if(bottom.current)bottom.current.scrollTop=bottom.current.scrollHeight}},[last,active])
 async function transmit(type:string,body:any){
  B(true);E('')
  try{await post(g.code,type,body);if(type==='chat')write('');else aim('')}
  catch(e:any){E(e.message)}finally{B(false)}
 }
 return <>
 <div className="tools"><Voice g={g}/>
 <button aria-label="Chat" aria-expanded={active==='Chat'} onClick={()=>toggle('Chat')}><MessageCircle/><span>Chat</span>{last&&read!==last&&<b>•</b>}</button>
 {compact?<details className="clubToolMore" onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))e.currentTarget.open=false}} onClick={e=>{if((e.target as HTMLElement).closest('button'))e.currentTarget.open=false}}><summary aria-label="Table options"><MoreHorizontal/><span>More</span></summary><div> <button aria-label="Scores" aria-expanded={active==='Standings'} onClick={()=>toggle('Standings')}><Trophy/><span>Scores</span></button>
 <button aria-label="Table" aria-expanded={active==='Table options'} onClick={()=>toggle('Table options')}><Settings/><span>Table</span></button>
 <button onClick={()=>send('sit',{})}>{me.away?'Sit in':g.turn>=0||g.round&&!g.round.done?<>Sit out<span> next</span></>:'Sit out'}</button>
 {g.hostSeat===g.me&&g.turn>=0&&<button onClick={()=>send(g.paused?'resume':'pause',{})}>{g.paused?'Resume':'Pause'}</button>}</div></details>:<> <button aria-label="Scores" aria-expanded={active==='Standings'} onClick={()=>toggle('Standings')}><Trophy/><span>Scores</span></button>
 <button aria-label="Table" aria-expanded={active==='Table options'} onClick={()=>toggle('Table options')}><Settings/><span>Table</span></button>
 <button onClick={()=>send('sit',{})}>{me.away?'Sit in':g.turn>=0||g.round&&!g.round.done?<>Sit out<span> next</span></>:'Sit out'}</button>
 {g.hostSeat===g.me&&g.turn>=0&&<button onClick={()=>send(g.paused?'resume':'pause',{})}>{g.paused?'Resume':'Pause'}</button>}</>}</div>
 {active&&<aside className="drawer"><div className="bar"><b>{target?'Send to '+target:active}</b><button aria-label="Close panel" onClick={()=>{aim('');panel('');E('')}}>×</button></div>
 {target?<div className="toss">{throws.map(emoji=><button key={emoji} disabled={busy} onClick={()=>transmit('throw',{target,emoji})}>{emoji}</button>)}</div>:active==='Chat'?<>
 <div className="messages" ref={bottom} role="log">{!chat.length&&<p>Say hello to the table.</p>}{chat.map((m:any)=><div key={m.key}><b style={{color:m.color}}>{m.face} {m.name}</b> {m.text}</div>)}</div>
 <form className="compose" onSubmit={e=>{e.preventDefault();if(msg.trim())transmit('chat',{text:msg})}}><input aria-label="Chat message" placeholder="Message the table" maxLength={280} value={msg} onChange={e=>write(e.target.value)}/><button disabled={!msg.trim()||busy} aria-label="Send message"><Send/></button></form>
 <small>Everyone at the table can see the last 60 messages.</small></>:active==='Standings'?<>
 <Scores g={g}/><table><thead><tr><th>Player</th><th>Chips</th><th>Net</th><th>Wins</th><th>Owes</th></tr></thead><tbody>{g.ps.filter((p:any)=>!p.left).map((p:any)=>({...p,net:p.stack+p.total+(p.lent||0)-(p.borrowed||0)-(g.start||1000)})).sort((a:any,b:any)=>b.net-a.net).map((p:any)=><tr key={p.name}><td>{p.face} {p.name}</td><td>{p.stack}</td><td>{p.net>0?'+':''}{p.net}</td><td>{p.wins||0}</td><td>{p.borrowed||0}</td></tr>)}</tbody></table>
 <small>Net includes chips in play and adjusts for loans. Split pots count as wins.</small></>:<>
 <p>Host · {g.ps[g.hostSeat]?.name} · {g.seconds||60}s per turn</p>{g.solo&&g.hostSeat===g.me&&<label className="botDifficulty">Chintu difficulty<select value={g.difficulty||'Medium'} disabled={g.turn>=0||g.round&&!g.round.done} onChange={e=>send('difficulty',{value:e.target.value})}>{['Easy','Medium','Hard'].map(x=><option key={x}>{x}</option>)}</select><small>Change between rounds. Chance games use the same fair dice and cards.</small></label>}
 {g.hostSeat===g.me&&g.ps.filter((p:any)=>p.offline&&!p.left&&p!==me).map((p:any)=><button key={p.name} onClick={()=>{if(confirm('Remove '+p.name+' from the table?'))send('remove',{target:p.name})}}>Remove {p.name} · offline</button>)}
 {g.solo&&g.hostSeat===g.me&&g.turn<0&&(!g.round||g.round.done)&&<button onClick={()=>{send('openRoom',{});panel('')}}>Invite friends instead of Chintu</button>}<Identity prefs={prefs} update={update}/><button className="gold" onClick={()=>{send('profile',{face:prefs.face,color:prefs.color});panel('')}}>Save preferences</button></>}
 {error&&<p role="alert">{error}</p>}</aside>}
 </>
}
