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
 const me=g.ps[g.me]
 const options=g.ps.map((p:any,i:number)=>({...p,i})).filter((p:any)=>!p.left&&p.stack>1&&p.i!==g.me)
 const [name,choose]=useState('')
 const lender=options.find((p:any)=>p.name===name)||options[0]
 const pending=g.pending||[], loans=g.loans||[]
 if(me.stack&&!pending.length&&!loans.length&&!me.notice)return null
 return <section className="loans">
 <h3>{!me.stack?'Out of chips':'Chip loans'}</h3>
 {me.notice&&<p role="status">{me.notice}</p>}
 {!me.stack&&!pending.some((r:any)=>r.borrower)&&<>
 <p>You’ll sit out until you have chips. {lender?'Ask a friend for a loan before the next deal.':'No one has spare chips right now.'}</p>
 {lender&&<><label>Borrow from <select value={lender.name} onChange={e=>choose(e.target.value)}>{options.map((p:any)=><option key={p.name} value={p.name}>{p.name} · {p.stack} chips</option>)}</select></label>
 <Amount key={lender.name} max={lender.stack-1} label="Ask for chips" busy={busy} submit={amount=>send('borrow',{amount,seat:lender.i})}/></>}</>}
 {pending.map((r:any)=><div className="loanRow" key={r.key}>
 {r.borrower?<><p>Waiting for {r.other} to lend you {r.amount} chips. Requests expire at the next deal.</p><button disabled={busy} onClick={()=>send('cancelLoan',{key:r.key})}>Cancel request</button></>:<>
 <p><b>{r.other}</b> wants to borrow <strong>{r.amount} chips</strong> from your {me.stack}.</p>
 <button className="gold" disabled={busy||me.stack<=r.amount} onClick={()=>send('lend',{key:r.key})}>Lend {r.amount}</button>
 <button disabled={busy} onClick={()=>send('decline',{key:r.key})}>Decline</button></>}
 </div>)}
 {loans.map((r:any)=><div className="loanRow" key={r.key}>
 <b>{r.borrower?'You owe '+(r.other||'an absent player'):(r.other||'An absent player')+' owes you'} {r.amount} chips</b>
 {r.borrower&&me.stack>0&&r.other&&<Amount key={r.amount} max={Math.min(r.amount,me.stack)} busy={busy} label="Repay" submit={amount=>send('repay',{amount,key:r.key})}/>}
 </div>)}
 </section>
}
