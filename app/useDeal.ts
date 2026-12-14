import {useLayoutEffect,useRef,useState} from 'react'
import {dealOrder} from './deal-order.mjs'

export function useDeal(game:any){
 const felt=useRef<HTMLElement|null>(null)
 const [dealing,setDealing]=useState(false)
 const last=useRef({hand:'',count:0})
 const hand=game?.code+'-'+game?.hand
 const count=game?.board.length||0
 const active=game?.turn>=0
 useLayoutEffect(()=>{
   const previous=last.current
   last.current={hand,count}
   setDealing(false)
   const root=felt.current
   const deck=root?.querySelector<HTMLElement>('.shoe .card')
   if(!active||!root||!deck||!deck.animate||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const fresh=previous.hand!==hand
   const targets:HTMLElement[]=[]
   if(fresh&&count===0&&game.ps[game.me].cards.length){
     for(const {seat,round} of dealOrder(game.dealer,game.ps.map((p:any)=>p.cards.length>0))){
       const target=root.querySelectorAll<HTMLElement>('[data-seat="'+seat+'"] > .card')[round]
       if(target)targets.push(target)
     }
   }else if(!fresh&&count>previous.count){
     targets.push(...Array.from(root.querySelectorAll<HTMLElement>('.cards .card')).slice(previous.count))
   }
   if(!targets.length)return
   setDealing(true)
   const origin=deck.getBoundingClientRect()
   const table=root.getBoundingClientRect()
   const boxes=targets.map(card=>card.getBoundingClientRect())
   const gap=count?230:Math.min(250,Math.round(2750/targets.length))
   const duration=count?365:Math.min(340,gap+80)
   const animations:Animation[]=[]
   const backs:HTMLElement[]=[]
   targets.forEach((target,index)=>{
     const rect=boxes[index]
     const delay=index*gap
     const x=rect.left+rect.width/2-origin.left-origin.width/2
     const y=rect.top+rect.height/2-origin.top-origin.height/2
     const scale=rect.width/origin.width
     const back=document.createElement('span')
     back.className='card back flying'
     back.setAttribute('aria-hidden','true')
     Object.assign(back.style,{left:origin.left-table.left-root.clientLeft+'px',top:origin.top-table.top-root.clientTop+'px',width:origin.width+'px',height:origin.height+'px'})
     root.appendChild(back)
     backs.push(back)
     const landing='translate('+x+'px,'+y+'px) scale('+scale+')'
     const flip=!target.classList.contains('back')
     animations.push(back.animate([
       {transform:'rotate(-8deg)',opacity:0,offset:0},
       {transform:'translate(0,-5px) rotate(-8deg)',opacity:1,offset:.06},
       {transform:'translate('+x*.53+'px,'+(y*.48-18)+'px) rotate('+(x<0?-16:16)+'deg)',opacity:1,offset:.50},
       {transform:landing,opacity:1,offset:.83},
       {transform:landing+(flip?' rotateY(90deg)':''),opacity:1,offset:1}
     ],{delay,duration,fill:'backwards',easing:'ease-in-out'}))
     animations.push(target.animate([
       {opacity:0,transform:flip?'rotateY(-90deg)':'scale(.98)'},
       {opacity:1,transform:'none'}
     ],{duration:flip?145:25,delay:delay+duration-12,fill:'backwards',easing:'ease-out'}))
   })
   const clear=()=>{animations.forEach(a=>a.cancel());backs.forEach(el=>el.remove())}
   const finish=()=>{clear();setDealing(false)}
   const timer=setTimeout(finish,(targets.length-1)*gap+duration+145)
   window.addEventListener('resize',finish,{once:true})
   return ()=>{clearTimeout(timer);window.removeEventListener('resize',finish);clear()}
 },[hand,count,active])
 return {felt,dealing}
}
