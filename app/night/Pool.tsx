import {output} from '../audio-mix'
import { useState, useLayoutEffect, useRef, useMemo } from 'react'
import { ChevronLeft, ChevronRight, CircleHelp, X, Target } from 'lucide-react'
import {
  simulate,
  free,
  cleared,
  pockets,
  poolStart,
  FPS,
  group,
  R,
  STROKE,
} from './pool.mjs'
import { render, point, colors } from './poolArt.mjs'
import './pool.css'
import TurnClock from './TurnClock'
function Spin({ spin, setSpin }) {
  const [open, toggle] = useState(false)
  function mark(e) {
    const b = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - b.left - b.width / 2) / (b.width * 0.4),
      y = (b.top + b.height / 2 - e.clientY) / (b.height * 0.4)
    const len = Math.max(1, Math.hypot(x, y))
    setSpin({ x: x / len, y: y / len })
  }
  const dot = (
    <i style={{ left: 50 + spin.x * 40 + '%', top: 50 - spin.y * 40 + '%' }} />
  )
  return (
    <div className="cueControl">
      <button
        aria-label="Cue spin"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <span className="spinBall">{dot}</span>Spin
      </button>
      {open && (
        <section className="spinBox" aria-label="Spin options">
          <span>Strike the cue ball</span>
          <button onClick={() => setSpin({ x: 0, y: 1 })}>Top</button>
          <div>
            <button onClick={() => setSpin({ x: -1, y: 0 })}>Left</button>
            <button
              aria-label="Set cue contact point"
              className="spinBall"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                mark(e)
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) mark(e)
              }}
            >
              {dot}
            </button>
            <button onClick={() => setSpin({ x: 1, y: 0 })}>Right</button>
          </div>
          <button onClick={() => setSpin({ x: 0, y: -1 })}>Back</button>
          <div>
            <button onClick={() => setSpin({ x: 0, y: 0 })}>Center</button>
            <button className="gold" onClick={() => toggle(false)}>
              Done
            </button>
          </div>
        </section>
      )}
    </div>
  )
}

