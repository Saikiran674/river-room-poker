import {output} from '../../audio-mix'
import { useRef, useEffect, useState } from 'react'
import { stadium } from './stadium.mjs'
import { clamp, runup } from './match.mjs'
import './match.css'

function sound(ctx, freq, duration) {
  if (!ctx) return
  const osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(output(ctx))
  osc.frequency.value = freq
  osc.frequency.exponentialRampToValueAtTime(
    freq * 0.4,
    ctx.currentTime + duration,
  )
  gain.gain.value = 0.13
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  osc.start()
  osc.stop(ctx.currentTime + duration)
}
export default function Cricket({ r, act, soundOn }) {
  const root = useRef(null),
    clock = useRef({}),
    live = useRef(null),
    meter = useRef(null),
    ear = useRef(null)
  const [line, place] = useState(0),
    [length, setLength] = useState(4),
    [pace, speed] = useState(120),
    [spin, turn] = useState(0),
    [aim, point] = useState(0),
    [loft, lift] = useState(false),
    [failed, fail] = useState(false),
    [playing, play] = useState(false),
    [sent, lock] = useState(false)
  const toss = r.phase === 'toss',
    batting = r.i === r.bat,
    bowling = r.i === 1 - r.bat,
    flight = r.flight
  const settings = { line, length, pace, spin, aim, bowling, seat: r.i }
  function enable() {
    if (!soundOn || !window.AudioContext) return
    ear.current ??= new AudioContext()
    ear.current.resume().catch(() => {})
  }
  function swing() {
    if (
      !batting ||
      !flight ||
      clock.current.sent ||
      clock.current.key !== flight.at
    )
      return
    enable()
    const time = performance.now() - clock.current.start
    if (time < runup || time > flight.contact + 380) return
    clock.current.sent = true
    clock.current.swing = time
    lock(true)
    act('swing', { time, aim, loft })
  }
  live.current = { r, settings, act, swing, soundOn }
  useEffect(() => {
    const onKey = (e) => {
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) ||
        e.target.isContentEditable ||
        document.querySelector('[role=dialog]')
      )
        return
      const { r, swing } = live.current
      if (r.i !== r.bat || r.done) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) swing()
      }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault()
        point((v) => clamp(v + (e.code === 'ArrowLeft' ? -10 : 10), -80, 80))
      }
      if (e.code === 'KeyL' && !e.repeat) lift((x) => !x)
    }
    window.addEventListener('keydown', onKey)
    let stage
    try {
      stage = stadium(root.current)
    } catch {
      fail(true)
      window.removeEventListener('keydown', onKey)
      return
    }
    let raf,
      prev = 0,
      cache = ''
    function frame(now) {
      raf = requestAnimationFrame(frame)
      const { r, settings, act, soundOn } = live.current
      const last = r.last,
        flight = r.flight
      const d = flight || last?.d
      let c = clock.current
      if (d && c.key !== d.at) {
        c = clock.current = { key: d.at, start: now, sent: false }
        lock(false)
        play(true)
      }
      let ms = d ? now - c.start : 0,
        f = 0,
        result = null
      if (d && ms >= d.contact) {
        if (!flight) {
          result = last
          if (!c.hit) {
            c.hit = now
            if (soundOn)
              sound(
                ear.current,
                result.wicket ? 180 : result.stop ? 520 : 95,
                0.14,
              )
          }
          f = clamp((now - c.hit) / (result.stop ? 1550 : 580), 0, 1)
          ms = d.contact + now - c.hit
        } else {
          if (r.bat === r.i && !c.sent && ms > d.contact + 370) {
            c.sent = true
            lock(true)
            act('leaveBall')
          }
          ms = Math.min(ms, d.contact + 120)
        }
      }
      if (d && !c.bounced && ms >= runup + 1800 * d.bounce) {
        c.bounced = true
        if (soundOn) sound(ear.current, 200, 0.075)
      }
      if (f === 1 && !c.over) {
        c.over = true
        play(false)
      }
      if (meter.current && d)
        meter.current.style.width =
          clamp(((ms - runup) / (d.contact - runup)) * 88, 0, 100) + '%'
      if (c.over || !d) {
        const key = JSON.stringify([settings, r.delivery, r.phase])
        if (cache === key && now - prev < 400) return
        cache = key
        stage.draw(
          null,
          0,
          null,
          0,
          r.bat ?? 0,
          { ...settings, line: -settings.line },
          undefined,
        )
      } else {
        if (now - prev < 14) return
        stage.draw(
          d,
          ms,
          result,
          f,
          flight ? r.bat : last.b,
          settings,
          c.swing ?? result?.shot?.time,
        )
      }
      prev = now
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
      stage.dispose()
      ear.current?.close()
    }
  }, [])
  function aimPitch(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    place(clamp((e.clientX - rect.left) / rect.width - 0.5, -0.46, 0.46))
    setLength(
      clamp(
        0.65 + 6.85 * (1 - (e.clientY - rect.top) / rect.height),
        0.65,
        7.5,
      ),
    )
  }
  const replay = playing && !flight
  return (
    <div className="cric" onPointerDown={enable}>
      <div className="scoreboard">
        {r.names.map((name, i) => (
          <div key={name} className={i === r.bat ? 'striking' : ''}>
            <b>
              {name} {i === r.bat ? '🏏' : ''}
            </b>{' '}
            <strong>
              {r.runs[i]}/{r.wickets[i]}
            </strong>{' '}
            <small>
              {Math.floor(r.balls[i] / 6)}.{r.balls[i] % 6} ov
            </small>
          </div>
        ))}
        <span>
          {r.innings === 2
            ? 'Target ' + (r.runs[1 - r.bat] + 1)
            : r.overs + ' OV · ' + r.lives + ' WKT'}
        </span>
      </div>
      <div className="arena" onPointerDown={swing}>
        <div ref={root} className="scene" />
        {failed && <p>Enable WebGL 2 in your browser to play cricket.</p>}
        <div className="feed">
          {r.history.slice(-6).map((x, j) => (
            <span key={j} className={'hit' + x.symbol}>
              {x.symbol}
            </span>
          ))}
        </div>
        {flight && <div className="delivery">{flight.pace} km/h</div>}
        {replay && (
          <div className="callout">
            {r.last.label}
            <small>{r.last.timing}</small>
          </div>
        )}
        {flight && batting && (
          <div className="timing">
            <div ref={meter} />
          </div>
        )}
      </div>
      {toss ? (
        r.i === r.turn ? (
          <div className="rowN">
            <b>You won the toss</b>
            <button onClick={() => act('bat')}>Bat first</button>
            <button onClick={() => act('bowl')}>Bowl first</button>
          </div>
        ) : (
          <p>{r.message}</p>
        )
      ) : (
        !r.done &&
        !failed && (
          <div className="pitchControls">
            {r.i < 0 ? (
              'Watching · ' + r.names[r.bat] + ' batting'
            ) : replay ? (
              'Replay · ' + r.last.d.pace + ' km/h'
            ) : bowling ? (
              flight ? (
                'Waiting for the shot…'
              ) : (
                <>
                  <div>
                    <small>Line & length · {length.toFixed(1)} m</small>
                    <button
                      className="pitchPad"
                      aria-label="Set line and length"
                      onPointerDown={aimPitch}
                      onPointerMove={(e) => {
                        if (e.buttons) aimPitch(e)
                      }}
                    >
                      <span
                        style={{
                          left: (line + 0.5) * 100 + '%',
                          top: (1 - (length - 0.65) / 6.85) * 100 + '%',
                        }}
                      />
                    </button>
                  </div>
                  <label>
                    Speed · {pace} km/h
                    <input
                      type="range"
                      min={85}
                      max={150}
                      value={pace}
                      onChange={(e) => speed(+e.target.value)}
                    />
                  </label>
                  <div>
                    <small>Spin</small>
                    <div className="segments">
                      {['Left', 'Straight', 'Right'].map((x, i) => (
                        <button
                          key={x}
                          aria-pressed={spin === i - 1}
                          onClick={() => turn(i - 1)}
                        >
                          {x}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    className="gold"
                    onClick={() =>
                      act('deliver', { line: -line, length, pace, spin: -spin })
                    }
                  >
                    Bowl
                  </button>
                </>
              )
            ) : (
              <>
                <label>
                  Shot direction · {aim}°
                  <input
                    aria-label="Shot direction"
                    type="range"
                    min={-80}
                    max={80}
                    value={aim}
                    onChange={(e) => point(+e.target.value)}
                  />
                </label>
                <div className="segments">
                  <button aria-pressed={!loft} onClick={() => lift(false)}>
                    Drive
                  </button>
                  <button aria-pressed={loft} onClick={() => lift(true)}>
                    Loft
                  </button>
                </div>
                <button
                  className="gold swing"
                  disabled={!flight || sent}
                  onPointerDown={swing}
                  onClick={swing}
                >
                  {sent && flight ? 'Played' : 'Swing · Space'}
                </button>
              </>
            )}
          </div>
        )
      )}
      {!toss && !r.done && !replay && (
        <small>
          {batting
            ? '← → Aim · L Toggle loft · Swing when the meter reaches gold'
            : bowling
              ? 'Tap the pad to move the turquoise ring. Shorter balls bounce higher.'
              : ''}
        </small>
      )}
    </div>
  )
}
