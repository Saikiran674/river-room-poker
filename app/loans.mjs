function ensure(ok,message='This request is no longer available.'){
 if(!ok)throw Error(message)
}
export function loanAction(g,p,a){
 ensure(g.turn<0,'Chip loans are available between hands.')
 const loans=g.loans??=[]
 const pending=g.pending??=[]
 const seated=id=>g.ps.find(q=>!q.left&&q.id===id)
 if(a.type==='borrow'){
   const lender=g.ps[a.seat]
   ensure(Number.isInteger(a.seat)&&lender&&!lender.left&&p!==lender&&p.stack===0,'Choose a player with chips.')
   ensure(!pending.some(r=>r.to===p.id),'You already have a pending request.')
   ensure(Number.isSafeInteger(a.amount)&&a.amount>0&&a.amount<lender.stack,'The lender needs to keep at least one chip.')
   pending.push({key:crypto.randomUUID(),from:lender.id,to:p.id,amount:a.amount})
   p.notice=''
   return
 }
 if(a.type==='repay'){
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
   ensure(p.stack>r.amount&&borrower.stack===0,'Balances changed. Decline and request a new amount.')
   p.stack-=r.amount;borrower.stack+=r.amount;borrower.ready=false;p.ready=false
   const existing=loans.find(d=>d.from===p.id&&d.to===borrower.id)
   if(existing)existing.amount+=r.amount
   else loans.push({...r})
   p.notice='You lent '+r.amount+' chips to '+borrower.name+'.'
   borrower.notice=p.name+' lent you '+r.amount+' chips.'
   g.seq++
 }else borrower.notice=a.type==='decline'?p.name+' declined your request.':'Request canceled.'
 g.pending=pending.filter(q=>q!==r)
}
export function privateLoans(g,id){
 const visible=rows=>(rows||[]).filter(r=>r.from===id||r.to===id).map(r=>{
   const outgoing=r.to===id
   const other=g.ps.find(q=>!q.left&&q.id===(outgoing?r.from:r.to))
   return {key:r.key,amount:r.amount,borrower:outgoing,other:other?.name,available:other?.stack}
 })
 return {pending:visible(g.pending),loans:visible(g.loans)}
}
