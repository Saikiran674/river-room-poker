import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Maximize, Volume2 } from 'lucide-react'
import { step, lengthM } from './drive.mjs'
import { sportAudio } from './sport-audio.mjs'
import { raceScene } from './race-scene.mjs'
const lanes = ['#ff606f', '#44beff', '#ffcf48', '#bc87ff', '#ff9358', '#50ed9b']
export default function Drive({ r, act, busy, soundOn }) {
  const [error, setError] = useState('')
  const hud = useRef(null), shell = useRef(null), horn = useRef(null)
  const ref = useRef(null),
    live = useRef(null),
    keys = useRef(new Set())
  live.current = { r, act, busy, soundOn }
  const seat = Math.max(0, r.i)
  useEffect(() => {
    let scene
    try {
      scene = raceScene(ref.current, r.names, seat)
    } catch {
      setError(
        '3D graphics could not start. Enable hardware acceleration or try a newer browser.',
      )
      return
    }
    const audio = sportAudio()
    horn.current=()=>{if(live.current.soundOn){audio.unlock();audio.horn()}}
    const unlock = () => {
      if (live.current.soundOn) audio.unlock()
    }
    window.addEventListener('pointerdown', unlock)
    const held = keys.current
    let c = { ...r.cars[seat] },
      start = performance.now() - r.raceAge,
      base = c.t,
      inputs = '',
      last = 0,
      raf
    function key(e) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (
        ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space', 'KeyH'].includes(e.code)
      ) {
        unlock()
        e.preventDefault()
        if(e.code==='KeyH'){if(e.type==='keydown'&&!e.repeat)horn.current?.();return}
        if (e.type === 'keyup') held.delete(e.code)
        else held.add(e.code)
      }
    }
    const reset = () => held.clear()
    function loop(t) {
      const { r, act, busy } = live.current,
        age = t - start,
        server = r.cars[seat]
      if (server.t > c.t || r.done) {
        c = { ...server }
        base = c.t
        inputs = ''
      }
      if (!r.done && r.i >= 0) {
        const ctrl =
          1 +
          Number(held.has('ArrowRight') || held.has('KeyD')) -
          Number(held.has('ArrowLeft') || held.has('KeyA')) +
          (held.has('Space') ? 4 : 0)
        while (c.t < Math.min(1800, Math.floor(age / 50)) && c.d < lengthM) {
          step(c, ctrl, r.seed)
          inputs += ctrl
        }
        if (
          !busy &&
          server.t < c.t &&
          t - last > (c.d >= lengthM ? 350 : 950)
        ) {
          last = t
          act('drive', { at: server.t, keys: inputs.slice(server.t - base) })
        }
      }
      audio.engine(c.v, live.current.soundOn && !r.done && age > 0)
      scene.draw(c, r, age)
      if (hud.current) {
        const h = hud.current
        h.querySelector('[data-speed]').textContent = Math.round(c.v * 3.6)
        h.querySelector('[data-distance]').textContent =
          Math.max(0, Math.ceil(lengthM - c.d)) + ' m to finish'
        h.querySelector('[data-time]').textContent =
          (Math.max(0, age) / 1000).toFixed(1) + 's'
        h.querySelector('[data-status]').textContent =
          age < 0
            ? 'START IN ' + Math.ceil(-age / 1000)
            : c.d >= lengthM
              ? 'FINISHED'
              : c.hit
                ? 'CONTACT · Recover your speed'
                : Math.abs(c.x) > 1
                  ? 'OFF TRACK'
                  : c.boost
                    ? 'BOOST ACTIVE'
                    : c.near
                      ? 'CLOSE CALL!'
                    : age < 1300
                      ? 'GO!'
                      : ''
        h.querySelector('progress').value = c.d
        h.querySelector('[data-district]').textContent = c.d<740?'CHAI CHOWK':c.d<1480?'METRO MILE':'BAZAAR RUN'
        const order=r.cars.map((p,i)=>({d:i===seat?c.d:p.d,t:i===seat?c.t:p.t,i})).sort((a,b)=>a.d>=lengthM&&b.d>=lengthM?a.t-b.t:b.d-a.d||a.t-b.t)
        h.querySelector('[data-position]').textContent=(order.findIndex(p=>p.i===seat)+1)+' / '+r.cars.length
        h.querySelector('[data-passes]').textContent=String(c.passes||0)
        h.dataset.boost=c.boost?'true':'false'
        h.dataset.countdown=age<0?'true':'false'
        for(const el of h.querySelectorAll('[data-racer]')){
          const j=+el.dataset.racer,p=j===seat?c:r.cars[j]
          el.style.left=Math.min(99,Math.max(1,p.d/lengthM*100))+'%'
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', reset)
    document.addEventListener('visibilitychange',reset)
    return () => {
      cancelAnimationFrame(raf)
      held.clear()
      scene.dispose()
      audio.dispose()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', reset)
      document.removeEventListener('visibilitychange', reset)
      horn.current=null
    }
  }, [r.id])
  async function fullscreen() {
    try {
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(shell.current?.requestFullscreen)await shell.current.requestFullscreen()
      else shell.current?.classList.toggle('streetExpanded')
    } catch { shell.current?.classList.toggle('streetExpanded') }
  }
  return (
    <div className="driveA streetRace" ref={shell}>
      <div className="raceViewport">
        <canvas ref={ref} aria-label="3D auto-rickshaw race through Indian city streets" />
        <div className="raceHUD" ref={hud}>
          <div className="raceTop">
            <span className="streetTitle">CHAI RUSH<small data-district>CHAI CHOWK</small><b data-distance>2,200 m to finish</b></span>
            <span className="streetTiming"><small>RACE TIME</small><b data-time>0.0s</b></span>
          </div>
          <div className="streetPosition"><b data-position>1 / {r.names.length}</b><small>POSITION</small></div>
          <div className="raceNotice" data-status aria-live="off" />
          <div className="speedDial"><b data-speed>0</b><small>KM/H</small><span><b data-passes>0</b> close calls</span></div>
          <div className="streetRoute">{r.names.map((name,j)=><i key={j} className={j===seat?'isYou':''} data-racer={j} title={name} style={{background:lanes[j],left:'1%'}}>{j===seat?'YOU':j+1}</i>)}</div>
          <progress max={lengthM} value={0} aria-label="Race progress" />
        </div>
        <div className="streetUtilities">
          <button aria-label="Sound horn" title="Horn (H)" onClick={()=>horn.current?.()}><Volume2 size={18}/></button>
          <button aria-label="Expand race view" title="Expand race view" onClick={fullscreen}><Maximize size={18}/></button>
        </div>
        <div className="streetControls">
          {['ArrowLeft','ArrowRight','Space'].map((k,j)=><button key={k} aria-label={['Steer left','Steer right','Brake'][j]} disabled={r.done||r.i<0}
            onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(k)}}
            onPointerUp={()=>keys.current.delete(k)} onPointerCancel={()=>keys.current.delete(k)} onLostPointerCapture={()=>keys.current.delete(k)}
            onContextMenu={e=>e.preventDefault()}>{[<ArrowLeft key="left"/>,<ArrowRight key="right"/>,'BRAKE'][j]}</button>)}
        </div>
        {error&&<p className="graphicsError" role="alert">{error}</p>}
      </div>
      <div className="streetFooter"><span>← → / A D steer · Space brake · H horn</span><span>Mint arrows = boost · Rivals do not collide</span></div>
      <div className="streetRivals">{r.cars.map((c,j)=><span key={j}><i style={{background:lanes[j]}}/>{r.names[j]}{j===seat?' (you)':''}<b>{c.d>=lengthM?(c.t/20).toFixed(2)+'s':Math.floor(c.d)+' m'}</b></span>)}</div>
    </div>
  )
}

