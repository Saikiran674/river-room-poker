import {move,room,view,limits,label} from './app/game.mjs'
import assert from 'node:assert/strict'
assert.equal(label('As 2s 3s 4s 5s Qd Qh'.split(' ')),'Straight Flush')
assert.equal(label('As Ks Qs Js Ts'.split(' ')),'Royal Flush')
for(let n=2;n<=10;n++){
 let g=room()
 for(let j=0;j<n;j++)move(g,j,{type:'join',gender:'Female',name:'P'+j})
 for(let h=0;h<80;h++){
 if(g.ps.filter(p=>p.stack).length<2){
   const rich=g.ps.find(p=>p.stack),bust=g.ps.find(p=>!p.stack)
   move(g,bust.id,{type:'borrow',seat:rich.id,amount:500,seq:g.seq})
   move(g,rich.id,{type:'lend',key:g.pending[0].key,seq:g.seq})
 }
 let total=g.ps.reduce((s,p)=>s+p.stack,0)
 for(const p of g.ps.filter(p=>p.stack).slice(0,h?n:1))move(g,p.id,{type:'deal',seq:g.seq})
 let turns=0
 while(g.turn>=0){
 assert(++turns<200)
 let v=view(g,g.turn)
 assert(!v.deck&&v.ps.every((p,i)=>!('id' in p)&&(i===v.me||p.cards.every(c=>c==='?'))))
 let l=limits(g,g.ps[g.turn]),type=Math.random()<.17?'fold':l.raise&&Math.random()<.35?'raise':'call'
 move(g,g.turn,{seq:g.seq,type,n:Math.random()<.4?l.max:l.min})
 }
 assert.equal(total,g.ps.reduce((s,p)=>s+p.stack,0))
 assert(g.result.length)
 }
}
console.log('720 hands passed')
import {openDatabase} from "./render/database.mjs"
import {handleRequest} from "./app/api/handler.ts"
const db = openDatabase()
const post = req => handleRequest(req, db)
let ids=[crypto.randomUUID(),crypto.randomUUID()],table
async function request(n,type,seq=0){
 let data=await (await post({json:()=>({id:ids[n],type,gender:'Male',code:table,name:'guest'+n,seq})})).json()
 assert(!data.error,data.error);return data
}
table=(await request(0,'create')).code
await request(1,'join')
let g=await request(0,'deal')
let other=await request(1,'poll')
assert.deepEqual(other.ps[0].cards,['?','?'])
assert.deepEqual(g.ps[1].cards,['?','?'])
while(g.turn!==-1)g=await request(g.turn,'call',g.seq)
assert.equal(g.board.length,5);assert.deepEqual(g.result,(await request(0,'poll')).result)
console.log('2 clients joined, dealt, checked through showdown and saw identical payout')
let table4={...room(),blind:15}
for(let i=0;i<4;i++)move(table4,i,{type:'join',gender:'Female',name:'seat'+i})
function act(type='call',i=table4.turn,n){move(table4,i,{type,seq:table4.seq,n})}
act('deal',0)
assert.deepEqual(table4.ps.map(p=>p.bet),[0,15,30,0])
assert.equal(table4.turn,3)
const until=table4.until
act('fold',0)
assert.equal(table4.turn,3)
assert.equal(table4.until,until)
act();act()
assert.equal(table4.turn,2)
assert.equal(table4.board.length,0)
act('raise',2,90)
act()
assert.equal(table4.board.length,0)
act()
for(let count of [3,4,5]){
 assert.equal(table4.board.length,count)
 act();act()
 assert.equal(table4.board.length,count)
 act()
}
assert.equal(table4.turn,-1)
assert.equal(label(['Ad','Kd']),'High Card')
console.log('Blinds, out-of-turn fold, big blind raise, matching and 3/4/5 verified')
import {stacks} from './app/stacks.mjs'
for(let n=0;n<=100000;n++){
 const pile=stacks(n)
 assert.equal(pile.reduce((a,b)=>a+b.count*b.value,0),n)
 assert(pile.every(s=>s.count>0&&s.count<=10))
}
console.log('Chip denominations verified through 100,000')
let social={...room()}
for(let i=0;i<10;i++)move(social,i,{type:'join',gender:'Female',name:'guest'+i})
move(social,3,{type:'react',emoji:'🔥'})
assert.equal(view(social,0).ps[3].reaction.emoji,'🔥')
assert.throws(()=>move(social,3,{type:'react',emoji:'🔥'}))
assert.throws(()=>move(social,23,{type:'react',emoji:'🔥'}))
assert.throws(()=>move(social,2,{type:'react',emoji:'invalid'}))
social.ps[3].reaction.at-=6000
assert.equal(view(social,0).ps[3].reaction,undefined)
move(social,0,{type:'deal',seq:0})
move(social,2,{type:'fold',seq:social.seq})
const before=JSON.stringify(social)
for(let i=0;i<10;i++)move(social,i,{type:'react',emoji:'👏'})
for(let i=0;i<10;i++)assert(view(social,i).ps.every(p=>p.reaction.emoji==='👏'))
const clean=x=>JSON.stringify(x,(k,v)=>k==='reaction'?undefined:v)
assert.equal(clean(social),clean(JSON.parse(before)))
await Promise.all(ids.map(async(id,i)=>{
 const out=await (await post({json:()=>({id,type:'react',code:table,emoji:i?'😂':'😎'})})).json()
 assert(out.ok)
}))
for(let i=0;i<2;i++)assert.deepEqual((await request(i,'poll')).ps.map(p=>p.reaction.emoji),['😎','😂'])
console.log('Reactions delivered to all seats and concurrent clients without affecting play')
function celebrationGame(n=2){
 const t=room()
 for(let i=0;i<n;i++)move(t,i,{type:'join',gender:'Female',name:'player'+i})
 move(t,0,{type:'deal',seq:0})
 return t
}
const split=celebrationGame()
split.deck=['As','Ks','Qs','Js','Ts']
for(const p of split.ps)p.cards=['2d','3c']
while(split.turn!==-1)move(split,split.turn,{type:'call',seq:split.seq})
assert.equal(split.award.theme,'jackpot')
assert.equal(split.award.winners.length,2)
assert.equal(split.award.roast,null)
assert(split.ps.every(p=>p.won))
move(split,0,{type:'deal',seq:split.seq})
assert.equal(split.award.winners.length,2)
assert.equal(split.turn,-1)
assert.equal(split.board.length,5)
assert.equal(split.ps[0].ready,true)
move(split,1,{type:'deal',seq:split.seq})
assert.equal(split.award,null)
assert(!split.ps.some(p=>p.won))
const uncontested=celebrationGame()
move(uncontested,2,{type:'join',gender:'Female',name:'watching'})
move(uncontested,0,{type:'fold',seq:1})
assert.equal(uncontested.award.theme,'flowers')
assert.equal(uncontested.award.roast.name,'player0')
assert.equal(uncontested.award.winners[0].name,'player1')
assert.deepEqual(view(uncontested,0).award,view(uncontested,2).award)
const side=celebrationGame(3)
side.ps[0].stack=20
side.ps[0].cards=['As','Ad']
side.ps[1].cards=['Ks','Kd']
side.ps[2].cards=['Qs','Qd']
side.deck=['2s','3s','7d','8c','Th']
move(side,0,{type:'raise',n:20,seq:1})
move(side,1,{type:'raise',n:1000,seq:2})
move(side,2,{type:'call',seq:3})
assert.deepEqual(side.award.winners.map(w=>w.amount),[60,1960])
assert.equal(side.award.roast.name,'player2')
assert.equal(side.award.theme,'jackpot')
console.log('Split wins, side pots, fold wins, waiting players and next hand verified')
let waitGame=celebrationGame(3)
for(let i=0;i<2;i++)move(waitGame,waitGame.turn,{type:'fold',seq:waitGame.seq})
const seq=waitGame.seq
for(const id of [0,1])move(waitGame,id,{type:'deal',seq})
assert.equal(waitGame.turn,-1)
waitGame.award.at-=120000
waitGame.ps[2].seen=Date.now()
assert(!view(waitGame,0).canSkip)
assert.throws(()=>move(waitGame,0,{type:'continue',seq}))
waitGame.ps[2].seen-=90000
assert(view(waitGame,0).canSkip)
assert.equal(waitGame.turn,-1)
move(waitGame,0,{type:'continue',seq})
assert.equal(waitGame.ps[2].cards.length,0)
assert.equal(waitGame.hand,2)
assert.equal(waitGame.ps[waitGame.sb].bet,5)
assert.equal(waitGame.ps[waitGame.bb].bet,10)
let nextSeq=g.seq
await request(0,'deal',nextSeq)
let waitingView=await request(1,'poll')
assert.equal(waitingView.turn,-1)
assert.deepEqual(waitingView.award,g.award)
assert.equal(waitingView.ps[0].ready,true)
assert.equal((await request(1,'deal',nextSeq)).hand,2)
console.log('Verified shared readiness, retained results and offline recovery')
const friends=celebrationGame(3)
while(friends.turn>=0)move(friends,friends.turn,{type:'call',seq:friends.seq})
const [b,l,o]=friends.ps
b.stack=0;l.stack=2000;o.stack=1000
function doLoan(id,type,fields={}){move(friends,id,{type,seq:friends.seq,...fields})}
const balances=()=>friends.ps.map(p=>p.stack)
assert.throws(()=>doLoan(0,'deal'))
for(const amount of [-1,0,1.5,2000,5000])assert.throws(()=>doLoan(0,'borrow',{seat:1,amount}))
doLoan(0,'borrow',{seat:1,amount:350})
const req=view(friends,1).pending[0]
assert.equal(view(friends,2).pending.length,0)
assert.throws(()=>doLoan(2,'lend',req))
assert.throws(()=>doLoan(0,'lend',req))
doLoan(1,'decline',req)
assert.deepEqual(balances(),[0,2000,1000])
assert.throws(()=>doLoan(1,'lend',req))
doLoan(0,'borrow',{seat:1,amount:350})
const approved=view(friends,1).pending[0]
doLoan(1,'lend',{key:approved.key,amount:1000})
assert.deepEqual(balances(),[350,1650,1000])
assert.throws(()=>doLoan(1,'lend',approved))
assert.equal(view(friends,2).loans.length,0)
doLoan(0,'repay',{key:approved.key,amount:50})
assert.deepEqual(balances(),[300,1700,1000])
assert.equal(view(friends,1).loans[0].amount,300)
doLoan(0,'repay',{key:approved.key,amount:300})
assert.equal(view(friends,0).loans.length,0)
doLoan(0,'leave')
doLoan(0,'join',{gender:'Male',name:'Back'})
assert.equal(friends.ps[2].stack,0)
doLoan(0,'borrow',{seat:0,amount:20})
doLoan(1,'deal');doLoan(2,'deal')
assert.equal(friends.ps[2].cards.length,0)
assert.equal(friends.ps[2].stack,0)
assert.equal(friends.pending.length,0)
assert.equal(friends.ps.reduce((s,p)=>s+p.stack+p.total,0),3000)
doLoan(0,'borrow',{seat:0,amount:10})
assert.equal(view(friends,0).pending[0].amount,10)
console.log('Verified consent, declines, privacy, exact transfers, repayment, rejoining and zero-stack sit-outs')
import {dealOrder} from './app/deal-order.mjs'
assert.deepEqual(dealOrder(2,[true,false,true,true]).map(d=>d.seat),[3,0,2,3,0,2])
assert.deepEqual(dealOrder(0,[true,true]).map(d=>d.seat),[1,0,1,0])
for(let n=2;n<=10;n++){
 const t=celebrationGame(n)
 const cards=t.ps.flatMap(p=>p.cards)
 assert.equal(cards.length,2*n)
 assert.equal(new Set([...cards,...t.deck]).size,52)
}
console.log('Two passes, skipped seats, heads-up and deck integrity passed')
const match={...room(),start:2500,seconds:30}
const runMove=(i,type,params={})=>move(match,i,{type,...params,seq:match.seq})
for(let i=0;i<4;i++)runMove(i,'join',{gender:'Male',name:'Friend'+i,face:'🦊',color:'#edb35e'})
assert.equal(match.ps[0].stack,2500)
runMove(2,'sit');runMove(0,'deal')
assert.equal(match.ps[2].cards.length,0)
assert.equal(match.ps[2].stack,2500)
assert(match.until-Date.now()<=30000&&match.until-Date.now()>28000)
assert.throws(()=>runMove(1,'pause'))
runMove(0,'pause')
assert.throws(()=>runMove(match.turn,'call'))
runMove(1,'chat',{text:'Nice hand'})
runMove(1,'throw',{target:'Friend2',emoji:'🍅'})
assert.equal(view(match,3).chat[0].text,'Nice hand')
assert.equal(view(match,3).ps[1].toss.target,'Friend2')
const voices=[crypto.randomUUID(),crypto.randomUUID()]
voices.forEach((session,i)=>runMove(i,'voice',{session}))
runMove(0,'signal',{target:voices[1],session:voices[0],kind:'offer',sdp:'test',key:'offer1'})
assert.equal(view(match,1).signals.length,1)
assert.equal(view(match,2).signals.length,0)
assert.throws(()=>runMove(2,'voice',{session:voices[1]}))
runMove(0,'resume')
while(match.turn>=0)runMove(match.turn,'call')
for(const w of match.award.winners){
 assert.equal(w.five.length,5)
 assert.equal(label(w.five),w.hand)
 assert.equal(w.streak,1)
}
assert.throws(()=>runMove(0,'remove',{target:'Friend2'}))
match.ps[2].ping=Date.now()-62000
runMove(0,'remove',{target:'Friend2'})
assert.equal(match.ps.length,3)
assert.equal(match.ps.reduce((n,p)=>n+p.stack,0),7500)
console.log('Host, timer, sit out, moderation, winning five, social features and private voice signaling passed')
const creator=crypto.randomUUID(),visitor=crypto.randomUUID()
const callRoom=async data=>(await post({json:()=>data})).json()
for(const gender of [undefined,'','other','male']){
 assert((await callRoom({type:'create',id:creator,name:'A',gender})).error)
}
const created=await callRoom({type:'create',id:creator,name:'A',gender:'Male',sound:'Arcade',theme:'flowers',start:4000,seconds:30})
const joinDetails={type:'join',id:visitor,code:created.code,name:'B'}
assert((await callRoom(joinDetails)).error)
const guest=await callRoom({...joinDetails,gender:'Female',sound:'Silent',theme:'jackpot',start:999,seconds:120})
assert.equal(guest.ps[1].stack,4000)
assert.equal(guest.seconds,30)
assert(!JSON.stringify(guest).includes('gender'))
const configure=await callRoom({...joinDetails,type:'profile',face:'🤠',theme:'jackpot',sound:'Chimes',start:200,seconds:15})
assert.equal(configure.ps[1].face,'🤠')
assert.equal(configure.theme,'flowers')
assert.equal(configure.sound,'Arcade')
assert.equal(configure.start,4000)
assert.equal(configure.seconds,30)
const dealt=await callRoom({type:'deal',code:created.code,id:creator,seq:0})
const finish=await callRoom({type:'fold',id:creator,code:created.code,seq:dealt.seq})
assert.equal(finish.award.winners[0].name,'B')
assert.equal(finish.award.winners[0].sound,'Arcade')
assert.equal(finish.award.theme,'flowers')
console.log('Required gender and creator-only settings verified with a guest win')