let ctx
function unlock() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {}
}
function tap(kind) {
  if (!ctx || ctx.state !== 'running') return
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime
  const pot = kind === 'pot'
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(pot ? 340 : 1280, t)
  osc.frequency.exponentialRampToValueAtTime(pot ? 64 : 460, t + 0.055)
  gain.gain.setValueAtTime(0.12, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + (pot ? 0.23 : 0.07))
  osc.connect(gain)
  gain.connect(output(ctx))
  osc.start()
  osc.stop(t + 0.25)
}
function initialAim(r, cue) {
  if (!r?.count || r.done) return 0
  const side = r.sides[r.turn],
    eight = cleared(r.balls, side)
  const objects = r.balls.filter((b) => b?.n)
  const distance = (b) => Math.hypot(b.x - cue.x, b.y - cue.y)
  const targets = objects
    .filter((b) => (eight ? b.n === 8 : side ? group(b.n) === side : b.n !== 8))
    .sort((a, b) => distance(a) - distance(b))
  const best =
    targets.find((b) =>
      objects.every((other) => {
        if (other === b) return true
        const u = (b.x - cue.x) / distance(b),
          v = (b.y - cue.y) / distance(b)
        const x = other.x - cue.x,
          y = other.y - cue.y,
          t = x * u + y * v
        return t <= 0 || t >= distance(b) || Math.abs(x * v - y * u) >= 2 * R
      }),
    ) || targets[0]
  return best ? Math.atan2(best.y - cue.y, best.x - cue.x) : 0
}
export default function Pool({
  g,
  r,
  host,
  act,
  busy,
  aim,
  err,
  soundOn,
  help,
  active,
}) {
  const canvas = useRef(null),
    dragging = useRef(false),
    sound = useRef(soundOn)
  sound.current = soundOn
  const [spin, setSpin] = useState({ x: 0, y: 0 })
  const lobby = !r
  const game = useMemo(() => {
    if (r) return r
    const temp = {}
    poolStart(temp)
    return temp
  }, [])
  const [portrait, rotate] = useState(
    () => window.innerWidth < 650 && innerHeight > innerWidth,
  )
  const [angle, setAngle] = useState(() => initialAim(r, game.balls[0])),
    [power, setPower] = useState(r?.count ? 53 : 98)
  const [placing, place] = useState(!!r?.hand),
    [cue, moveCue] = useState(game.balls[0])
  const [call, nominate] = useState(-1),
    [rules, show] = useState(false),
    [warning, warn] = useState('')
  const [rolling, roll] = useState(!!r?.shot && r.elapsed < r.shot.duration)
  const playing = !lobby && !rolling && !r.done && r.turn === r.i
  const choosing = playing && cleared(r.balls, r.sides[r.i])
  const ready = playing && !placing && (!choosing || call >= 0)
  const turn = rolling ? r.shot.by : r?.turn
  const sides = rolling ? r.shot.sides : game.sides
  const names = r?.names || active.map((p) => p.name)
  const balls = [cue, ...game.balls.slice(1)]
  const view = useRef(portrait)
  view.current = portrait
  useLayoutEffect(() => {
    const resize = () => rotate(innerWidth < 650 && innerHeight > innerWidth)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  useLayoutEffect(() => {
    if (!rolling) return
    const { start, angle, power } = r.shot,
      frames = []
    const { events } = simulate(start, angle, power, frames, r.shot.spin)
    const began = performance.now() - Math.max(0, r.elapsed - 90)
    let id,
      index = 0,
      hit = false
    function draw() {
      const elapsed = performance.now() - began
      if (elapsed < STROKE) {
        render(canvas.current, start, {
          portrait: view.current,
          aim: true,
          angle,
          power: power * (1 - elapsed / STROKE),
          side: r.shot.sides[r.shot.by],
        })
        id = requestAnimationFrame(draw)
        return
      }
      if (!hit && sound.current && elapsed < STROKE + 60) tap('clack')
      hit = true
      const t = Math.floor(((elapsed - STROKE) * FPS) / 1000)
      if (t >= frames.length) {
        roll(false)
        return
      }
      while (index < events.length && events[index][0] <= t) {
        const [at, kind] = events[index++]
        if (sound.current && t - at < 4) tap(kind)
      }
      render(canvas.current, frames[t], { portrait: view.current })
      id = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(id)
  }, [rolling])
  useLayoutEffect(() => {
    if (!rolling)
      render(canvas.current, balls, {
        angle,
        power,
        spin,
        aim: ready,
        hand: playing && placing,
        side: sides[turn],
        call,
        selecting: choosing && !placing,
        portrait,
      })
  }, [spin, angle, power, rolling, placing, cue, call, portrait, playing])
  function pointAt(e, down) {
    if (!playing || busy || (!down && !dragging.current)) return
    const [x, y] = point(canvas.current, e, portrait)
    if (down) {
      if (soundOn) unlock()
      if (choosing && !placing) {
        const hole = pockets.findIndex(
          ([a, b]) => Math.hypot(a - x, b - y) < 45,
        )
        if (hole >= 0) {
          nominate(hole)
          return
        }
      }
      canvas.current.setPointerCapture(e.pointerId)
      dragging.current = true
    }
    if (placing) {
      if (free(balls, x, y)) {
        moveCue({ x, y, n: 0 })
        warn('')
      } else warn('Choose a clear spot')
    } else if (Math.hypot(y - cue.y, x - cue.x) > 8)
      setAngle(Math.atan2(y - cue.y, x - cue.x))
  }
  const nudge = (d) =>
    setAngle((a) => Math.atan2(Math.sin(a + d), Math.cos(a + d)))
  function fire() {
    if (!ready || busy) return
    if (soundOn) unlock()
    act('shoot', { spin, angle, power, x: cue.x, y: cue.y, call })
  }
  const result = r?.done && !rolling
  const canStart = active.length === 2 && !g.proposal && !busy
  function seat(i) {
    const name = names[i],
      p = g.ps.find((v) => v.name === name)
    const side = sides[i],
      set = rolling ? r.shot.start : balls
    return (
      <button
        className={'poolSeat ' + (turn === i ? 'atCue' : '')}
        disabled={!name || name === g.ps[g.me].name}
        onClick={() => aim(name)}
      >
        <b>{p?.reaction?.emoji || p?.face || '+'}</b>
        <span>
          <strong>
            {name || 'Open seat'}
            {name === g.ps[g.me].name ? ' · You' : ''}
          </strong>
          {side ? (
            <span className="poolRack" aria-label={side}>
              {Array.from({ length: 7 }, (_, k) => {
                const n = (side === 'Solids' ? 1 : 9) + k
                return (
                  <i
                    key={n}
                    style={{
                      background: !set[n]
                        ? '#ffffff18'
                        : n < 8
                          ? colors[n]
                          : 'linear-gradient(white 19%, ' +
                            colors[n - 8] +
                            ' 19% 81%,white 81%)',
                    }}
                  />
                )
              })}
            </span>
          ) : null}
          <small>
            {p?.offline
              ? 'Offline'
              : !name
                ? 'Share your invite'
                : side
                  ? cleared(set, side)
                    ? 'On the 8'
                    : side
                  : 'Open table'}
          </small>
        </span>
      </button>
    )
  }
  const message =
    err ||
    (lobby
      ? g.solo
        ? 'Chintu is ready'
        : 'Invite a friend to play'
      : rolling
        ? 'Balls in motion'
        : result
          ? r.message
          : playing
            ? placing
              ? warning ||
                (r.message.startsWith('Shot clock')
                  ? 'Time up · Place cue ball'
                  : 'Place the cue ball')
              : choosing && call < 0
                ? 'Tap a pocket for the 8'
                : !r.count
                  ? 'Your break · Tap the felt to aim'
                  : 'Your turn · ' + r.message
            : (r.i < 0 ? 'Watching · ' : '') +
              names[turn] +
              (g.thinking ? ' is lining up a shot · ' : ' to shoot · ') +
              r.message)
  return (
    <section className="poolRoom">
      <div className="poolScore">
        {seat(0)}
        <div className="poolTitle">
          <b>8</b>
          <span>8-Ball Pool</span>
        </div>
        {seat(1)}
      </div>
      <div className="poolCloth">
        <canvas
          ref={canvas}
          className={portrait ? 'vertical' : ''}
          aria-label="Pool table. Tap or drag to aim."
          tabIndex={0}
          onPointerDown={(e) => pointAt(e, true)}
          onPointerMove={(e) => pointAt(e, false)}
          onLostPointerCapture={() => (dragging.current = false)}
          onKeyDown={(e) => {
            if (!ready) return
            if (
              ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(
                e.key,
              )
            )
              e.preventDefault()
            if (e.key === ' ') fire()
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
              nudge(
                (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.001 : 0.006),
              )
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
              setPower((v) =>
                Math.max(1, Math.min(100, v + (e.key === 'ArrowUp' ? 2 : -2))),
              )
          }}
        />
        {result && (
          <div className="poolWin">
            <small>🏆 RACK WINNER</small>
            <h2>{names[r.winners[0]]} wins!</h2>
            <strong>{r.message}</strong>
            {!r.commentary?.pendingAI && !r.commentary?.roast && (
              <p>{r.commentary?.praise}</p>
            )}
            {!r.commentary?.pendingAI && r.commentary?.roast && (
              <p>
                {r.commentary.roast.name}, {r.commentary.roast.line}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="poolPanel">
        <div className="poolInfo">
          <button onClick={() => show(true)} aria-label="Pool rules">
            <CircleHelp /> Rules
          </button>
          <strong role="status">{message}</strong>
          {r && !result && !rolling && <TurnClock r={r} />}
          {host && r && !r.done ? (
            <button
              onClick={() =>
                confirm('End this rack without scores?') && act('abort')
              }
            >
              End rack
            </button>
          ) : (
            <span />
          )}
        </div>
        {lobby || result ? (
          host ? (
            <button
              className="gold"
              disabled={!canStart}
              onClick={() => {
                if (soundOn) unlock()
                act('start')
              }}
            >
              {active.length < 2
                ? 'Waiting for 1 more'
                : result
                  ? 'Play again'
                  : 'Start game'}
            </button>
          ) : (
            <small>Waiting for the host to start</small>
          )
        ) : playing && placing ? (
          <button
            className="gold"
            onClick={() => {
              setAngle(initialAim(r, cue))
              place(false)
              warn('')
            }}
          >
            Confirm position
          </button>
        ) : (
          <div className="poolActions">
            {playing && r.hand && (
              <button onClick={() => place(true)}>Move</button>
            )}
            <button
              aria-label="Aim left"
              disabled={!ready}
              onClick={() => nudge(-0.003)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Aim right"
              disabled={!ready}
              onClick={() => nudge(0.003)}
            >
              <ChevronRight />
            </button>
            {playing && <Spin {...{ spin, setSpin }} />}
            <label>
              Power <output>{power}%</output>
              <input
                aria-label="Shot power"
                type="range"
                min="1"
                max="100"
                value={power}
                disabled={!playing}
                onChange={(e) => setPower(+e.target.value)}
              />
            </label>
            <button className="gold" disabled={!ready || busy} onClick={fire}>
              <Target /> Shoot
            </button>
          </div>
        )}
      </div>
      {rules && (
        <div className="overlay">
          <section role="dialog" aria-label="Pool rules" className="dialog">
            <button
              className="x"
              aria-label="Close rules"
              onClick={() => show(false)}
            >
              <X />
            </button>
            <h2>8-Ball Pool</h2>
            <p>{help}</p>
            <p>
              Tap Spin to set a contact point. Top follows the target, Back
              draws the cue ball back, and Left or Right alters cushion
              rebounds. Spin resets each shot.
            </p>
            <p>
              Tap or drag to aim. Gold shows the target path, white shows the
              cue deflection. Red means the first ball is illegal.
            </p>
            <p>
              With the table focused, use left and right to aim, Shift for fine
              adjustments, up and down for power and Space to shoot.
            </p>
          </section>
        </div>
      )}
    </section>
  )
}
