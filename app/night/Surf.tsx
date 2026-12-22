import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Maximize2, Minimize2, Users, Waves } from 'lucide-react'
import { surfStops } from './surf.mjs'
import { sendPose, onPose } from '../live-line'
import './arcade.css'
import './surf.css'
// The ocean is the self-contained page in public/bigwave. It stays loaded between heats.
const stops = [
  ['30 ft', 'Mellow, pink morning light'],
  ['45 ft', 'Long, hollow barrels'],
  ['65 ft', 'Rain, lightning, rough water'],
  ['60 ft', 'Ramps for big airs, sharks'],
  ['90 ft', 'Night, glowing water, sharks'],
]
export default function Surf({
  g, r, act, busy, soundOn, host, active, min, aim, err,
}) {
  const frame = useRef<HTMLIFrameElement>(null),
    shell = useRef<HTMLDivElement>(null),
    live = useRef<any>(null),
    final = useRef<any>(null)
  const [ready, setReady] = useState(false),
    [stop, pick] = useState(r?.stop ?? 0),
    [expanded, expand] = useState(false),
    [room, showRoom] = useState(false)
  // A heat fills the page. The room's controls are one button away.
  const full = !!r && !room
  live.current = { r, act }
  const tell = (m) =>
    frame.current?.contentWindow?.postMessage(
      { bigwave: 1, ...m },
      location.origin,
    )
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== frame.current?.contentWindow ||
        !e.data?.bigwave
      )
        return
      const { r, act } = live.current
      if (e.data.k === 'ready') setReady(true)
      else if (e.data.k === 'pose') sendPose(e.data.d)
      else if (e.data.k === 'ride' && r && !r.done && r.id === e.data.id) {
        if (e.data.v.done) final.current = e.data
        act('ride', e.data.v)
      }
    }
    window.addEventListener('message', hear)
    const deaf = onPose((name, d) => tell({ k: 'pose', name, d }))
    // A finishing score is repeated until the server has it.
    const again = setInterval(() => {
      const { r, act } = live.current,
        f = final.current
      if (f && r && !r.done && r.id === f.id && r.i >= 0 && !r.surfers[r.i].done)
        act('ride', f.v)
    }, 1600)
    const resized = () => expand(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', resized)
    return () => {
      window.removeEventListener('message', hear)
      document.removeEventListener('fullscreenchange', resized)
      clearInterval(again)
      deaf()
    }
  }, [])
  useEffect(() => {
    if (!ready) return
    if (r && !r.done) {
      final.current = null
      tell({
        k: 'heat',
        id: r.id,
        seed: r.seed,
        stop: r.stop,
        seconds: r.seconds,
        age: r.raceAge,
        seat: r.i,
        names: r.names,
        surfers: r.surfers,
      })
    } else if (r) tell({ k: 'over' })
  }, [ready, r?.id, r?.done])
  useEffect(() => {
    if (ready && !r) tell({ k: 'idle', stop })
  }, [ready, !r, stop])
  useEffect(() => {
    if (ready && r && !r.done) tell({ k: 'scores', surfers: r.surfers })
  }, [ready, r])
  useEffect(() => {
    if (r && !r.done) showRoom(false)
  }, [r?.id])
  useEffect(() => {
    if (!full) return
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
    }
  }, [full])
  useEffect(() => {
    if (ready) tell({ k: 'sound', on: soundOn })
  }, [ready, soundOn])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (shell.current?.requestFullscreen)
        await shell.current.requestFullscreen()
      else expand(!expanded)
    } catch {
      expand(!expanded)
    }
    frame.current?.contentWindow?.focus()
  }
  const riding = r && !r.done,
    names = r?.names || active.map((p) => p.name)
  const table = r
    ? r.surfers
        .map((s, i) => ({ ...s, i }))
        .sort((a, b) => Number(!!a.left) - Number(!!b.left) || b.score - a.score)
    : []
  const picker = (
    <div className="surfStops" role="group" aria-label="Choose a wave">
      {surfStops.map((name, i) => (
        <button
          key={name}
          type="button"
          className={'surfStop s' + i}
          aria-pressed={i === stop}
          onClick={() => pick(i)}
        >
          <b>{name}</b>
          <small>{stops[i][0]}</small>
        </button>
      ))}
    </div>
  )
  const go = host ? (
    <button
      className="gold"
      disabled={busy || !ready || !!g.proposal || active.length < min}
      onClick={() => act('start', undefined, { stop })}
    >
      {!ready ? 'Loading the ocean…' : r ? 'Surf again' : 'Paddle out'}{' '}
      <ArrowUp size={18} />
    </button>
  ) : (
    <p>Waiting for the host to pick a wave</p>
  )
  return (
    <section className="arcA surfA">
      <div className="headA">
        <h2>Big Wave</h2>
        {riding && host && (
          <button
            onClick={() => {
              if (confirm('End this heat for everyone?')) act('abort')
            }}
          >
            End heat
          </button>
        )}
      </div>
      <div className="playersA">
        {names.map((n, j) => {
          const p = g.ps.find((p) => p.name === n)
          return (
            <button key={n} onClick={() => p && n !== g.ps[g.me].name && aim(n)}>
              <i className={'surfTint t' + (j % 6)}>{p?.face}</i>
              {n}
              {p === g.ps[g.me] ? ' · You' : ''} {p?.reaction?.emoji}
            </button>
          )
        })}
      </div>
      <div
        ref={shell}
        className={'surfGame' + (full || expanded ? ' surfExpanded' : '')}
      >
        <iframe
          ref={frame}
          src="/bigwave/index.html#room"
          title="Big Wave surfing game"
          allow="autoplay; fullscreen"
        />
        {!riding && (
          <div className="surfPanel" role={r ? 'dialog' : undefined} aria-label={r ? 'Heat results' : undefined}>
            <div>
              {r ? (
                <>
                  <h3>
                    {r.winners.length
                      ? r.winners.map((i) => r.names[i]).join(' & ') +
                        (r.winners.length > 1 ? ' share the wave' : ' wins the heat')
                      : 'Nobody caught it'}
                  </h3>
                  <ol className="surfTable">
                    {table.map((s) => (
                      <li key={s.i} className={s.i === r.i ? 'me' : ''}>
                        <i className={'surfTint t' + (s.i % 6)} />
                        <span>
                          {r.names[s.i]}
                          <small>
                            {s.left
                              ? 'Left early'
                              : (s.best ? 'Best move ' + s.best + ' · ' : '') +
                                (s.boards
                                  ? s.boards + (s.boards > 1 ? ' boards left' : ' board left')
                                  : 'Out of boards')}
                          </small>
                        </span>
                        <strong>{s.score.toLocaleString()}</strong>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <>
                  <h3>One wave. Everyone on it.</h3>
                  <p>
                    <Waves size={16} /> 90 seconds, three boards each. Highest
                    score wins.
                  </p>
                </>
              )}
              {host && picker}
              {host && <p>{stops[stop][1]}</p>}
              {go}
              {!r && (
                <small>
                  {active.length} ready · Arrow keys steer, Space jumps, Shift
                  burns flow. Touch works too.
                </small>
              )}
            </div>
          </div>
        )}
        {ready && (
          <div className="surfTools">
            {r && (
              <button
                onClick={async () => {
                  if (!room && document.fullscreenElement)
                    await document.exitFullscreen().catch(() => {})
                  showRoom(!room)
                  frame.current?.contentWindow?.focus()
                }}
              >
                {room ? <Maximize2 size={16} /> : <Users size={16} />}
                {room ? 'Full page' : 'Room'}
              </button>
            )}
            {!room && (
              <button
                aria-label={expanded ? 'Exit full screen' : 'Full screen'}
                onClick={fullscreen}
              >
                {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            )}
          </div>
        )}
      </div>
      {err && <p role="alert">{err}</p>}
    </section>
  )
}
