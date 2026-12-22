import {memo,useEffect,useState} from 'react'
type Result={five?:string[],streak?:number,name:string,amount:number,hand:string}
type AwardData={pendingAI?:boolean,ai?:boolean,at:number,theme:string,praise:string,winners:Result[],roast:null|{name:string,line:string}}
export const Award=memo(function Award({data,showComments=true}:{data:AwardData,showComments?:boolean}){
 const gold=data.theme==='jackpot'
 const [burst,setBurst]=useState(true)
 useEffect(()=>{
   const t=setTimeout(()=>setBurst(false),8000)
   return ()=>clearTimeout(t)
 },[])
 return <div className={'award '+data.theme+(burst?' celebrate':'')} role="status">
   {burst&&<div className="shower" aria-hidden="true">
     {Array.from({length:32},(_,i)=><span key={i} style={{left:(i*37%99)+'%',animationDelay:(i*221%3500)+'ms',animationDuration:(3000+i*89%1400)+'ms',fontSize:14+i%4*3}}>
       {(gold?['🪙','✨','⭐','🪙']:['🌸','✨','🌷','🌺'])[i%4]}
     </span>)}
   </div>}
   <div className="awardArt" aria-hidden="true">{gold?'🏆':'💐'}</div>
   <div className="ribbon">{gold?'Jackpot':data.winners.length>1?'Table winners':'Hand winner'}</div>
   <div className="awardText">
     {data.winners.map(w=><div className="payout" key={w.name}>
       <h2>{w.name} wins!</h2>
       {(w.streak||0)>1&&<b>🔥 {w.streak} wins in a row!</b>}
       {w.five?.length===5&&<div className="bestFive">{w.five.map(c=><span key={c} className={"card winning "+("hd".includes(c[1])?"red":"")}>{c[0]==="T"?"10":c[0]}<b>{"♠♥♦♣"["shdc".indexOf(c[1])]}</b></span>)}</div>}
       <div className="prize"><span>{w.amount.toLocaleString('en-US')} chips</span> · {w.hand}</div>
     </div>)}
     {showComments&&!data.pendingAI&&!data.roast&&<div className="awardTitle">{data.praise}</div>}
   </div>
   {showComments&&!data.pendingAI&&data.roast&&<div className="banter">
     <span aria-hidden="true">😂</span>
     <div><b>{data.roast.name}</b>, {data.roast.line}</div>
   </div>}
 </div>
},(prev,next)=>prev.showComments===next.showComments&&prev.data.at===next.data.at&&prev.data.ai===next.data.ai&&prev.data.pendingAI===next.data.pendingAI)