import {handBanter} from './app/banter.mjs'
{
 const winner={name:'Chai',total:10,stack:1000}
 const loser={name:'Biscuit',fold:true,total:5,stack:995}
 const guest={name:'Guest',fold:true,total:5,stack:995}
 const paid=new Map([[winner,15]])
 const g={ps:[winner,loser],blind:5,board:[],show:false}
 const jokes=[],compliments=[]
 for(let i=0;i<400;i++){
   const {roast,praise}=handBanter(g,paid,()=>assert.fail('Folded cards are private'))
   assert.equal(roast.name,loser.name)
   assert(roast.line && !roast.line.includes('{winner}'))
   assert(!jokes.slice(-32).includes(roast.line))
   assert(praise&&!compliments.slice(-16).includes(praise))
   jokes.push(roast.line)
   compliments.push(praise)
 }
 g.ps.push(guest)
 for(let i=0;i<50;i++){
   const previous=g.banterMemory.last
   const {roast}=handBanter(g,paid,label)
   assert.notEqual(roast.name,previous)
   assert.notEqual(roast.name,winner.name)
 }
 assert.equal(g.banterMemory.lines.length,32)
 assert(!('banterMemory' in view(uncontested,0)))
 console.log('Verified varied banter, rotating targets and private caption history')
}
