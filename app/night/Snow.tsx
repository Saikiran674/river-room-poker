import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Maximize,
  Minimize,
  MountainSnow,
} from 'lucide-react'
import { snowStep, snowLength, snowTicks, rider } from './snow.mjs'
import { snowScene } from './snow-scene.mjs'
import { volume } from '../audio-mix'
import './snow.css'
function snowAudio() {
  let ctx, source, gain, filter
  return {
    unlock() {
      if (!ctx) {
        ctx = new AudioContext()
        const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
          data = b.getChannelData(0)
        for (let i = 0; i < data.length; i++)
          data[i] = (Math.random() * 2 - 1) * 0.4
        source = ctx.createBufferSource()
        source.buffer = b
        source.loop = true
        filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        gain = ctx.createGain()
        gain.gain.value = 0
        source.connect(filter)
        filter.connect(gain)
        gain.connect(ctx.destination)
        source.start()
      }
      ctx.resume().catch(() => {})
    },
    draw(c, on) {
      if (ctx) {
        gain.gain.setTargetAtTime(
          on
            ? (c.v / 31) * (0.07 + Math.abs(c.steer) * 0.08) * volume('effects')
            : 0,
          ctx.currentTime,
          0.15,
        )
        filter.frequency.setTargetAtTime(
          300 + c.v * 24 + Math.abs(c.steer) * 800,
          ctx.currentTime,
          0.15,
        )
      }
    },
    dispose() {
      if (ctx) {
        source.stop()
        ctx.close().catch(() => {})
      }
    },
  }
}
const controlCodes = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ArrowUp',
  'KeyA',
  'KeyD',
  'KeyS',
  'Space',
  'KeyX',
]
export default function Snow({ r, act, busy, soundOn, host, active, min, g }) {
  const canvas = useRef(null),
    shell = useRef(null),
    hud = useRef(null),
    keys = useRef(new Set()),
    live = useRef(null)
  const [error, setError] = useState(''),
    [detailReady, setDetailReady] = useState(false),
    [expanded, expand] = useState(false)
  const seat = Math.max(0, r.i)
  live.current = { r, act, busy, soundOn }
  useEffect(() => {
    let scene,
      raf,
      activeScene = true
    try {
      scene = snowScene(canvas.current, r.names, seat, r.seed)
    } catch {
      setError(
        'The mountain could not load. Try enabling hardware acceleration or opening a newer browser.',
      )
      return
    }
    scene.ready
      .then(() => {
        if (activeScene) setDetailReady(true)
      })
      .catch(() => {
        if (activeScene)
          setError('Mountain textures could not load. Refresh to try again.')
      })
    const audio = snowAudio(),
      held = keys.current
    const unlock = () => {
      if (live.current.soundOn)
        try {
          audio.unlock()
        } catch {}
    }
    const reset = () => held.clear()
    const key = (e) => {
      if (
        e.target.closest(
          'input,textarea,select,[contenteditable="true"],[role="dialog"]',
        ) ||
        !controlCodes.includes(e.code)
      )
        return
      e.preventDefault()
      unlock()
      if (e.type === 'keydown') held.add(e.code)
      else held.delete(e.code)
    }
    const contextLost = (e) => {
      e.preventDefault()
      reset()
      setError('Graphics were interrupted. Reload to reconnect to your run.')
    }
    canvas.current.addEventListener('webglcontextlost', contextLost)
    let c = { ...r.cars[seat] },
      base = c.t,
      inputs = '',
      sent = 0,
      start = performance.now() - r.raceAge,
      lastFrame = 0
    function loop(time) {
      const { r, act, busy, soundOn } = live.current,
        server = r.cars[seat],
        age = time - start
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
          (held.has('ArrowDown') || held.has('KeyS') ? 4 : 0) +
          (held.has('Space') || held.has('ArrowUp') ? 8 : 0) +
          (held.has('KeyX') ? 16 : 0)
        // If a tab slept, replay missed time with neutral input, never stale held controls.
        const catchup = time - lastFrame > 350 ? 1 : ctrl
        while (
          c.t < Math.min(snowTicks, Math.max(0, Math.floor(age / 50))) &&
          c.d < snowLength
        ) {
          snowStep(c, catchup, r.seed)
          inputs += catchup.toString(36)
        }
        if (
          !busy &&
          server.t < c.t &&
          time - sent > (c.d >= snowLength ? 300 : 650)
        ) {
          sent = time
          act('drive', {
            at: server.t,
            keys: inputs.slice(Math.max(0, server.t - base)),
          })
        }
      }
      lastFrame = time
      scene.draw(c, r, age, time)
      audio.draw(c, soundOn && !r.done && age > 0 && !document.hidden)
      const h = hud.current
      if (h) {
        const put = (k, v) => {
          const el = h.querySelector('[data-' + k + ']')
          if (el) el.textContent = v
        }
        put('speed', Math.round(c.v * 3.6))
        put('remaining', Math.max(0, Math.ceil(snowLength - c.d)) + ' m')
        put('score', c.score.toLocaleString())
        put('time', Math.min(120, Math.max(0, age / 1000)).toFixed(1) + 's')
        put(
          'zone',
          c.d < 550
            ? 'THE RIDGELINE'
            : c.d < 1200
              ? 'FROSTWOOD'
              : 'THE LAST DESCENT',
        )
        put(
          'notice',
          age < 0
            ? 'DROP IN ' + Math.ceil(-age / 1000)
            : c.d >= snowLength
              ? 'FINISH · Waiting for riders'
              : c.t >= snowTicks
                ? 'RUN COMPLETE'
                : c.y > 0
                  ? Math.floor(c.spin / Math.PI) * 180 + '° · AIRTIME'
                  : c.noticeUntil > c.t
                    ? c.notice
                    : age < 1500
                      ? 'FIND YOUR LINE'
                      : '',
        )
        const order = r.cars
          .map((p, i) => ({ ...(i === seat ? c : p), i }))
          .sort((a, b) =>
            a.d >= snowLength && b.d >= snowLength ? a.t - b.t : b.d - a.d,
          )
        put(
          'position',
          order.findIndex((p) => p.i === seat) + 1 + ' / ' + r.names.length,
        )
        h.querySelector('progress').value = c.d
        h.dataset.air = c.y > 0 ? 'true' : 'false'
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', reset)
    document.addEventListener('visibilitychange', reset)
    window.addEventListener('pointerdown', unlock)
    return () => {
      activeScene = false
      cancelAnimationFrame(raf)
      held.clear()
      scene.dispose()
      audio.dispose()
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', reset)
      document.removeEventListener('visibilitychange', reset)
      window.removeEventListener('pointerdown', unlock)
      canvas.current?.removeEventListener('webglcontextlost', contextLost)
    }
  }, [r.id])
  useEffect(() => {
    const sync = () => expand(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    const exit = (e) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', exit)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      window.removeEventListener('keydown', exit)
    }
  }, [])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (expanded) expand(false)
      else if (shell.current.requestFullscreen)
        await shell.current.requestFullscreen()
      else expand(true)
    } catch {
      expand(!expanded)
    }
  }
  const controls = [
    ['ArrowLeft', 'Carve left', <ArrowLeft />],
    ['ArrowRight', 'Carve right', <ArrowRight />],
    ['ArrowDown', 'Brake', 'BRAKE'],
    ['KeyX', 'Spin', 'SPIN'],
    ['Space', 'Jump', <ArrowUp />],
  ]
  const order = r.cars
    .map((c, i) => ({ ...c, i }))
    .sort((a, b) =>
      a.d >= snowLength && b.d >= snowLength ? a.t - b.t : b.d - a.d,
    )
  return (
    <div
      className={'summitGame' + (expanded ? ' summitExpanded' : '')}
      ref={shell}
    >
      <canvas
        ref={canvas}
        aria-label="Snowboarding down a snowy alpine mountain"
      />
      <div className="summitShade" />
      {!detailReady && !error && (
        <div className="summitLoading" role="status">
          Loading mountain detail…
        </div>
      )}
      <div className="summitHud" ref={hud}>
        <div className="summitBrand">
          <MountainSnow size={22} />
          <span>
            SUMMIT RUN<small data-zone>THE RIDGELINE</small>
          </span>
        </div>
        <div className="summitTimer">
          <span data-time>0.0s</span>
          <small>RUN TIME / 120s</small>
        </div>
        <div className="summitPosition">
          <strong data-position>1 / {r.names.length}</strong>
          <small>POSITION</small>
        </div>
        <div className="summitNotice" data-notice />
        <div className="summitSpeed">
          <strong data-speed>0</strong>
          <span>KM/H</span>
        </div>
        <div className="summitStyle">
          <strong data-score>0</strong>
          <small>STYLE POINTS</small>
        </div>
        <div className="summitProgress">
          <progress
            max={snowLength}
            value={0}
            aria-label="Distance down mountain"
          />
          <small>
            <span data-remaining>1,800 m</span> TO FINISH
          </small>
        </div>
      </div>
      <button
        className="summitExpand"
        aria-label={expanded ? 'Exit full screen' : 'Full screen'}
        onClick={fullscreen}
      >
        {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
      </button>
      {!r.done && r.i >= 0 && (
        <div className="summitControls">
          {controls.map(([k, label, icon]) => (
            <button
              key={k}
              aria-label={label}
              onPointerDown={(e) => {
                e.preventDefault()
                e.currentTarget.setPointerCapture(e.pointerId)
                keys.current.add(k)
              }}
              onPointerUp={() => keys.current.delete(k)}
              onPointerCancel={() => keys.current.delete(k)}
              onLostPointerCapture={() => keys.current.delete(k)}
              onContextMenu={(e) => e.preventDefault()}
            >
              {icon}
            </button>
          ))}
        </div>
      )}
      {!r.done && (
        <div className="summitHints">
          A / D carve · S brake · Space jump · X spin
          <em>Release spin near 180° or 360° to land</em>
        </div>
      )}
      {error && (
        <div className="summitResults" role="alert">
          <h2>Mountain unavailable</h2>
          <p>{error}</p>
        </div>
      )}
      {r.done && (
        <div className="summitResults" role="dialog" aria-label="Run results">
          <div className="summitResultsCard">
            <span className="summitEyebrow">THE MOUNTAIN HAS SPOKEN</span>
            <h2>
              {r.winners.length
                ? r.winners.map((i) => r.names[i]).join(' & ') +
                  ' takes the summit.'
                : 'One more run?'}
            </h2>
            <p>{r.message}</p>
            <div className="summitStandings">
              {order.map((c, j) => (
                <div key={c.i}>
                  <b>{j + 1}</b>
                  <span>
                    {r.names[c.i]}
                    {c.i === r.i ? ' · You' : ''}
                    <small>
                      {c.score} style points · {c.crashes} wipeouts
                    </small>
                  </span>
                  <strong>
                    {c.d >= snowLength
                      ? (c.t / 20).toFixed(2) + 's'
                      : Math.floor(c.d) + ' m'}
                  </strong>
                </div>
              ))}
            </div>
            {host ? (
              <button
                className="gold"
                disabled={busy || !!g.proposal || active.length < min}
                onClick={() => act('start')}
              >
                Ride again <ArrowUp size={18} />
              </button>
            ) : (
              <p>Waiting for the host to start another run</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
export function SnowLobby({ host, busy, count, min, blocked, start }) {
  const canvas = useRef(null),
    [error, setError] = useState(false),
    [ready, setReady] = useState(false)
  useEffect(() => {
    let s,
      frame,
      mounted = true
    try {
      s = snowScene(canvas.current, [], 0)
    } catch {
      setError(true)
      return
    }
    s.ready
      .then(() => {
        if (mounted) setReady(true)
      })
      .catch(() => {
        if (mounted) setError(true)
      })
    const c = { ...rider(), d: 12 }
    function loop(t) {
      s.draw(c, { preview: true, cars: [] }, -4000, t)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      mounted = false
      cancelAnimationFrame(frame)
      s.dispose()
    }
  }, [])
  return (
    <div className="summitLobby">
      <canvas
        ref={canvas}
        aria-label="Snowboarder overlooking the alpine valley"
      />
      <div className="summitLobbyShade" />
      <div className="summitLobbyCopy">
        <span className="summitEyebrow">
          CHIPS WITH CHAI / ALPINE SERIES 01
        </span>
        <h2>
          Summit
          <br />
          <em>Run.</em>
        </h2>
        <p>No roads. Just your line.</p>
        <div className="summitLobbyMeta">
          <span>
            1.8<small>KM DESCENT</small>
          </span>
          <span>
            1–6<small>RIDERS</small>
          </span>
          <span>
            120<small>SECONDS</small>
          </span>
        </div>
        <p className="summitLobbyHelp">
          Carve through powder, send it off the ridges, and leave your friends
          in the snow. Fastest finish wins.
        </p>
        <button
          className="gold"
          disabled={!host || busy || count < min || blocked || error || !ready}
          onClick={start}
        >
          {!ready && !error
            ? 'Loading mountain…'
            : host
              ? 'Drop in'
              : 'Waiting for host'}{' '}
          <ArrowUp size={18} />
        </button>
        <small>
          {error
            ? '3D graphics could not start. Try another browser.'
            : count + ' ready · Keyboard & touch controls'}
        </small>
      </div>
      <div className="summitLobbyCaption">
        FRESH TRACKS.
        <br />
        GOOD COMPANY.
      </div>
    </div>
  )
}
