import assert from 'node:assert/strict'
import { room, move, view, limits } from '../app/game.mjs'
import { settleApprovedLoans } from '../app/loans.mjs'
function table(){
 const g=room()
 for(let i=0;i<3;i++)move(g,i,{type:'join',gender:'Male',name:'Friend'+i})
 move(g,0,{type:'deal',seq:g.seq})
 return g
}
const act=(g,id,type,fields={})=>move(g,id,{type,seq:g.seq,...fields})
function request(g,borrower=0,lender=1,amount=100){
 act(g,borrower,'borrow',{seat:lender,amount})
 return view(g,lender).pending.find(r=>!r.borrower&&r.other===g.ps[borrower].name)
}
const total=g=>g.ps.reduce((n,p)=>n+p.stack+p.total,0)
const state=g=>({turn:g.turn,until:g.until,price:g.price,seq:g.seq,ps:g.ps.map(p=>({stack:p.stack,bet:p.bet,total:p.total,fold:p.fold,cards:p.cards,limits:limits(g,p)}))})
const g=table(),before=structuredClone(state(g)),sum=total(g)
const r=request(g)
assert.equal(view(g,2).pending.length,0)
assert.throws(()=>act(g,2,'lend',{key:r.key}))
act(g,1,'lend',{key:r.key})
assert(view(g,0).pending[0].approved)
assert.deepEqual(state(g),before,'Approval must not alter active stakes, turn, timer or raise limits')
assert.throws(()=>act(g,1,'lend',{key:r.key}))
const baseline=structuredClone(g);baseline.pending=[]
while(g.turn>=0){
 const seat=g.turn
 act(g,seat,'call');act(baseline,seat,'call')
}
assert.equal(g.ps[0].stack,baseline.ps[0].stack+100)
assert.equal(g.ps[1].stack,baseline.ps[1].stack-100)
assert.equal(total(g),sum)
assert.equal(g.loans.length,1)
assert.equal(view(g,0).loans[0].amount,100)
assert.equal(view(g,2).loans.length,0)
const stacks=g.ps.map(p=>p.stack)
settleApprovedLoans(g)
assert.deepEqual(g.ps.map(p=>p.stack),stacks,'Settlement must be idempotent')

const allin=table()
allin.ps[0].total+=allin.ps[0].stack;allin.ps[0].bet+=allin.ps[0].stack;allin.ps[0].stack=0
const a=request(allin)
act(allin,1,'lend',{key:a.key})
assert.equal(allin.ps[0].stack,0,'Loan cannot revive an all-in player')
assert.equal(allin.loans.length,0)
act(allin,0,'cancelLoan',{key:a.key})
assert.equal(allin.pending.length,0)
assert.throws(()=>act(allin,1,'lend',{key:a.key}))

const short=table(),q=request(short,0,1,100)
act(short,1,'lend',{key:q.key})
short.ps[1].stack=100;short.turn=-1
const shortSum=total(short)
settleApprovedLoans(short)
assert.equal(short.loans.length,0)
assert.equal(total(short),shortSum)
assert.match(short.ps[0].notice,/canceled/)
assert.equal(short.pending.length,0)

const multi=table()
const one=request(multi,0,1,600);act(multi,1,'lend',{key:one.key})
const two=request(multi,2,1,600)
assert.throws(()=>act(multi,1,'lend',{key:two.key}),/Balances changed/)
act(multi,1,'decline',{key:one.key})
act(multi,1,'lend',{key:two.key})
act(multi,1,'leave')
assert(!multi.pending.some(r=>r.from===1),'Leaving cancels approved loans')

const paused=table();paused.paused=true
const pr=request(paused)
act(paused,1,'lend',{key:pr.key})
assert(paused.pending[0].approved)
paused.loans=[{key:'existing',from:1,to:0,amount:50}]
assert.throws(()=>act(paused,0,'repay',{key:'existing',amount:10}),/Repay after/)
assert.throws(()=>act(paused,0,'borrow',{seat:0,amount:1}))
console.log('Mid-hand loans: consent, unchanged betting/all-ins/timer, settlement, privacy, cancellation, affordability, overcommitment and pause passed')
