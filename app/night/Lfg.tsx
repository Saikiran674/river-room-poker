import { useEffect, useRef, useState } from 'react'
import { Flag, Maximize2 } from 'lucide-react'
import { lfgRoad, lfgTime } from './lfg.mjs'
import { sendPose, onPose } from '../live-line'
import './arcade.css'
import './surf.css'
import './lfg.css'
// The road is the self-contained page in public/lfg. It stays loaded between races.
export default function Lfg({
  g, r, act, busy, soundOn, host, active, min, aim, err,
}) {
  const frame = useRef<HTMLIFrameElement>(null),
    live = useRef<any>(null),
    final = useRef<any>(null)
  const [ready, setReady] = useState(false),
    [room, showRoom] = useState(false)
  // A race fills the page. The room's controls are one button away.
  const [home, setHome] = useState(r?.done ? r.id : '')
  // The last racer sees the finish line for a moment before the results.
  const racing = !!r && (!r.done || home !== r.id),
    full = !!r && !room,
    voice = !!g.ps[g.me].voice
  live.current = { r, act }
  const tell = (m) =>
    frame.current?.contentWindow?.postMessage({ lfg: 1, ...m }, location.origin)
  // Phones only start sound inside a tap, and most taps here land outside the game's frame.
  const wake = () => {
    try {
      ;(frame.current?.contentWindow as any)?.LFG?.wake()
    } catch {}
  }
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== frame.current?.contentWindow ||
        !e.data?.lfg
      )
        return
      const { r, act } = live.current
      if (e.data.k === 'ready') setReady(true)
      else if (e.data.k === 'pose') sendPose(e.data.d)
      else if (e.data.k === 'room') showRoom(true)
      else if (e.data.k === 'ride' && r && !r.done && r.id === e.data.id) {
        if (e.data.v.done) final.current = e.data
        act('ride', e.data.v)
      }
    }
    window.addEventListener('message', hear)
    const deaf = onPose((name, d) => tell({ k: 'pose', name, d }))
    // A finishing time is repeated until the server has it.
    const again = setInterval(() => {
      const { r, act } = live.current,
        f = final.current
      if (f && r && !r.done && r.id === f.id && r.i >= 0 && !r.racers[r.i].done)
        act('ride', f.v)
    }, 1600)
    const taps = ['click', 'touchend', 'keydown']
    for (const t of taps) document.addEventListener(t, wake, true)
    return () => {
      window.removeEventListener('message', hear)
      for (const t of taps) document.removeEventListener(t, wake, true)
      clearInterval(again)
      deaf()
    }
  }, [])
  useEffect(() => {
    if (!r?.done) return
    const t = setTimeout(() => setHome(r.id), 2600)
    return () => clearTimeout(t)
  }, [r?.id, r?.done])
  useEffect(() => {
    if (!ready) return
    if (r && !r.done) {
      final.current = null
      tell({
        k: 'race',
        id: r.id,
        age: r.raceAge,
        seat: r.i,
        names: r.names,
        racers: r.racers,
        plans: r.plans,
      })
    }
  }, [ready, r?.id])
  useEffect(() => {
    if (ready && !racing) tell({ k: 'idle' })
  }, [ready, racing])
  useEffect(() => {
    if (ready && racing) tell({ k: 'racers', racers: r.racers })
  }, [ready, r])
  useEffect(() => {
    if (racing) showRoom(false)
  }, [r?.id])
  useEffect(() => {
    if (!full) return
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (racing) frame.current?.contentWindow?.focus()
    return () => {
      document.body.style.overflow = before
    }
  }, [full, r?.id])
  useEffect(() => {
    if (ready) tell({ k: 'sound', on: soundOn, voice, front: full && racing })
  }, [ready, soundOn, voice, full, racing])
  const names = r?.names || active.map((p) => p.name)
  const table = r
    ? r.racers
        .map((s, i) => ({ ...s, i }))
        .sort(
          (a, b) =>
            Number(!!a.left) - Number(!!b.left) || b.d - a.d || a.t - b.t,
        )
    : []
  return (
    <section className="arcA surfA lfgA">
      <div className="headA">
        <h2>LFG Night Racing</h2>
      </div>
      <div className="playersA">
        {names.map((n, j) => {
          const p = g.ps.find((p) => p.name === n)
          return (
            <button key={n} onClick={() => p && n !== g.ps[g.me].name && aim(n)}>
              <i className={'lfgTint t' + (j % 6)}>{p?.face}</i>
              {n}
              {p === g.ps[g.me] ? ' · You' : ''} {p?.reaction?.emoji}
            </button>
          )
        })}
      </div>
      <div className={'surfGame' + (full ? ' surfExpanded' : '')}>
        <iframe
          ref={frame}
          src="/lfg/index.html#room"
          title="LFG night racing game"
          allow="autoplay; fullscreen"
        />
        {!racing && (
          <div
            className="surfPanel"
            role={r ? 'dialog' : undefined}
            aria-label={r ? 'Race results' : undefined}
          >
            <div>
              {r ? (
                <>
                  <h3>
                    {r.winners.length
                      ? r.winners.map((i) => r.names[i]).join(' & ') +
                        (r.winners.length > 1 ? ' tie' : ' wins')
                      : 'No winner'}
                  </h3>
                  <p>{r.message}</p>
                  <ol className="surfTable">
                    {table.map((s, n) => (
                      <li key={s.i} className={s.i === r.i ? 'me' : ''}>
                        <b>{n + 1}</b>
                        <i className={'lfgTint t' + (s.i % 6)} />
                        <span>
                          {r.names[s.i]}
                          {(s.left || s.d < lfgRoad) && (
                            <small>{s.left ? 'Left early' : 'Out of time'}</small>
                          )}
                        </span>
                        <strong>
                          {s.d === lfgRoad
                            ? lfgTime(s.t)
                            : (s.d / 1000).toFixed(1) + ' km'}
                        </strong>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <>
                  <h3>First to the end of the coast.</h3>
                  <p>
                    45 seconds on the clock, and every gate adds 10. Run out and
                    your race is over.
                  </p>
                </>
              )}
              {host ? (
                <button
                  className="gold lfgGo"
                  disabled={busy || !ready || !!g.proposal || active.length < min}
                  onClick={() => {
                    wake()
                    act('start')
                  }}
                >
                  {!ready ? 'Loading the road…' : r ? 'Race again' : 'Start race'}{' '}
                  <Flag size={18} />
                </button>
              ) : (
                <p>Waiting for the host to start the race</p>
              )}
              {!r && (
                <small>
                  {active.length} ready · Arrow keys or WASD to drive, Space to
                  brake. Brake into a corner to drift. Touch buttons on phones.
                </small>
              )}
            </div>
          </div>
        )}
        {r && (room || !racing) && (
          <div className="surfTools">
            {room && racing && host && (
              <button
                onClick={() => {
                  if (confirm('End this race for everyone?')) act('abort')
                }}
              >
                End race
              </button>
            )}
            <button onClick={() => showRoom(!room)}>
              {room && <Maximize2 size={16} />}
              {room ? 'Full page' : 'Back to room'}
            </button>
          </div>
        )}
      </div>
      {err && <p role="alert">{err}</p>}
    </section>
  )
}
