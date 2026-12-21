import {volume} from '../audio-mix'
import Tambola, { TambolaLobby } from './Tambola'
import { useState, useEffect, useMemo, lazy, Suspense } from 'react'
import { Chess } from 'chess.js'
import { CircleHelp, X, Dices } from 'lucide-react'
import { links } from './sports.mjs'
const Bowl = lazy(() => import('./Bowl'))
const Snow = lazy(() => import('./Snow'))
const SnowLobby = lazy(() => import('./Snow').then(m=>({default:m.SnowLobby})))
const Drive = lazy(() => import('./Drive'))
const RacingLobby = lazy(() => import('./Drive').then(m=>({default:m.RacingLobby})))
import './arcade.css'
const array = (n) => Array.from({ length: n }, (_, i) => i)
const colors = [
  '#ff606f',
  '#44beff',
  '#ffcf48',
  '#50ed9b',
  '#bc87ff',
  '#ff9358',
]
function Royal({ r, act, own }) {
  const game = useMemo(() => new Chess(r.fen), [r.fen])
  const [from, pick] = useState(''),
    [to, promote] = useState('')
  const legal = from ? game.moves({ square: from, verbose: true }) : []
  const play = (to, promotion = 'q') => {
    act('move', { from, to, promotion })
    pick('')
    promote('')
  }
  const black = r.i === 1 - r.white
  return (
    <>
      <div className="aBoard chessBoard">
        {array(64).map((k) => {
          const j = black ? 63 - k : k,
            col = j % 8,
            row = j >> 3,
            sq = 'abcdefgh'[col] + (8 - row),
            p = game.get(sq),
            can = legal.find((m) => m.to === sq)
          return (
            <button
              key={sq}
              className={[
                (row + col) % 2 ? 'dark' : '',
                r.last?.includes(sq) ? 'recent' : '',
                from === sq ? 'chosen' : '',
                can ? 'legal' : '',
                p?.type === 'k' && p.color === game.turn() && game.inCheck()
                  ? 'check'
                  : '',
              ].join(' ')}
              aria-label={sq + (p ? ' ' + p.color + p.type : '')}
              onClick={() => {
                if (!own) return
                if (can) {
                  if (can.promotion) promote(sq)
                  else play(sq)
                } else pick(p?.color === game.turn() && sq !== from ? sq : '')
              }}
            >
              {k % 8 === 0 && <i>{8 - row}</i>}
              {k > 55 && <small>{sq[0]}</small>}
              {p && (
                <span key={p.color + p.type} className={p.color}>
                  {'♟♜♞♝♛♚'['prnbqk'.indexOf(p.type)]}
                </span>
              )}
            </button>
          )
        })}
        {to && (
          <div className="promote">
            {['q', 'r', 'b', 'n'].map((p, j) => (
              <button key={p} onClick={() => play(to, p)}>
                {['Queen', 'Rook', 'Bishop', 'Knight'][j]}
              </button>
            ))}
            <button onClick={() => promote('')}>Cancel</button>
          </div>
        )}
      </div>
      <div className="aPanel">
        <b>White · {r.names[r.white]}</b>
        <b>Black · {r.names[1 - r.white]}</b>
        <p>
          {r.moves.slice(-10).join('  ') || 'Select a piece to see its moves.'}
        </p>
      </div>
    </>
  )
}
function at(n) {
  const row = Math.floor((n - 1) / 10),
    col = (n - 1) % 10
  return [(row % 2 ? 9 - col : col) * 10 + 5, 95 - row * 10]
}
function Snake({ r, act, own }) {
  const roll = r.roll,
    [spots, put] = useState(r.spots)
  useEffect(() => {
    if (!roll || !r.wait) {
      put(r.spots)
      return
    }
    const timers = array(roll.die + 1).map((j) =>
      setTimeout(
        () =>
          put(
            r.spots.map((v, i) =>
              i !== roll.i
                ? v
                : j === roll.die
                  ? v
                  : Math.min(100, roll.from + j + 1),
            ),
          ),
        150 + j * 94,
      ),
    )
    return () => timers.forEach(clearTimeout)
  }, [roll?.no])
  return (
    <>
      <div className="aBoard snakesBoard">
        {array(100).map((j) => {
          const [x, y] = at(j + 1)
          return (
            <div
              className="aCell"
              key={j}
              style={{
                left: x - 5 + '%',
                top: y - 5 + '%',
                background: ['#114b53', '#17656a', '#277977', '#19595c'][
                  (((x + y * 2) / 10) % 4) | 0
                ],
              }}
            >
              {j + 1}
            </div>
          )
        })}
        <svg viewBox="0 0 100 100">
          {Object.entries(links).map(([s, t]) => {
            const [x, y] = at(+s),
              [a, b] = at(t),
              d = Math.hypot(x - a, y - b),
              giant = +s === 99,
              curve = giant
                ? `M0 0 C${d*.12} -9 ${d*.2} 9 ${d/3} 0 S${d*.54} -9 ${d*2/3} 0 S${d*.88} 9 ${d} 0`
                : `M0 0C${d*.35} -9 ${d*.6} 9 ${d} 0`
            return (
              <g
                key={s}
                data-snake={+s > t ? `${s}-${t}` : undefined}
                transform={
                  'translate(' +
                  x +
                  ' ' +
                  y +
                  ') rotate(' +
                  (Math.atan2(b - y, a - x) * 180) / Math.PI +
                  ')'
                }
              >
                {+s < t ? (
                  <g stroke="#ffcf75" strokeWidth=".84">
                    <path d={'M0 -1.8h' + d + 'M0 1.8h' + d} />
                    {array(Math.floor(d / 3)).map((j) => (
                      <path key={j} d={'M' + (j * 3 + 1) + ' -1.8v3.6'} />
                    ))}
                  </g>
                ) : (
                  <>
                    {[
                      [giant ? '#681e1c' : '#550f3c', giant ? 4.4 : 3],
                      [giant ? '#ed6549' : '#ff6585', giant ? 3.6 : 2.4],
                      [giant ? '#ffd090' : '#ffcad0', giant ? 1.5 : 1],
                    ].map(([stroke, w], j) => (
                      <path
                        key={j}
                        stroke={stroke}
                        strokeWidth={w}
                        strokeDasharray={j === 2 ? '1 2' : undefined}
                        fill="none"
                        d={curve}
                      />
                    ))}
                    <ellipse rx={giant ? 3.4 : 2.5} ry={giant ? 2.7 : 2} fill={giant ? "#ed6549" : "#fc5876"} />
                    <circle cx="-1" cy="-.85" r=".55" />
                    <circle cx="-1" cy=".85" r=".55" />
                  </>
                )}
              </g>
            )
          })}
        </svg>
        {spots.map((n, j) => {
          const [x, y] = n ? at(n) : [5, 95]
          return (
            <span
              className="pawnA"
              key={j}
              style={{
                left: x + ((j % 3) - 1) * 1.95 + '%',
                top: y + (Math.floor(j / 3) - 0.5) * 2 + '%',
                background: colors[j],
              }}
            >
              {j + 1}
            </span>
          )
        })}
      </div>
      <div className="aPanel">
        <div key={roll?.no} className="dieA">
          {'⚀⚁⚂⚃⚄⚅'[(roll?.die || 1) - 1]}
        </div>
        <button className="gold" disabled={!own} onClick={() => act('roll')}>
          <Dices />
          Roll dice
        </button>
      </div>
    </>
  )
}
const components = {
  snakes: Snake,
  chess: Royal,
  racing: Drive,
  snow: Snow,
  tambola: Tambola,
  bowling: Bowl,
}
export default function Arcade(props) {
  const { g, r, host, act, busy, aim, err, help, active, title, min, max } =
    props
  const [rules, open] = useState(false),
    [ready, set] = useState(0)
  useEffect(() => {
    if (r?.wait) {
      const t = setTimeout(() => set(r.readyAt), r.wait)
      return () => clearTimeout(t)
    }
  }, [r?.readyAt])
  const anim = !!r?.wait && r.readyAt !== ready,
    done = r?.done && !anim,
    own = r && !r.done && r.i >= 0 && r.i === r.turn && !anim && !busy
  const Game = components[g.mode]
  const [announce, speak] = useState(false)
  const number = r?.called?.at(-1)
  useEffect(() => {
    if (!announce || !props.soundOn || !number || !window.speechSynthesis)
      return
    const line = new SpeechSynthesisUtterance(String(number))
    line.lang = 'en-IN'
    line.volume = volume('effects')
    window.speechSynthesis.speak(line)
    return () => window.speechSynthesis.cancel()
  }, [number, announce, props.soundOn])
  const names = r?.names || active.map((p) => p.name)
  return (
    <section className={'arcA ' + g.mode + 'A'}>
      <div className="headA">
        <h2>{title}</h2>
        <button onClick={() => open(true)} aria-label="Rules">
          <CircleHelp />
        </button>
        {r &&
          !r.done &&
          g.mode === 'tambola' &&
          'speechSynthesis' in window && (
            <button
              disabled={!props.soundOn}
              aria-pressed={announce}
              onClick={() => speak(!announce)}
            >
              {announce ? 'Mute caller' : 'Voice caller'}
            </button>
          )}
        {r && !r.done && host && (
          <button
            onClick={() => {
              if (
                confirm(
                  g.mode === 'tambola'
                    ? 'End this round? Awarded prizes stay paid; the unawarded pot is refunded in proportion to ticket costs.'
                    : 'End this game for everyone?',
                )
              )
                act('abort')
            }}
          >
            End game
          </button>
        )}
      </div>
      <div className="playersA">
        {names.map((n, j) => {
          const p = g.ps.find((p) => p.name === n)
          return (
            <button
              key={n}
              onClick={() => p && n !== g.ps[g.me].name && aim(n)}
              className={r?.turn === j && !anim ? 'active' : ''}
            >
              <i style={{ background: colors[j % 6] }}>
                {g.mode === 'snakes' ? j + 1 : p?.face}
              </i>
              {n}
              {p === g.ps[g.me] ? ' · You' : ''}{' '}
              {g.mode === 'tambola'
                ? (p?.stack || 0).toLocaleString() + ' chips'
                : (r?.spots?.[j] ?? r?.scores?.[j])}
              {p?.reaction?.emoji}
            </button>
          )
        })}
      </div>
      {g.mode === 'tambola' &&
        (!r ? (
          <TambolaLobby {...props} />
        ) : r.done ? (
          <details className="tambNextSettings">
            <summary>Next round settings</summary>
            <TambolaLobby {...props} />
          </details>
        ) : null)}
      {!r && g.mode==='snow' ? (
        <Suspense fallback={<p>Opening the mountain…</p>}><SnowLobby host={host} busy={busy} count={active.length} min={min} blocked={!!g.proposal} start={()=>act('start')}/></Suspense>
      ) : !r && g.mode==='racing' ? (
        <Suspense fallback={<p>Opening Chai Chowk…</p>}><RacingLobby host={host} busy={busy} count={active.length} min={min} blocked={!!g.proposal} start={()=>act('start')}/></Suspense>
      ) : !r ? (
        <div className="waitA">
          <div>{help}</div>
          <strong>
            {active.length} / {max} players
          </strong>
          {host ? (
            <button
              className="gold"
              disabled={busy || active.length < min || !!g.proposal}
              onClick={() => act('start')}
            >
              {active.length < min
                ? 'Waiting for ' + (min - active.length) + ' more'
                : 'Start game'}
            </button>
          ) : (
            'Waiting for host'
          )}
        </div>
      ) : (
        <>
          <div className="statusA" role="status">
            {done ? (
              <>
                <strong>
                  {r.winners.map((j) => names[j]).join(' & ')}{' '}
                  {r.winners.length ? '· ' : ''}
                  {r.message}
                </strong>
                {host && (
                  <button
                    className="gold"
                    disabled={busy || !!g.proposal || active.length < min}
                    onClick={() => act('start')}
                  >
                    Play again
                  </button>
                )}
              </>
            ) : anim ? (
              'In motion…'
            ) : (
              !['racing','snow'].includes(g.mode) && (
                <>
                  {r.turn >= 0 && (
                    <strong>
                      {own
                        ? 'Your turn'
                        : names[r.turn] +
                          (g.thinking ? ' is thinking…' : ' to play')}{' '}
                      ·{' '}
                    </strong>
                  )}
                  {r.message}
                </>
              )
            )}
          </div>
          <div className="stageA">
            <Suspense fallback={<p role="status">Preparing the venue…</p>}>
              <Game {...props} own={own} anim={anim} />
            </Suspense>
          </div>
          {done && r.commentary && !r.commentary.pendingAI && (
            <p>
              {r.commentary.roast
                ? r.commentary.roast.name + ', ' + r.commentary.roast.line
                : r.commentary.praise}
            </p>
          )}
        </>
      )}
      {err && <p role="alert">{err}</p>}
      {rules && (
        <div className="overlay">
          <section className="dialog" role="dialog">
            <button className="x" onClick={() => open(false)}>
              <X />
            </button>
            <h2>{title}</h2>
            <p>{help}</p>
          </section>
        </div>
      )}
    </section>
  )
}