export function RacingLobby({host,busy,count,min,blocked,start}) {
  const canvas=useRef(null)
  useEffect(()=>{
    let s,frame
    try{s=raceScene(canvas.current,[],0)}catch{return}
    const c={x:0,d:0,v:0,t:0,hit:0,boost:0}
    function draw(t){s.draw(c,{seed:42,cars:[],preview:true},-3300+Math.sin(t*.00025)*400);frame=requestAnimationFrame(draw)}
    frame=requestAnimationFrame(draw)
    return()=>{cancelAnimationFrame(frame);s.dispose()}
  },[])
  return <section className="streetLobby">
    <canvas ref={canvas} aria-label="Auto-rickshaw parked on Chai Chowk"/>
    <div className="streetLobbyCopy"><span>CHIPS WITH CHAI PRESENTS</span><h2>Chai<br/><em>Rush.</em></h2><p>Small auto. Big attitude.</p><div className="streetLobbyFacts">2.2 KM CITY SPRINT · 1–6 RACERS</div><p className="streetLobbyHelp">Weave through the bazaar, catch the boost arrows and beat your friends to the finish. Auto acceleration. You handle the steering.</p><button className="gold" disabled={!host||busy||count<min||blocked} onClick={start}>{host?'Start race':'Waiting for host'}</button><small>{count} racer{count===1?'':'s'} ready · Arrow keys or touch controls</small></div>
  </section>
}
