import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { step, lengthM } from './drive.mjs'
import { sportAudio } from './sport-audio.mjs'
import { raceScene } from './race-scene.mjs'
const lanes = ['#ff606f', '#44beff', '#ffcf48', '#bc87ff', '#ff9358', '#50ed9b']
export default function Drive({ r, act, busy, soundOn }) {
  const [error, setError] = useState('')
  const hud = useRef(null)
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
        ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space'].includes(e.code)
      ) {
        unlock()
        e.preventDefault()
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
                    : age < 1300
                      ? 'GO!'
                      : ''
        h.querySelector('progress').value = c.d
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', reset)
    return () => {
      cancelAnimationFrame(raf)
      held.clear()
      scene.dispose()
      audio.dispose()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', reset)
    }
  }, [r.id])
  return (
    <div className="driveA">
      <div className="raceViewport">
        <canvas ref={ref} aria-label="3D coastal racing circuit" />
        <div className="raceHUD" ref={hud}>
          <div className="raceTop">
            <span>
              COASTLINE / SPRINT
              <br />
              <b data-distance>2,200 m to finish</b>
            </span>
            <span data-time>0.0s</span>
          </div>
          <div className="raceNotice" data-status aria-live="off" />
          <div className="speedDial">
            <b data-speed>0</b>
            <small>KM/H</small>
          </div>
          <progress max={lengthM} value={0} aria-label="Race progress" />
        </div>
        {error && (
          <p className="graphicsError" role="alert">
            {error}
          </p>
        )}
      </div>
      <div>
        {['ArrowLeft', 'Space', 'ArrowRight'].map((k, j) => (
          <button
            key={k}
            aria-label={['Left', 'Brake', 'Right'][j]}
            disabled={r.done || r.i < 0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              keys.current.add(k)
            }}
            onLostPointerCapture={() => keys.current.delete(k)}
          >
            {[<ArrowLeft />, 'Brake', <ArrowRight />][j]}
          </button>
        ))}
      </div>
      <small>
        ← → steer · Space brakes · Mint arrows boost · Dodge orange traffic ·
        Rivals are ghosts
      </small>
      <div>
        {r.cars.map((c, j) => (
          <strong key={j} style={{ color: lanes[j] }}>
            {r.names[j]} ·{' '}
            {c.d >= lengthM
              ? (c.t / 20).toFixed(2) + 's'
              : Math.floor(c.d) + ' m'}
          </strong>
        ))}
      </div>
    </div>
  )
}
