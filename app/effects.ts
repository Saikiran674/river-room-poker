import {output} from './audio-mix'
import {useEffect,useRef} from 'react'
export function useEffects(g:any,audio:any,sound:boolean){
 const last=useRef<any>(null),handled=useRef(new Set<string>())
 useEffect(()=>{
   // Flight coordinates belong to the old table geometry after a resize.
   const clear=()=>document.querySelectorAll('.coinFX,.throwFX').forEach(el=>{
     el.getAnimations().forEach(animation=>animation.cancel())
     el.remove()
   })
   window.addEventListener('resize',clear)
   return ()=>{window.removeEventListener('resize',clear);clear()}
 },[])
 useEffect(()=>{
   const old=last.current
   last.current=g
   if(!g||!old||old.code!==g.code)return
   const root=document.querySelector('.felt')
   if(!root)return
   const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
   function flight(from:Element|null,to:Element|null,emoji='',delay=0){
    if(!from||!to||reduce||document.hidden)return
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),r=root!.getBoundingClientRect()
    const el=document.createElement('span')
    el.className=emoji?'throwFX':'coinFX'
    el.textContent=emoji
    el.setAttribute('aria-hidden','true')
    const x=a.left+a.width/2,y=a.top+a.height/2,dx=b.left+b.width/2-x,dy=b.top+b.height/2-y
    el.style.left=x-r.left-root!.clientLeft+'px';el.style.top=y-r.top-root!.clientTop+'px'
    root!.appendChild(el)
    const anim=el.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:1},{transform:'translate('+dx*.5+'px,'+(dy*.5-45)+'px) rotate(120deg)',opacity:1,offset:.48},{transform:'translate('+dx+'px,'+dy+'px) rotate(360deg)',opacity:1,offset:.87},{transform:'translate('+dx+'px,'+dy+'px) scale(1.4)',opacity:0}],{duration:emoji?920:620,delay,fill:'both',easing:'ease-in-out'})
    anim.finished.then(()=>el.remove(),()=>el.remove())
   }
   const seat=(i:number)=>root.querySelector('[data-seat="'+i+'"] .portrait')
   const pot=root.querySelector('.pot')||root.querySelector('.centerTable')
   g.ps.forEach((p:any,i:number)=>{
    const prior=old.ps.find((q:any)=>q.name===p.name)
    if(p.total>(old.hand===g.hand?prior?.total||0:0))for(let k=0;k<3;k++)flight(seat(i),pot,'',80*k)
    if(p.toss&&!handled.current.has(p.name+p.toss.at)){
      handled.current.add(p.name+p.toss.at)
      flight(seat(i),seat(g.ps.findIndex((q:any)=>q.name===p.toss.target)),p.toss.emoji)
    }
   })
   if(g.award&&g.award.at!==old.award?.at){
    g.ps.forEach((p:any,i:number)=>{if(p.won)for(let k=0;k<7;k++)flight(pot,seat(i),'',75*k)})
    const tune=g.award.winners[0]?.sound
    if(sound&&tune!=='Silent'&&audio.current){
     const ctx=audio.current
     const notes=tune==='Arcade'?[440,880,660,1320]:tune==='Chimes'?[659,988,1318]:[392,523,659,784,1046]
     notes.forEach((hz,i)=>{
      const o=ctx.createOscillator(),v=ctx.createGain(),at=ctx.currentTime+i*.115
      o.connect(v);v.connect(output(ctx));o.type=tune==='Arcade'?'triangle':'sine';o.frequency.value=hz
      v.gain.setValueAtTime(.06,at);v.gain.exponentialRampToValueAtTime(.0001,at+.38);o.start(at);o.stop(at+.4)
     })
    }
   }
 },[g])
}
