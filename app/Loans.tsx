import {useState} from 'react'
type Send=(type:string,fields:any)=>void
function Amount({max,label,submit,busy}:{max:number,label:string,submit:(amount:number)=>void,busy:boolean}){
 const [amount,change]=useState(String(Math.min(100,max)))
 return <form className="chipAmount" onSubmit={e=>{e.preventDefault();submit(Number(amount))}}>
 <label>Chips<input required type="number" inputMode="numeric" min={1} max={max} value={amount} onChange={e=>change(e.target.value)}/></label>
 <button type="submit" disabled={busy||Number(amount)<1||Number(amount)>max}>{label}</button>
 </form>
}
export default function Loans({g,busy,send}:{g:any,busy:boolean,send:Send}){
 const me=g.ps[g.me], playing=g.turn>=0
 const options=g.ps.map((p:any,i:number)=>({...p,i})).filter((p:any)=>!p.left&&p.stack>1&&p.i!==g.me)
 const [name,choose]=useState('')
 const lender=options.find((p:any)=>p.name===name)||options[0]
 const pending=g.pending||[], loans=g.loans||[]
 return <section className="loans">
 <h3>Chip loans</h3>
 {playing&&<p>Ask or approve now. Chips transfer after this hand if the lender still has enough. Your turn timer keeps running.</p>}
 {me.notice&&!pending.some((r:any)=>r.approved)&&<p role="status">{me.notice}</p>}
 {!pending.some((r:any)=>r.borrower)&&<>
 <p>{lender?'Choose a friend and ask for chips. They decide whether to lend.':'No one has spare chips right now.'}</p>
 {lender&&<><label>Borrow from <select value={lender.name} onChange={e=>choose(e.target.value)}>{options.map((p:any)=><option key={p.name} value={p.name}>{p.name} · {p.stack} chips</option>)}</select></label>
 <Amount key={lender.name} max={lender.stack-1} label="Ask for chips" busy={busy} submit={amount=>send('borrow',{amount,seat:lender.i})}/></>}</>}
 {pending.map((r:any)=><div className="loanRow" key={r.key}>
 {r.borrower?<><p>{r.approved?`${r.other} approved ${r.amount} chips. Transfer after this hand.`:`Waiting for ${r.other} to lend you ${r.amount} chips. Unapproved requests expire at the next deal.`}</p><button disabled={busy} onClick={()=>send('cancelLoan',{key:r.key})}>Cancel request</button></>:<>
 <p><b>{r.other}</b> {r.approved?'has an approved loan of':'wants to borrow'} <strong>{r.amount} chips</strong>. {r.approved?'Transfer after this hand, subject to your remaining balance.':`You have ${me.stack} chips.`}</p>
 {!r.approved&&<button className="gold" disabled={busy||me.stack<=r.amount} onClick={()=>send('lend',{key:r.key})}>{playing?'Approve':'Lend'} {r.amount}</button>}
 <button disabled={busy} onClick={()=>send('decline',{key:r.key})}>{r.approved?'Cancel loan':'Decline'}</button></>}
 </div>)}
 {loans.map((r:any)=><div className="loanRow" key={r.key}>
 <b>{r.borrower?'You owe '+(r.other||'an absent player'):(r.other||'An absent player')+' owes you'} {r.amount} chips</b>
 {r.borrower&&me.stack>0&&r.other&&!playing&&<Amount key={r.amount} max={Math.min(r.amount,me.stack)} busy={busy} label="Repay" submit={amount=>send('repay',{amount,key:r.key})}/>}
 {r.borrower&&playing&&<small>Repayment is available after this hand.</small>}
 </div>)}
 </section>
}
