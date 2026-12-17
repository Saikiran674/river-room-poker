'use client'
import {output} from './audio-mix'
import {Experience} from './Experience'
import {useReward} from './Progress'
import {io} from 'socket.io-client'
import Online,{Full} from './Online'
import {Account,useAccount} from './Account'
import {headers,access} from './session'
import {Hub,Menu,Vote,useClub} from './night/Hub'
import {Night} from './night/Night'
import {catalog} from './night/catalog.mjs'
import {Gamepad2} from 'lucide-react'
import {useState,useEffect,useRef} from 'react'
import {BookOpen,Plus,Users,Copy,X,LogOut,Volume2,VolumeX,Clock3,Coins,History,Smile} from 'lucide-react'
import {Avatar,seatStyle,Lounge,Identity} from './Club'
import {useEffects} from './effects'
import {useDeal} from './useDeal'
import Loans from './Loans'
import {Award} from './Award'
import {Reactions} from './Reactions'
import {Chips,ChipSymbols,ChipKey} from './Chips'
import {hands,label} from './game.mjs'
const suits:any={s:'♠',h:'♥',c:'♣',d:'♦'}
const samples=['Ad Jh 9c 6d 2s','Tc Td Ah 8s 5d','Jh Js 8c 8d 9d','6s 6h 6d Qs Jh','5s 6d 7c 8s 9h','Ah Kh 8h 5h 2h','7h 7d 7c 3h 3c','9d 9s 9h 9c Qh','8d 7d 6d 5d 4d','Ah Kh Qh Jh Th']
function Card({c,win=false}:{c:string,win?:boolean}){return <span className={'card '+(win?'winning ':'')+(c==='?'?'back':'hd'.includes(c[1])?'red':'')}>{c==='X'?'★':c!=='?'&&<>{c[0]==='T'?'10':c[0]}<b>{suits[c[1]]}</b></>}</span>}
function Art(){
 function stack(x:number,y:number,n:number,color:string){
 return <g transform={`translate(${x} ${y})`}><ellipse rx="54" ry="21" fill="#001008" filter="url(#blur)"/>{Array.from({length:n},(_,i)=><g key={i} transform={`translate(0 ${-8*i})`}>
 <rect x="-42" y="-8" width="84" height="9" fill={color}/><ellipse rx="42" ry="16" fill={color} stroke="#140d08"/>
 <path d="M-40 -4v10 M-24 5v9 M5 7v9 M32 1v10" stroke="#eadab1" strokeWidth="7"/><ellipse rx="42" ry="16" cy="-8" fill={color} stroke="#170f0a"/>
 <ellipse rx="37" ry="14" cy="-8" fill="none" stroke="#fff1cb" strokeWidth="7" strokeDasharray="11 16"/>
 <ellipse rx="29" ry="10" cy="-8" fill={color} stroke="#e8c281" strokeWidth="1.5"/><text y="1" transform="scale(1 .55)" fontSize="29" fill="#ffe9bc">♠</text></g>)}</g>
 }
 return <svg className="art" viewBox="0 0 600 285" aria-label="Royal flush, poker chips and a steaming cup of chai" textAnchor="middle" fontFamily="Georgia,serif">
 <defs><filter id="blur"><feGaussianBlur stdDeviation="7"/></filter><linearGradient id="paper" x2="0.4" y2="1"><stop stopColor="#fffdf1"/><stop offset="1" stopColor="#e7d6b4"/></linearGradient></defs>
 <ellipse cx="300" cy="254" rx="239" ry="20" fill="#00160f" opacity=".7" filter="url(#blur)"/>
 {['10','J','Q','K','A'].map((v,i)=><g key={v} transform={`rotate(${(i-2)*13} 300 425) translate(233 16)`}>
 <rect x="-5" y="3" width="140" height="207" rx="12" opacity=".5" filter="url(#blur)"/>
 <rect width="134" height="205" rx="11" fill="url(#paper)" stroke="#b99860" strokeWidth="1.5"/>
 <rect x="6" y="6" width="122" height="193" rx="7" fill="none" stroke="#c69c5a"/>
 {[0,180].map(d=><g key={d} transform={`rotate(${d} 67 102.5)`} fill="#142822"><text x="23" y="39" fontSize="33" letterSpacing="-2">{v}</text><text x="23" y="65" fontSize="29">♠</text></g>)}
 <text x="68" y="142" fontSize="126" fill="#122b24">♠</text><path d="M68 92l7 13-7 13-7-13Z" fill="#deb369"/>
 </g>)}
 {stack(110,237,7,'#a53526')}{stack(169,251,3,'#183f38')}{stack(482,237,9,'#152e29')}{stack(430,252,5,'#b43929')}{stack(523,254,2,'#bd8530')}
 <g transform="translate(300 215)">
   <defs>
    <linearGradient id="cup"><stop stopColor="#ad773e"/><stop offset=".18" stopColor="#fff1bf"/><stop offset=".5" stopColor="#ffe3a6"/><stop offset="1" stopColor="#c28a41"/></linearGradient>
    <radialGradient id="tea"><stop stopColor="#e99a48"/><stop offset=".86" stopColor="#b75719"/><stop offset="1" stopColor="#733411"/></radialGradient>
   </defs>
   <ellipse cy="46" rx="80" ry="12" fill="#001b15" filter="url(#blur)"/>
   <ellipse cy="39" rx="70" ry="13" fill="#855126"/>
   <ellipse cy="36" rx="70" ry="13" fill="url(#cup)" stroke="#f7c67d" strokeWidth="2"/>
   <ellipse cy="35" rx="52" ry="8" fill="#9a6027"/>
   <path d="M39 -7C86 -28 72 25 37 23" fill="none" stroke="url(#cup)" strokeWidth="9"/>
   <path d="M-48 -14Q-45 42 0 42T48 -14" fill="url(#cup)" stroke="#a26326"/>
   <ellipse cy="-14" rx="48" ry="11" fill="#fff0c7" stroke="#dbad68"/>
   <ellipse cy="-12" rx="43" ry="8" fill="url(#tea)"/>
   <path d="M-38 -13Q-25 -19 9 -17" stroke="#ffd48b" strokeWidth="2" fill="none"/>
   <path d="M-45 0Q0 14 45 0" stroke="#0c5341" fill="none" strokeWidth="3"/>
   <text y="34" fontSize="31" fill="#073c32">♠</text>
   <g stroke="#fff3d0" strokeWidth="4" opacity=".83" fill="none" strokeLinecap="round">
    <path d="M-15 -29c-17-16 15-21 1-36M3 -29c-20-21 19-30 1-51M19 -29c-14-13 11-18 2-31"/>
   </g>
 </g>
 </svg>
}
export default function Home(){
 const [g,set]=useState<any>(null),[modal,open]=useState(''),[name,N]=useState(''),[code,C]=useState(''),[err,E]=useState(''),[busy,B]=useState(false),[sound,S]=useState(true),[now,T]=useState(0),[amt,A]=useState(''),[copied,K]=useState(false)
 const [prefs,update]=useState({banter:'',gender:'',theme:'auto',face:'🧑🏽',color:'#edb35e',sound:'Fanfare'})
 const [start,stack]=useState('1000'),[seconds,clock]=useState('60'),[target,aim]=useState('')
 const [blind,setBlind]=useState('5')
 const [mode,choose]=useState('poker'),[title,rename]=useState(''),[pin,password]=useState('')
 const [available,enable]=useState(false)
 const [style,changeStyle]=useState('Savage')
 const [solo,setSolo]=useState(false),[difficulty,setDifficulty]=useState('Medium'),[connection,setConnection]=useState('connected')
 const covered=['poker','rummy'].includes(mode)
 const banter=available?(covered?style:prefs.banter||''):''
 useEffect(()=>{if(modal!=='create')return
 const c=new AbortController()
 fetch('/api/banter',{signal:c.signal}).then(r=>r.ok?r.json():null).then(x=>enable(!!x?.available)).catch(()=>{})
 return ()=>c.abort()},[modal])
 const options=(<section className="commentOptions"><b>☕ Chai Mama</b>
 {available?<><label>AI banter<select value={banter} onChange={e=>covered?changeStyle(e.target.value):update({...prefs,banter:e.target.value})}><option value="">Off · Classic captions</option><option>Friendly</option><option>Savage</option><option>No Mercy</option></select></label>
 <small>{banter?'One joke on the results screen.':'Classic results only.'}</small></>:<small>Classic results only.</small>}</section>)
 const other=g?.mode&&g.mode!=='poker'
 const account=useAccount(),profile=account.data?.me
 const reward=useReward(account,g?.solo?null:g)
 useClub(g,profile?.handle)
 useEffect(()=>{if(profile){N(profile.handle);update(v=>({...v,...profile}))}},[profile?.handle,profile?.gender,profile?.face,profile?.color])
 function act(op,value=undefined,extra={}){return send('night',code,g.seq,{op,value,key:g.proposal?.key,round:g.round?.id,phaseNo:g.round?.phaseNo,ball:g.round?.delivery,...extra})}
 const lock=useRef(false),audio=useRef<AudioContext|null>(null),prev=useRef('')
 const soundRef=useRef(sound);soundRef.current=sound
 function tone(){if(!soundRef.current)return;try{const ctx=audio.current??=new AudioContext(),o=ctx.createOscillator(),v=ctx.createGain();o.connect(v);v.connect(output(ctx));o.frequency.value=630;v.gain.value=.075;v.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.23);o.start();o.stop(ctx.currentTime+.25)}catch{}}
 async function send(type:string,roomCode=code,seq=g?.seq,fields={}){
 if(lock.current&&type==='poll')return
 if(type!=='poll'){B(true);E('');tone()}
 const version=++requests.current
 lock.current=true
 try{
 let id=localStorage.riverId||crypto.randomUUID();localStorage.riverId=id
 const r=await fetch('/api',{method:'POST',headers:headers(),body:JSON.stringify({type,code:roomCode,id,name,...(type==='create'||type==='join'?{pin:solo&&type==='create'?'':pin,gender:prefs.gender,face:prefs.face,color:prefs.color}:{}),...(type==='create'?{title:solo?'Practice':title,mode,banter,solo,difficulty,theme:prefs.theme,sound:prefs.sound,start:Number(start),seconds:Number(seconds),blind:Number(blind)}:{}),n:Number(amt),seq,...fields}),signal:AbortSignal.timeout(10000)})
 const d:any=await r.json();if(version!==requests.current)return
 if(d.error){E(type==='poll'&&d.error.includes('Join this')?'':d.error);if(type==='poll'&&d.error.includes('Join this')){set(null);open('join')}return}
 if(d.left){password('');aim('');set(null);C('');history.replaceState(null,'','/');open('');return}
 if(prev.current!==d.code+':'+d.seq){A(String(d.limits.min));if(d.turn===d.me||d.round?.i>=0&&d.round?.turn===d.round?.i)tone();prev.current=d.code+':'+d.seq}
 set(d);setConnection('connected');T(Date.now());C(d.code)
 if(!profile&&['create','join','profile'].includes(type)){localStorage.riverLook=JSON.stringify({...prefs,gender:''});update({...prefs,gender:''})}
 if(type!=='poll'){if(!profile)localStorage.riverName=name;history.replaceState(null,'','/?table='+d.code);open('')}
 if(type==='poll')E(x=>x.startsWith('Reconnecting')?'':x)
 }catch{setConnection(navigator.onLine?'reconnecting':'offline');E(type==='poll'?'Reconnecting…':'Could not reach the table. Your move was not confirmed. Reconnecting…')}
 finally{if(version===requests.current){lock.current=false;B(false)}}
 }
 const requests=useRef(0)
 useEffect(()=>{if(!account.ready||account.data&&!profile)return;if(!profile){try{if(localStorage.riverLook)update(v=>({...v,...JSON.parse(localStorage.riverLook),gender:''}))}catch{};N(localStorage.riverName||'')}let c=new URLSearchParams(location.search).get('table');if(c){C(c);open('join');send('poll',c)}},[account.ready,profile?.handle])
 const currentRoom=useRef(g)
 currentRoom.current=g
 useEffect(()=>{
 if(!g)return
 if(modal==='join')open('')
 const reconnect=()=>{if(navigator.onLine)send('poll',g.code);else setConnection('offline')}
 const offline=()=>setConnection('offline')
 window.addEventListener('offline',offline)
 const visible=()=>{if(!document.hidden)reconnect()}
 window.addEventListener('online',reconnect)
 document.addEventListener('visibilitychange',visible)
 const socket=io({transports:['websocket'],auth:(cb)=>cb({token:access(),id:localStorage.riverId,code:g.code})})
 socket.on('refresh',visible)
 socket.on('connect',reconnect)
 let timer
 function schedule(){
 const state=currentRoom.current
 const fast=state?.turn>=0||state?.round&&!state.round.done||state?.award?.pendingAI||state?.round?.commentary?.pendingAI||state?.ps.some(p=>p.voice)
 timer=setTimeout(()=>{reconnect();schedule()},document.hidden?10000:state?.solo&&fast?850:!socket.connected||fast?1100:3500)
 }
 schedule()
 return()=>{socket.disconnect();clearTimeout(timer);window.removeEventListener('online',reconnect);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',visible)}
 },[g?.code])
 useEffect(()=>{
 if(!(g?.turn>=0||g?.award&&!g.ps[g.me].ready))return
 const t=setInterval(()=>{if(!document.hidden)T(Date.now())},500)
 return()=>clearInterval(t)
 },[g?.turn,g?.award?.at,g?.ps[g.me].ready])
 useEffect(()=>{function esc(e:KeyboardEvent){if(e.key==='Escape')close()}window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc)},[])
 function close(){open('');E('')}
 async function invite(){let url=location.origin+'/?table='+code;try{await navigator.clipboard.writeText(url);K(true);setTimeout(()=>K(false),2200)}catch{prompt('Copy this invite link',url)}}
 let me=g?.ps[g.me],my=g&&g.me===g.turn,playing=g&&g.turn>=0,lim=g?.limits
 const {felt,dealing}=useDeal(g)
 useEffects(g,audio,sound)
 const left=playing?Math.max(0,Math.ceil((g.paused?g.remaining:g.until-now)/1000)):0
 const promptTurn=playing&&my&&!g.paused&&!dealing&&left>0
 const urgent=promptTurn&&left<=10
 const turnTitle=g?.round?.i>=0&&g.round.turn===g.round.i?'Your turn · '+catalog[g.mode][0]:promptTurn?'Your turn · '+left+'s | Chips With Chai':''
 useEffect(()=>{
   if(!turnTitle)return
   const previous=document.title
   document.title=turnTitle
   return ()=>{document.title=previous}
 },[turnTitle])
 const winCards=g?.award?.winners.flatMap((w:any)=>w.five||[])||[]
 const pot=g?.ps.reduce((n:number,p:any)=>n+p.total,0)||0
 const quick=(f:number)=>A(String(Math.max(lim.min,Math.min(lim.max,Math.round(g.price+f*(pot+g.price-me.bet))))))
 const [showFrom,showAt]=useState(0)
 const [reviewed,review]=useState<number|null>(null)
 const [bank,showBank]=useState(false)
 const resultDialog=useRef<HTMLDialogElement>(null)
 const hasBank=me&&(!me.stack||g.pending?.length>0||g.loans?.length>0||me.notice)
 const showing=!g?.proposal&&!!g?.award && reviewed!==g.award.at
 useEffect(()=>{
   showAt(g?.award?Date.now():0)
   showBank(false)
   if(g?.award){open('');aim('')}
 },[g?.award?.at])
 useEffect(()=>{
   const dialog=resultDialog.current
   if(!dialog||!showing)return
   dialog.showModal()
   return ()=>dialog.close()
 },[showing,g?.award?.at])
 const pause=g?.award&&!me.ready?showFrom?Math.max(0,Math.min(8,Math.ceil((showFrom+8000-now)/1000))):8:0
 const seated=g?.ps.filter((p:any)=>!p.left&&!p.away&&p.stack>0)||[]
 const waiting=seated.filter((p:any)=>!p.ready)
 useEffect(()=>{if(g)window.scrollTo(0,0)},[g?.code,g?.hand,playing])
 return <><header><div className="brand"><img src="/favicon.svg?v=2" width="46" height="46" alt=""/><span>Chips With Chai</span></div>{g?.solo?<b className="soloLabel">☕ Solo practice</b>:g&&<button className="invite" aria-label={'Copy invite link for table '+code} onClick={invite}><Copy/>{copied?'Copied!':code}<span>Copy invite link</span></button>}<nav><Experience account={account} g={g} connection={connection} retry={()=>send('poll')}/><Online account={account} room={g?.solo?undefined:g?.code} join={c=>{C(c);password('');open('join')}}/>{g&&<Full/>}<Account account={account} room={g?.solo?undefined:g?.code} join={c=>{C(c);password('');open('join')}}/>{g&&!other&&<button title="Hand history and chip values" aria-label="Hand history and chip values" onClick={()=>open('history')}><History/></button>} {g&&<button aria-label="Games" onClick={()=>open('games')}><Gamepad2/><span>Games</span></button>}{!other&&g&&<button aria-label="Hand rankings"  onClick={()=>open('guide')}><BookOpen/><span>Hand rankings</span></button>}<button aria-label="Toggle game effects" onClick={()=>S(!sound)}>{sound?<Volume2/>:<VolumeX/>}</button>{g&&<button aria-label="Leave table" onClick={()=>open('leave')}><LogOut/></button>}</nav></header>
 {!g?<Hub account={account} name={name} create={(k,t='')=>{password('');setSolo(false);rename(t);choose(k);open('create')}} join={c=>{password('');C(c);open('join');if(c)send('poll',c)}}><Art/></Hub>:
 <main data-prompt={promptTurn?(urgent?'urgent':'turn'):undefined} className={other?'game socialGame '+(g.mode==='rummy'?'rummyMode':g.mode==='draw'?'drawMode':''):'game fitTable '+(playing?'live ':'')+(g.ps.length<=5?'openRail':'fullRail')}><ChipSymbols/>
 <span className="turnAnnouncement" role="status" aria-atomic="true">{promptTurn?(urgent?'Your turn. Ten seconds or less remaining.':'Your turn to play.') : ''}</span>
 <div className="tableTools"><Lounge key={'lounge'+g.code} g={g} prefs={prefs} update={update} target={target} aim={aim} send={(type:string,fields:any)=>send(type,code,g.seq,fields)}/>
 <button aria-label="Reactions" className="reactToggle" onClick={()=>open('react')}><Smile/><span>React</span></button></div>
 <Vote g={g} act={act}/>
 {g.turn<0&&(!g.round||g.round.done)&&!g.proposal&&<div className="nightNext"><button onClick={()=>open('games')}>Switch games together</button>{g.solo&&g.hostSeat===g.me&&<button onClick={()=>send('openRoom')}>Invite friends instead</button>}<small>{g.solo?'Chintu · '+(g.difficulty||'Medium'):'Same room · Same voice chat'}</small></div>}

 {other&&reward&&g.round?.done&&<strong className="xpEarn">{reward}</strong>}
 {other?<Night soundOn={sound} key={g.mode} {...{g,act,Card,busy,err,aim}} send={(type,fields)=>send(type,code,g.seq,fields)}/>:<>
 <div className="playfield"><section ref={felt} className={'felt oval '+(g.ps.length>6?'sideSeats ':'')+(g.ps.length>8?'crowded':'')}><div className="centerTable">{playing&&<div className="shoe" aria-hidden="true"><span className="card back"/></div>}<div className="small">{!g.hand?'Waiting room':('Hand '+g.hand+' · '+(!playing?'Result':({0:'Pre-flop',3:'Flop',4:'Turn',5:'River'} as any)[g.board.length]))} · Blinds {g.blind??5} / {2*(g.blind??5)}</div>
 {playing&&<Chips kind="pot" amount={g.ps.reduce((a:number,p:any)=>a+p.total,0)}/>}
 {!g.hand?<><h2>{g.ps.length} of 10 seated</h2><p>{g.solo?'Chintu is ready. Deal to start.':'Share the invite link. Deal when everyone’s ready.'}</p></>:<div className="cards">{Array.from({length:5},(_,i)=>g.board[i]?<Card key={i} c={g.board[i]} win={winCards.includes(g.board[i])}/>:<span key={i} className="slot"/>)}</div>}
 {g.paused&&<strong>Paused by host · {left}s left</strong>}
 </div>
 <div className="players">{g.ps.map((p:any,i:number)=>p.left&&!p.total&&!p.cards.length?null:<div data-seat={i} style={seatStyle(g,i)} className={'seat '+(i===g.me?'mySeat ':'')+(p.won?'victor ':'')+(i===g.turn?'active ':'')+(p.fold?'fold':'')} key={i}>
 <Avatar p={p} active={playing&&!g.paused&&g.turn===i} seconds={g.seconds||60} left={left} click={()=>{if(i!==g.me&&!p.left)aim(p.name)}}/>
 {p.bot&&playing&&<div className="seatMove" role="status">
 {g.turn===i&&!g.paused&&<span className="considering">Thinking<i/><i/><i/></span>}
 {g.lastPlay&&<div key={g.lastPlay.seq} className="lastMove"><small>{g.lastPlay.street}</small><strong>{g.lastPlay.action}</strong></div>}
 </div>}
 <div className="reactionSpot"  role="status">{p.reaction&&<span key={p.reaction.at} aria-label={p.name+' reacted '+p.reaction.emoji}>{p.reaction.emoji}</span>}</div>
 <b title={p.name}>{p.won?'👑 ':''}{i===g.dealer&&<span className="dealerChip" title="Dealer">D</span>}{p.name}{i===g.me?' • You':''}</b><Chips kind="rack" amount={p.stack}/>
 {p.cards.map((c:string,j:number)=><Card key={j} c={c} win={p.won&&g.award?.winners.some((w:any)=>w.name===p.name&&w.five?.includes(c))}/>)}<div className="small">{playing&&g.sb===i?(p.status?'SB · ':'SB'):playing&&g.bb===i?(p.status?'BB · ':'BB'):''}{p.left?'Left':p.offline?'Offline':p.away&&!playing?'Sitting out':!playing&&!p.stack?'Out of chips':!playing&&g.hand>0&&p.ready?'✓ Ready':playing&&['Small blind','Big blind'].includes(p.status)?'Posted':p.status}</div>{p.bet>0&&<Chips kind="bet" amount={p.bet}/>}</div>)}</div></section></div>

 {g.award&&<>
 <div className="resultBar">
 <button className="gold" onClick={()=>{showBank(false);review(null)}}>Hand result</button>
 <span>{seated.length-waiting.length} of {seated.length} ready</span>
 {hasBank&&<button onClick={()=>{showBank(true);review(null)}}>Chip loans</button>}
 </div>
 {showing&&<dialog className={'resultScreen '+g.award.theme} ref={resultDialog} aria-label="Hand result" onCancel={e=>{e.preventDefault();review(g.award.at)}}>
 <div className="resultFrame">{reward&&<strong className="xpEarn">{reward}</strong>}
 <div className="resultNav"><b>Hand {g.hand} · {g.award.ai?"AI banter":g.award.pendingAI?"Chai brewing…":"Results"}</b><button onClick={()=>review(g.award.at)}>View table <X/></button></div>
 <div className="resultBody">
 {g.lastPlay&&g.turn<0&&g.lastPlay.seq===g.seq-1&&<div className="closingMove">{g.lastPlay.name} · {g.lastPlay.action} · {g.lastPlay.street}</div>}

 {bank&&hasBank?
 <Loans g={g} busy={busy} send={(type,fields)=>send(type,code,g.seq,fields)}/>:
 <Award key={g.award.at} data={g.award}/>}
 </div>
 <div className="readyPanel"><button onClick={()=>{review(g.award.at);open('games')}}>Choose next game</button>
 {err&&<p role="alert">{err}</p>}
 {hasBank&&<button className="loanToggle" onClick={()=>showBank(!bank)}>{bank?'View winners':!me.stack?'Ask for chips':g.pending?.length?'Review loan request':'Chip loans'}</button>}
 {!me.away&&me.stack>0&&seated.length>=2&&<button className="gold" disabled={busy||me.ready||pause>0} onClick={()=>send('deal')}>{me.ready?'✓ Ready':pause>0?'Ready for next hand ('+pause+'s)':'Ready for next hand'}</button>}
 <div role="status"><b>{seated.length-waiting.length} of {seated.length} ready</b>
 <p>{seated.length<2?'Two players need chips to continue.':waiting.length?'Waiting for '+waiting.map((p:any)=>p===me?'you':p.name).join(', '):'Everyone is ready.'}</p></div>
 {me.ready&&g.canSkip&&<><p>Offline players can sit out this hand and rejoin next time.</p><button disabled={busy} onClick={()=>send('continue')}>Play with ready players</button></>}
 </div>
 </div>
 </dialog>}
 </>}
 {!g.award&&<>
 {!playing&&<Loans g={g} busy={busy} send={(type,fields)=>send(type,code,g.seq,fields)}/>}
 <div className={playing?"controls actionDock":"controls"}>{dealing?<div className="timer" role="status">{g.board.length?"Revealing cards…":"Dealing cards…"}</div>:<>{me.cards.length>0&&!me.fold&&<div className="hand"><Card c={me.cards[0]}/><Card c={me.cards[1]}/>{label([...me.cards,...g.board])}</div>}
 {playing&&g.paused?<div className="timer">Game paused</div>:playing?<><div className="timer"><Clock3/><span>{my?'Your turn':g.ps[g.turn].name+(g.thinking?' is thinking':' to act')}</span> · {left}s</div>
 {my&&<div className="small">Stake {g.price} · In {me.bet}{g.price>me.bet?' · Match '+Math.min(me.stack,g.price-me.bet):''}</div>}
 {me.cards.length>0&&!me.fold&&me.stack>0&&<div className="moves">
 <button disabled={busy} onClick={()=>send('fold')}>Fold</button>
 {my&&<button className="gold" disabled={busy} onClick={()=>send('call')}>{me.bet===g.price?'Check':'Match'}</button>}
 {my&&lim.raise&&<div className="raiseGroup"><label>Raise to<input aria-label="Raise to" type="number" min={lim.min} max={lim.max} value={amt} onChange={e=>A(e.target.value)}/></label><button disabled={busy||!Number.isInteger(+amt)||+amt<lim.min||+amt>lim.max} onClick={()=>send('raise')}>Raise</button></div>}
 </div>}
 {my&&lim.raise&&<div className="presets"><button onClick={()=>quick(.5)}>½ pot</button><button onClick={()=>quick(1)}>Pot</button><button onClick={()=>A(String(lim.max))}>All in</button></div>}
 {my&&lim.raise&&<div className="small">Min {lim.min} · Max {lim.max}</div>}</>:<>{g.hand>0?null:<button className="gold" disabled={busy||me.away||!me.stack||seated.length<2} onClick={()=>send('deal')}>Deal cards</button>}<p>{(g.start||1000).toLocaleString('en-US')} starting chips · No automatic refills</p></>}
 </>}{err&&<p role="alert">{err}</p>}
 </div>
 </>}
</>}</main>}
 {modal&&!account.panel&&<div className="overlay" onClick={e=>{if(e.target===e.currentTarget)close()}}><section className={'dialog '+modal} role="dialog" aria-modal="true"><button className="x" aria-label="Close" onClick={close}><X/></button>
 {modal==='games'&&g?<Menu g={g} act={act}/>:modal==='history'&&g?<><h2>Hand history</h2>{g.log.length?g.log.map((x:string,i:number)=><p key={i}>{x}</p>):<p>No moves yet.</p>}<h3>Chip values</h3><ChipKey/></>:modal==='react'&&g?<><h2>Reactions</h2><Reactions code={g.code} done={close}/><small>Tap a friend’s avatar to send a reaction directly.</small></>:modal==='guide'?<><h2>Hand rankings</h2><p>Strongest first. Make your best five using any of your two cards and the five shared cards.</p>{[...hands].reverse().map((h,i)=><div className="rank" key={h}><b>{h}</b><div>{samples[9-i].split(' ').map(c=><Card key={c} c={c}/>)}</div></div>)}</>:modal==='leave'?<><h2>Leave table?</h2><p>Your stack and loans stay with this seat at this table.</p><button className="gold" onClick={()=>send('leave')}>Leave table</button></>:<form onSubmit={e=>{e.preventDefault();send(modal)}}><h2>{modal==='join'?'Join room':'Create room'}</h2>{modal==='create'&&<><label>Game<select value={mode} onChange={e=>choose(e.target.value)}>{Object.entries(catalog).map(([k,[name]])=><option key={k} value={k}>{name}</option>)}</select></label><div className="opponent" role="group" aria-label="Play with"><button type="button" aria-pressed={!solo} onClick={()=>setSolo(false)}>With friends</button><button type="button" aria-pressed={solo} onClick={()=>setSolo(true)}>🤖 Chintu</button></div>{solo&&<label className="botDifficulty">Chintu difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value)}>{['Easy','Medium','Hard'].map(x=><option key={x}>{x}</option>)}</select></label>}{solo&&<p className="botHint">Solo practice · {mode==='mafia'?'Chintu and three friends':mode==='draw'?'Guess Chintu’s sketches':mode==='act'?'Guess movies from emoji clues':'Play with Chintu'} · No XP</p>}{covered&&options}{!solo&&<label>Group name<input value={title} maxLength={32} placeholder="Optional" onChange={e=>rename(e.target.value)}/></label>}</>}{account.auth&&!profile&&modal==='join'&&<button type="button" onClick={()=>account.show('Profile')}>Sign in to save your results</button>}<label>Your nickname<input readOnly={!!profile} autoFocus required maxLength={16} value={name} placeholder="Enter a name" onChange={e=>N(e.target.value)}/></label>{(modal==='join'||!solo)&&<label>Room password<input type="password" autoComplete="off" placeholder="Optional" value={pin} maxLength={64} onChange={e=>password(e.target.value)}/></label>}<Identity prefs={prefs} update={update} entering={!profile} registered={!!profile} creating={modal==='create'}/>{modal==='join'?<label>Room code<input required maxLength={7} value={code} placeholder="7-character code" onChange={e=>C(e.target.value.trim().toUpperCase())}/></label>:<>{!covered&&<details className="commentOptions"><summary>Result captions</summary>{options}</details>}
 {mode==='poker'&&<details><summary>Victory effects</summary><label>Poker celebration<select value={prefs.theme||'auto'} onChange={e=>update({...prefs,theme:e.target.value})}><option value="auto">Surprise me</option><option value="flowers">Flowers</option><option value="jackpot">Jackpot</option></select></label>
 <label>Poker victory sound<select value={prefs.sound} onChange={e=>update({...prefs,sound:e.target.value})}>{['Fanfare','Chimes','Arcade','Silent'].map(s=><option key={s}>{s}</option>)}</select></label></details>}
 {mode==='tambola'&&<label>Starting play chips<input required type="number" min="100" max="10000" value={start} onChange={e=>stack(e.target.value)}/></label>}{['poker','teen','pool','blackjack'].includes(mode)&&<details open={['poker','teen','pool','blackjack'].includes(mode)}><summary>{mode==='pool'?'Shot clock':'Game settings'}</summary>{!['pool','blackjack'].includes(mode)&&<><label>Small blind / boot<input type="number" min="1" max="100" required value={blind} onChange={e=>setBlind(e.target.value)}/></label><p>Big blind · {Number(blind)*2} chips</p></>}{mode!=='pool'&&<label>Starting chips<input required type="number" min={Math.max(100,+blind*2)} max="10000" value={start} onChange={e=>stack(e.target.value)}/></label>}<label>Turn timer<select value={seconds} onChange={e=>clock(e.target.value)}>{[15,30,45,60,90,120].map(n=><option value={n} key={n}>{n} seconds</option>)}</select></label></details>}</>}<div className="roomSubmit"><button type="submit" className="gold" disabled={busy||!name.trim()||!prefs.gender}>{modal==='join'?'Join room':solo?'Play with Chintu':'Create room'}</button></div></form>}
 {err&&modal!=='guide'&&<p role="alert">{err}</p>}</section></div>}</>
}
