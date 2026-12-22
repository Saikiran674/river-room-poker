import {setup,night,roundView,depart,record} from './night/room.mjs'
import {social,profile,idle,bestFive,sounds} from './social.mjs'
import {dealOrder} from './deal-order.mjs'
import {loanAction,privateLoans,settleApprovedLoans} from './loans.mjs'
import {settleAwards} from "./awards.mjs"
import {reactions} from './reactions.mjs'
export const hands=['High Card','One Pair','Two Pair','Three of a Kind','Straight','Flush','Full House','Four of a Kind','Straight Flush','Royal Flush']
export const ranks='23456789TJQKA'
export function score(cards){
 if(cards.length>5)return Math.max(...cards.map((_,i)=>score(cards.filter((_,j)=>i!==j))))
 let r=cards.map(c=>ranks.indexOf(c[0])+2).sort((a,b)=>b-a)
 let f=cards.length===5&&cards.every(c=>c[1]===cards[0][1])
 let u=[...new Set(r)], count=x=>r.filter(y=>y===x).length
 let s=u.length===5&&(r[0]-r[4]===4?r[0]:r.join()==='14,5,4,3,2'?5:0)
 u.sort((a,b)=>count(b)-count(a))
 let a=count(u[0]),b=count(u[1])
 let k=s&&f?s===14?9:8:a===4?7:a===3&&b===2?6:f?5:s?4:a===3?3:a===2?b===2?2:1:0
 return k*16**5+(s?[s]:u).reduce((v,x,i)=>v+x*16**(4-i),0)
}
export const label=c=>hands[Math.floor(score(c)/16**5)]
function check(ok,msg='Table changed. Try again.'){if(!ok)throw Error(msg)}
const live=p=>p.cards.length&&!p.fold
const can=p=>live(p)&&p.stack>0
const next=(g,i,test)=>{for(let j=1;j<=g.ps.length;j++){let n=(i+j)%g.ps.length;if(test(g.ps[n]))return n}return -1}
function pay(p,n){n=Math.min(p.stack,n);p.stack-=n;p.bet+=n;p.total+=n}
export function room(options={}){return {...setup(options),sound:sounds.includes(options.sound)?options.sound:sounds[0],theme:['flowers','jackpot'].includes(options.theme)?options.theme:'auto',ps:[],hand:0,dealer:-1,turn:-1,board:[],log:[],result:[],seq:0}}
function clearDeparted(g){
 for(const q of g.ps)if(q.left)(g.departed??={})[q.id]=q.stack
 g.ps=g.ps.filter(q=>!q.left)
}
function allReady(g){
 const seated=g.ps.filter(p=>!p.left&&!p.away&&p.stack>0)
 return seated.length>=2&&seated.every(p=>p.ready)
}
function deal(g,skipAway=false){
 clearDeparted(g)
 g.movesThisHand=[]
 check(g.ps.filter(p=>!p.away&&p.stack>0&&(!skipAway||p.ready)).length>=2,'Invite another player first.')
 g.paused=false;g.pending=[];g.hand++;g.award=null;g.result=[];g.board=[];g.log=[];g.blind??=5;g.price=g.min=2*g.blind
 g.deck=[...ranks].flatMap(r=>[...'shdc'].map(s=>r+s))
 for(let i=51;i>0;i--){let j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[g.deck[i],g.deck[j]]=[g.deck[j],g.deck[i]]}
 const eligible=g.ps.map(p=>!p.away&&p.stack>0&&(!skipAway||p.ready))
 g.dealer=next(g,g.dealer,p=>eligible[g.ps.indexOf(p)])
 for(let p of g.ps){
   const out=!eligible[g.ps.indexOf(p)]
   Object.assign(p,{ready:false,seen:0,won:false,cards:[],fold:false,bet:0,total:0,at:null,notice:null,status:out?'Sitting out':''})
 }
 for(const {seat} of dealOrder(g.dealer,eligible))g.ps[seat].cards.push(g.deck.pop())
 let sb=g.ps.filter(can).length===2?g.dealer:next(g,g.dealer,can),bb=next(g,sb,can)
 g.sb=sb;g.bb=bb;pay(g.ps[sb],g.blind);pay(g.ps[bb],2*g.blind)
 g.ps[sb].status='Small blind';g.ps[bb].status='Big blind'
 advance(g,bb)
}
function advance(g,i){
 let active=g.ps.filter(live),playing=g.ps.filter(can)
 if(active.length>1){
 let t=next(g,i,p=>can(p)&&(p.at===null||p.bet<g.price))
 if(t>=0&&(playing.length>1||g.ps[t].bet<Math.max(...active.map(p=>p.bet)))){
 g.turn=t;g.until=Date.now()+(g.seconds||60)*1000;return
 }
 if(g.board.length<5){
 g.board.push(...g.deck.splice(g.board.length?-1:-3));g.price=0;g.min=2*g.blind
 for(let p of g.ps){p.bet=0;p.at=null;if(can(p))p.status=''}
 return advance(g,g.dealer)
 }
 }
 g.turn=-1;g.paused=false;g.show=active.length>1
 let last=0,paid=new Map(),pots=[]
 for(let cap of [...new Set(g.ps.map(p=>p.total))].sort((a,b)=>a-b)){
 if(!cap)continue
 let pool=g.ps.filter(p=>p.total>=cap),amount=(cap-last)*pool.length;last=cap
 let eligible=pool.filter(live)
 if(!eligible.length||pool.length===1){for(let p of pool)p.stack+=amount/pool.length;continue}
 let value=p=>g.show?score([...g.board,...p.cards]):1
 let best=Math.max(...eligible.map(value))
 let winners=eligible.filter(p=>value(p)===best).sort((a,b)=>((g.ps.indexOf(a)-g.dealer+5*g.ps.length-1)%g.ps.length)-((g.ps.indexOf(b)-g.dealer+5*g.ps.length-1)%g.ps.length))
 pots.push({amount,winners:winners.map(p=>p.name)})
 winners.forEach((p,i)=>{let n=Math.floor(amount/winners.length)+(i<amount%winners.length?1:0);p.stack+=n;paid.set(p,(paid.get(p)||0)+n)})
 }
 for(const p of g.ps){
   if(!p.cards.length)continue
   p.streak=paid.has(p)?(p.streak||0)+1:0
   p.wins=(p.wins||0)+(paid.has(p)?1:0)
 }
 if(g.banter){
   g.recentHands=[...(g.recentHands||[]),{
     hand:g.hand,won:[...paid.keys()].map(p=>p.id),
     folded:g.ps.filter(p=>p.fold&&p.cards.length).map(p=>p.id),
     lost:g.ps.filter(p=>p.total>0&&!paid.has(p)).map(p=>p.id)
   }].slice(-9)
 }
 settleAwards(g,paid,label,score)
 g.award.pots=pots
 g.award.revealed=g.ps.filter(p=>p.cards.length).map(p=>({name:p.name,cards:[...p.cards],folded:!!p.fold,amount:paid.get(p)||0,hand:g.board.length===5?label([...p.cards,...g.board]):null,five:g.board.length===5?bestFive([...p.cards,...g.board],score):[]}))
 record(g,g.ps.filter(q=>q.cards.length).map(q=>q.name),g.award.winners.map(w=>w.name),g.ps.filter(q=>q.cards.length).map(q=>q.id))
 g.award.winners.forEach((w,k)=>{
   const p=[...paid.keys()][k]
   w.five=g.show?bestFive([...p.cards,...g.board],score):[]
   w.streak=p.streak
   w.sound=g.sound||sounds[0]
   if(!k&&g.theme&&g.theme!=='auto')g.award.theme=g.theme
 })
 g.result=[...paid].map(([p,n])=>p.name+' wins '+n+(g.show?' · '+label([...p.cards,...g.board]):' · All others folded'))
 for(let p of g.ps){p.total=p.bet=0;if(!p.fold)p.status=''}
 settleApprovedLoans(g)
}
export function limits(g,p){
 let min=g.price+g.min,max=p.stack+p.bet
 return {min:Math.min(min,max),max,raise:max>g.price&&(p.at===null||g.price-p.at>=g.min)&&g.ps.some(q=>q!==p&&can(q)&&q.bet+q.stack>g.price)}
}
function recordAction(g,p,action){
 if(!g.banter)return
 const street={0:'preflop',3:'flop',4:'turn',5:'river'}[g.board.length]
 const elapsed=p===g.ps[g.turn]?Math.max(0,Math.min(g.seconds,g.seconds-Math.ceil((g.until-Date.now())/1000))):undefined
 g.movesThisHand.push({id:p.id,street,action,bet:p.bet,allIn:p.stack===0,elapsed})
 if(g.movesThisHand.length>80)g.movesThisHand.shift()
}
function fold(g,p){
 recordAction(g,p,'Fold')
 const {turn,until}=g
 p.fold=true;p.status='Fold'
 g.log=[p.name+' · Fold',...g.log].slice(0,16)
 advance(g,turn-1)
 if(g.turn===turn)g.until=until
}
export function move(g,id,a){
 if(!g.ps.some(q=>!q.left&&q.id===g.host))g.host=g.ps.find(q=>!q.left)?.id??id
 let i=g.ps.findIndex(p=>p.id===id&&!p.left),p=g.ps[i]
 if(a.type==='join')check(['Male','Female'].includes(a.gender),'Select Male or Female to join.')
 if(a.type==='join'&&!p){
 let name=String(a.name||'').trim().slice(0,16)
 check(!g.round||g.round.done||(!g.round.names.includes(name)&&!g.round.players.includes(id)),'Name reserved until next round.')
 check(name&&!g.ps.some(q=>!q.left&&q.name.toLowerCase()===name.toLowerCase()),'Pick a different name.')
 check(g.ps.filter(q=>!q.left||g.turn>=0&&q.cards.length&&q.id!==id).length<10,'Table full.')
 const old=g.ps.find(q=>q.id===id&&q.left)
 if(old){
   check(g.turn<0||old.fold||!old.cards.length,'Rejoin after the hand ends.')
   old.left=false;old.name=name;old.ping=Date.now();Object.assign(old,profile(a));old.ready=false;return
 }
 const stack=g.departed?.[id]??g.start??1000
 if(g.departed)delete g.departed[id]
 g.ps.push({id,name,stack,...profile(a),ping:Date.now(),wins:g.stats?.[id]||0,bet:0,total:0,cards:[],status:g.hand?'Next hand':''});return
 }
 check(p,'Seat unavailable. Join again.')
 if(a.type==='join')return
 if(a.type==='difficulty'){
   check(g.host===id&&g.solo&&g.turn<0&&(!g.round||g.round.done),'Change difficulty between practice rounds.')
   check(['Easy','Medium','Hard'].includes(a.value),'Choose Easy, Medium or Hard.')
   g.difficulty=a.value;g.seq++;return
 }
 if(a.type==='openRoom'){
   check(g.host===id&&g.solo&&g.turn<0&&(!g.round||g.round.done),'Finish this practice round first.')
   check(!(g.loans||[]).length,'Settle chip loans before replacing Chintu.')
   g.ps=g.ps.filter(q=>!q.bot);g.solo=false;g.title='Game night';g.round=null;g.award=null;g.proposal=null;g.hand=0;g.dealer=-1;g.first=-1;g.board=[];g.result=[];g.show=false;g.pending=[]
   delete g.think;delete g.lastPlay
   for(const q of g.ps)Object.assign(q,{cards:[],bet:0,total:0,ready:false,won:false,fold:false,status:''})
   g.seq++;return
 }
 if(a.type==='night'){night(g,p,a);g.seq++;return}
 if(social(g,p,a)){
   if(!g.proposal&&a.type==='sit'&&g.hand&&g.turn<0&&allReady(g)){deal(g);g.seq++}
   return
 }
 if(a.type==='remove'){
   const q=g.ps.find(q=>q.name===a.target&&!q.left)
   check(g.host===id&&q&&q!==p&&idle(q),'Only players offline for a minute can be removed.')
   return move(g,q.id,{type:'leave'})
 }
 if(a.type==='react'){
   check(reactions.some(([emoji])=>emoji===a.emoji),'Unknown reaction.')
   const at=Date.now()
   check(!p.reaction||at-p.reaction.at>=1000,'Wait a moment before reacting again.')
   p.reaction={emoji:a.emoji,at}
   return
 }
 if(a.type==='leave'){
 depart(g,p)
 const wasResult=g.hand>0&&g.turn<0
 g.pending=(g.pending||[]).filter(r=>r.from!==id&&r.to!==id)
 p.ready=false
 ;(g.stats??={})[id]=p.wins||0
 delete p.voice
 p.left=true
 if(id===g.host)g.host=g.ps.find(q=>!q.left&&!idle(q))?.id??g.ps.find(q=>!q.left)?.id
 if(g.turn>=0&&can(p))fold(g,p)
 if(g.turn<0)clearDeparted(g)
 if(wasResult&&allReady(g))deal(g)
 g.seq++;return
 }
 if(['borrow','lend','decline','cancelLoan','repay'].includes(a.type)){check(a.seq===g.seq);return loanAction(g,p,a)}
 check(!g.paused,'The host paused this hand.')
 check(a.seq===g.seq)
 check(!g.proposal,'Finish voting first.')
 check(!g.round||g.round.done,'Finish this round first.')
 check(!g.mode||g.mode==='poker')
 if(a.type==='deal'){
   check(!p.away&&p.stack>0,'You need chips to play.')
   check(g.ps.filter(q=>!q.left&&!q.away&&q.stack>0).length>=2,'Two players need chips to continue.')
   check(g.turn<0)
   if(!g.hand){deal(g);g.seq++;return}
   p.ready=true
   if(allReady(g)){deal(g);g.seq++}
   return
 }
 if(a.type==='continue'){
   check(g.turn<0&&p.ready&&canSkip(g),'A player is back. Wait for everyone to be ready.')
   deal(g,true);g.seq++;return
 }
 if(a.type==='fold'){
 check(g.turn>=0&&can(p))
 fold(g,p);g.seq++;return
 }
 check(i===g.turn)
 if(a.type==='call'){p.status=p.bet===g.price?'Check':'Match';pay(p,g.price-p.bet)}
 else {
 let {min,max,raise}=limits(g,p)
 check(a.type==='raise'&&raise&&Number.isInteger(a.n)&&a.n>=min&&a.n<=max,'Invalid raise.')
 g.min=Math.max(g.min,a.n-g.price);g.price=a.n;pay(p,a.n-p.bet);p.status='Raise'
 }
 recordAction(g,p,p.status)
 if(!p.stack)p.status='All in'
 p.at=g.price;g.log=[p.name+' · '+p.status+(p.bet&&!p.fold?' '+p.bet:''),...g.log].slice(0,16)
 g.seq++;advance(g,i)
}
function canSkip(g){
 const waiting=g.ps.filter(p=>!p.left&&!p.away&&p.stack>0&&!p.ready)
 return g.ps.filter(p=>!p.left&&!p.away&&p.stack>0&&p.ready).length>=2&&waiting.length>0&&
   waiting.every(p=>Date.now()-Math.max(g.award?.at||0,p.seen||0)>60000)
}
export function view(g,id){
 let me=g.ps.findIndex(p=>p.id===id&&!p.left)
 check(me>=0,'Join this table to play.')
 let {contentQueue,contentRecent,think,quipMemory,quip,accountResult,pinHash,round,deck,banterMemory,movesThisHand,recentHands,previousLines,ps,loans,pending,departed,host,stats,signals,...data}=g
 const hostSeat=ps.findIndex(q=>q.id===host&&!q.left)
 const mine=ps[me].voice?.session
 const now=Date.now()
 return {...data,thinking:!!think,round:roundView(round,id),hostSeat:hostSeat<0?ps.findIndex(q=>!q.left):hostSeat,signals:mine?(signals||[]).filter(s=>s.to===mine&&s.at>now-25000):[],...privateLoans(g,id),me,canSkip:g.turn<0&&g.hand>0&&canSkip(g),limits:limits(g,ps[me]),ps:ps.map(({id,seen,notice,...p},i)=>({...p,offline:idle({...p}),voice:p.voice?.at>now-18000&&!p.left?p.voice:undefined,toss:p.toss?.at>now-4500?p.toss:undefined,
 borrowed:(loans||[]).filter(d=>d.to===id).reduce((n,d)=>n+d.amount,0),
 lent:(loans||[]).filter(d=>d.from===id).reduce((n,d)=>n+d.amount,0),notice:i===me?notice:undefined,reaction:p.reaction?.at>Date.now()-5500&&!p.left?p.reaction:undefined,cards:i===me||g.turn<0&&!!g.award?p.cards:p.cards.map(()=>'?')}))}
}
