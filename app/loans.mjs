function ensure(ok,message='This request is no longer available.'){
 if(!ok)throw Error(message)
}
function transfer(g,lender,borrower,r){
 lender.stack-=r.amount;borrower.stack+=r.amount
 borrower.ready=false;lender.ready=false
 const loans=g.loans??=[]
 const existing=loans.find(d=>d.from===lender.id&&d.to===borrower.id)
 if(existing)existing.amount+=r.amount
 else loans.push({key:r.key,from:r.from,to:r.to,amount:r.amount})
 lender.notice='You lent '+r.amount+' chips to '+borrower.name+'.'
 borrower.notice=lender.name+' lent you '+r.amount+' chips.'
}
export function settleApprovedLoans(g){
 if(g.turn>=0)return
 const queued=(g.pending||[]).filter(r=>r.approved)
 g.pending=(g.pending||[]).filter(r=>!r.approved)
 for(const r of queued){
   const lender=g.ps.find(p=>p.id===r.from&&!p.left)
   const borrower=g.ps.find(p=>p.id===r.to&&!p.left)
   if(lender&&borrower&&lender.stack>r.amount)transfer(g,lender,borrower,r)
   else {
     if(lender)lender.notice='Loan canceled: not enough chips after the hand, or the borrower left.'
     if(borrower)borrower.notice='Loan canceled: the lender left or has too few chips after the hand. You can ask again.'
   }
 }
}
export function loanAction(g,p,a){
 ensure(!g.mode||g.mode==='poker','Chip loans are available in poker.')
 const loans=g.loans??=[]
 const pending=g.pending??=[]
 const seated=id=>g.ps.find(q=>!q.left&&q.id===id)
 if(a.type==='borrow'){
   const lender=g.ps[a.seat]
   ensure(Number.isInteger(a.seat)&&lender&&!lender.left&&p!==lender,'Choose a player with chips.')
   ensure(!pending.some(r=>r.to===p.id),'You already have a pending request.')
   ensure(Number.isSafeInteger(a.amount)&&a.amount>0&&a.amount<lender.stack,'The lender needs to keep at least one chip.')
   pending.push({key:crypto.randomUUID(),from:lender.id,to:p.id,amount:a.amount})
   p.notice=''
   return
 }
 if(a.type==='repay'){
   ensure(g.turn<0,'Repay after this hand ends so active bets stay unchanged.')
   const debt=loans.find(r=>r.key===a.key&&r.to===p.id)
   ensure(debt)
   const lender=seated(debt.from)
   ensure(lender,'Wait for the lender to rejoin.')
   ensure(Number.isSafeInteger(a.amount)&&a.amount>0&&a.amount<=Math.min(p.stack,debt.amount),'Check the repayment amount.')
   p.stack-=a.amount;lender.stack+=a.amount;debt.amount-=a.amount
   p.ready=false;lender.ready=false
   g.loans=loans.filter(d=>d.amount>0)
   p.notice='You returned '+a.amount+' chips to '+lender.name+'.'
   lender.notice=p.name+' returned '+a.amount+' chips.'
   g.seq++
   return
 }
 const r=pending.find(r=>r.key===a.key)
 ensure(r&&p.id===(a.type==='cancelLoan'?r.to:r.from))
 const borrower=seated(r.to)
 ensure(borrower)
 if(a.type==='lend'){
   ensure(!r.approved,'This loan is already approved for the end of the hand.')
   const reserved=pending.filter(q=>q.from===p.id&&q.approved).reduce((n,q)=>n+q.amount,0)
   ensure(p.stack-reserved>r.amount,'Balances changed. Decline and request a new amount.')
   if(g.turn>=0){
     r.approved=true
     p.notice='Approved '+r.amount+' chips for '+borrower.name+'. Transfer after this hand if you still have enough chips.'
     borrower.notice=p.name+' approved '+r.amount+' chips for after this hand.'
     return
   }
   transfer(g,p,borrower,r)
   g.seq++
 }else borrower.notice=a.type==='decline'?p.name+' declined or canceled your loan.':'Request canceled.'
 g.pending=pending.filter(q=>q!==r)
}
export function privateLoans(g,id){
 const visible=rows=>(rows||[]).filter(r=>r.from===id||r.to===id).map(r=>{
   const outgoing=r.to===id
   const other=g.ps.find(q=>!q.left&&q.id===(outgoing?r.from:r.to))
   return {key:r.key,amount:r.amount,approved:!!r.approved,borrower:outgoing,other:other?.name,available:other?.stack}
 })
 return {pending:visible(g.pending),loans:visible(g.loans)}
}
