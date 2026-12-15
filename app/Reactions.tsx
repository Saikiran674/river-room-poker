import {headers} from './session'
import {useState} from 'react'
import {reactions} from './reactions.mjs'

export function Reactions({code,done}:{code:string,done:()=>void}){
 const [pending,wait]=useState(false)
 const [error,feedback]=useState('')
 const [last,select]=useState('')
 async function react(emoji:string){
   if(pending)return
   wait(true)
   select(emoji)
   feedback('')
   const start=Date.now()
   try{
     const response=await fetch('/api',{method:'POST',headers:headers(),
       body:JSON.stringify({type:'react',code,id:localStorage.riverId,emoji}),
       signal:AbortSignal.timeout(8000)})
     const result:any=await response.json()
     if(result.error)feedback(result.error)
     else done()
   }catch{
     feedback('Could not send reaction. Try again.')
   }finally{
     setTimeout(()=>{wait(false);select('')},Math.max(0,1500-(Date.now()-start)))
   }
 }
 return <div className="quickChat">
   <div role="group" aria-label="Table reactions" className="reactions">
    <span>React</span>
    {reactions.map(([emoji,name])=><button key={emoji} title={name} aria-label={'React: '+name}
      className={last===emoji?'chosen':''} disabled={pending} onClick={()=>react(emoji)}>{emoji}</button>)}
   </div>
   {error&&<div role="alert">{error}</div>}
 </div>
}
