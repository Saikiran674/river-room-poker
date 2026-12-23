import {GameLoading} from '../ClubDesign'
const Arcade = lazy(() => import('./Arcade'))
import { useState, lazy, Suspense } from 'react'
const Blackjack = lazy(() => import('./Blackjack'))
const Pool = lazy(() => import('./Pool'))
const Surf = lazy(() => import('./Surf'))
const Lfg = lazy(() => import('./Lfg'))
const Business = lazy(() => import('./Business'))
const Cricket = lazy(() => import('./cricket/Cricket'))
import { catalog } from './catalog.mjs'
import { Ludo, Sketch } from './Board'
import Loans from '../Loans'
function Hand({ r, act, Card }) {
  const [pick, set] = useState(-1)
  const my = r.turn === r.i && !r.done,
    teen = r.kind === 'teen',
    cost = teen ? r.stake * (r.seen[r.i] ? 2 : 1) : 0
  const move = (op) => {
    act(op, pick)
    set(-1)
  }
  const list = r.cards.map((c, j) => ({ c, j }))
  if (!teen)
    list.sort(
      (a, b) =>
        a.c[1]?.localeCompare(b.c[1] || '') ||
        '23456789TJQKA'.indexOf(a.c[0]) - '23456789TJQKA'.indexOf(b.c[0]),
    )
  return (
    <>
      {teen ? (
        <>
          <h2>Pot · {r.pot}</h2>
          <p>
            {r.names
              .map(
                (n, i) =>
                  n +
                  ' · ' +
                  r.balance[i] +
                  ' (' +
                  (r.packed.includes(i)
                    ? 'packed'
                    : r.seen[i]
                      ? 'seen'
                      : 'blind') +
                  ')',
              )
              .join('  /  ')}
          </p>
        </>
      ) : (
        <div className="rowN">
          <strong>Wild · {r.wild === 'T' ? '10' : r.wild}</strong>
          <button disabled={!my || r.drawn} onClick={() => move('stock')}>
            <Card c="?" />
            Draw · {r.remaining}
          </button>
          <button
            disabled={!my || r.drawn || !r.top}
            onClick={() => move('open')}
          >
            {r.top && <Card c={r.top} />}Open
          </button>
        </div>
      )}
      {!teen && my && (
        <p className="rummyHint">
          {!r.drawn
            ? 'Draw from the deck or the open pile.'
            : pick < 0
              ? 'Select a card to discard.'
              : 'Discard the selected card or declare your hand.'}
        </p>
      )}
      <div className="handN">
        {list.map(({ c, j }) => (
          <button
            key={j}
            disabled={teen || !my || !r.drawn}
            aria-pressed={pick === j}
            onClick={() => set(j === pick ? -1 : j)}
          >
            <Card c={c} />
          </button>
        ))}
        {teen &&
          !list.length &&
          r.i >= 0 &&
          [1, 2, 3].map((i) => <Card key={i} c="?" />)}
      </div>
      {teen ? (
        <div className="rowN">
          {r.i >= 0 && !r.seen[r.i] && !r.packed.includes(r.i) && !r.done && (
            <button onClick={() => move('see')}>See cards</button>
          )}
          {my && (
            <>
              <button onClick={() => move('pack')}>Pack</button>
              <button
                className="gold"
                disabled={r.balance[r.i] < cost}
                onClick={() => move('play')}
              >
                {r.seen[r.i] ? 'Chaal' : 'Blind'} · {cost}
              </button>
              <button
                disabled={r.balance[r.i] < cost * 2}
                onClick={() => move('double')}
              >
                Raise · {cost * 2}
              </button>
              {r.names.length - r.packed.length === 2 && (
                <button
                  disabled={r.balance[r.i] < cost}
                  onClick={() => move('show')}
                >
                  Show · {cost}
                </button>
              )}
            </>
          )}
          {r.showdown?.map((p) => (
            <div key={p.name}>
              {p.name}
              <div className="rowN">
                {p.cards.map((c) => (
                  <Card key={c} c={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        my &&
        r.drawn && (
          <div className="rowN">
            <button
              className="gold"
              disabled={pick < 0}
              onClick={() => move('discard')}
            >
              Discard
            </button>
            <button disabled={pick < 0} onClick={() => move('declare')}>
              Discard & declare
            </button>
          </div>
        )
      )}
      {r.groups?.map((cs, i) => (
        <div key={i} className="rowN">
          {cs.map((c, j) => (
            <Card key={j} c={c} />
          ))}
        </div>
      ))}
    </>
  )
}
function Actions({ r, act, Card }) {
  const own = r.turn === r.i,
    play = r.i >= 0 && !r.done
  const buttons = (ops) =>
    ops.map((op) => (
      <button key={op} onClick={() => act(op)}>
        {op[0].toUpperCase() + op.slice(1)}
      </button>
    ))
  if (r.kind === 'ludo') return <Ludo r={r} act={act} />
  if (['teen', 'rummy'].includes(r.kind)) return <Hand {...{ r, act, Card }} />
  if (r.kind === 'draw') return <Sketch r={r} act={act} />
  if (['act'].includes(r.kind))
    return (
      <>
        {r.rebus && <h2>{r.rebus}</h2>}
        {r.practiceClue && play && (
          <button onClick={() => act('reveal')}>Reveal answer</button>
        )}
        {r.clue && <h2>{r.clue}</h2>}
        {r.kind === 'draw' && <Sketch r={r} act={act} />}
        {play &&
          (own ? (
            buttons(['pass'])
          ) : (
            <form
              className="rowN"
              onSubmit={(e) => {
                e.preventDefault()
                act('guess', e.currentTarget.guess.value)
                e.currentTarget.reset()
              }}
            >
              <input
                name="guess"
                required
                maxLength={60}
                placeholder="Your guess"
              />
              <button>Guess</button>
            </form>
          ))}
      </>
    )
  if (r.kind === 'lie' && !r.options)
    return own ? (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          act('write', data.getAll('claim'), { lie: Number(data.get('lie')) })
        }}
      >
        <p>
          {r.writingTheme || 'Write three statements about yourself.'} Select
          the lie.
        </p>
        {[0, 1, 2].map((i) => (
          <label key={i} className="rowN">
            <input name="lie" type="radio" value={i} required />
            <input
              name="claim"
              required
              maxLength={110}
              placeholder={'Statement ' + (i + 1)}
            />
          </label>
        ))}
        <button>Start guessing</button>
      </form>
    ) : null
  const mafia = r.kind === 'mafia',
    night = r.phase === 'Night'
  return (
    <>
      {r.question && <h2>{r.question}</h2>}
      {mafia && (
        <>
          <h2>
            {r.phase} · {r.role || 'Spectator'}
          </h2>
          <p>
            {r.report}{' '}
            {r.roles?.map((role, j) => r.names[j] + ' · ' + role).join(' / ')}
          </p>
          {r.dead.length > 0 && (
            <p>Out · {r.dead.map((j) => r.names[j]).join(', ')}</p>
          )}
          {play && (
            <p>
              {r.dead.includes(r.i)
                ? 'You are out'
                : !night
                  ? 'Discuss and vote'
                  : {
                      Doctor: 'Protect a player',
                      Mafia:
                        'Choose a victim · Mafia team ' +
                        r.team.map((j) => r.names[j]).join(', '),
                      Detective: 'Investigate a player',
                      Villager: 'Sleep until morning',
                    }[r.role]}
            </p>
          )}
        </>
      )}
      {play && (
        <div className="rowN">
          {r.kind === 'dare'
            ? own &&
              buttons(r.question ? ['done', 'pass'] : ['truth', 'dare', 'pass'])
            : r.submitted
              ? 'Waiting for the others…'
              : mafia &&
                  (r.dead.includes(r.i) || (night && r.role === 'Villager'))
                ? null
                : (r.options || r.names).map((x, j) => (
                    <button
                      key={j}
                      disabled={
                        mafia &&
                        (r.dead.includes(j) ||
                          (night ? r.team.includes(j) : r.i === j))
                      }
                      onClick={() => act('pick', j)}
                    >
                      {x}
                    </button>
                  ))}
        </div>
      )}
    </>
  )
}
export function Night({design=false, g, act, Card, busy, err, aim, send, soundOn }) {
  const [overs, format] = useState(2),
    [lives, wickets] = useState(2)
  const cricket = g.mode === 'cricket'
  const r = g.round,
    host = g.hostSeat === g.me,
    [title, icon, min, max, help] = catalog[g.mode]
  const active = g.ps
    .filter(
      (p) =>
        !p.left &&
        !p.away &&
        !p.offline &&
        (g.mode !== 'teen' || p.stack > g.blind) &&
        (g.mode !== 'blackjack' || p.stack > 0),
    )
    .slice(0, max)
  if (g.mode === 'lfg')
    return (
      <Suspense fallback={design?<GameLoading>Opening the road…</GameLoading>:<p>Opening the road…</p>}>
        <Lfg {...{ g, r, act, busy, soundOn, host, active, min, aim, err }} />
      </Suspense>
    )
  if (g.mode === 'business')
    return (
      <Suspense fallback={design?<GameLoading>Laying out the board…</GameLoading>:<p>Laying out the board…</p>}>
        <Business
          key={r?.id || 'lobby'}
          {...{ g, r, host, act, busy, aim, err, active, min, soundOn }}
        />
      </Suspense>
    )
  if (g.mode === 'surf')
    return (
      <Suspense fallback={design?<GameLoading>Opening the ocean…</GameLoading>:<p>Opening the ocean…</p>}>
        <Surf {...{ g, r, act, busy, soundOn, host, active, min, aim, err }} />
      </Suspense>
    )
  if (['chess', 'snakes', 'racing', 'snow', 'tambola', 'bowling'].includes(g.mode))
    return (
      <Suspense fallback={design?<GameLoading>Opening game…</GameLoading>:<p>Opening game…</p>}>
        <Arcade
          key={r?.id || 'lobby'}
          {...{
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
            title,
            min,
            max,
          }}
        />
      </Suspense>
    )
  if (g.mode === 'blackjack')
    return (
      <Suspense fallback={design?<GameLoading>Setting the table…</GameLoading>:<p>Setting the table…</p>}>
        <Blackjack
          key={r?.id || 'lobby'}
          {...{ g, r, host, act, busy, aim, err, soundOn, help, active }}
        />
        {(!r || r.done) && <Loans {...{ g, busy, send }} />}
      </Suspense>
    )
  if (g.mode === 'pool')
    return (
      <Suspense fallback={design?<GameLoading>Racking the balls…</GameLoading>:<p>Racking the balls…</p>}>
        <Pool
          key={
            (r?.id || 'lobby') +
            ':' +
            (r?.count || 0) +
            ':' +
            (r?.timeouts || 0)
          }
          {...{ g, r, host, act, busy, aim, err, soundOn, help, active }}
        />
      </Suspense>
    )
  const c = r?.commentary
  return (
    <section className={cricket && r ? 'nightN matchN' : 'nightN'}>
      <small>
        {g.title || 'GAME NIGHT'} · {min}
        {min !== max ? ' – ' + max : ''} PLAYERS
      </small>
      <h2>
        {icon} {title}
      </h2>
      <div className="rowN">
        {g.ps
          .filter((p) => !p.left)
          .map((p) => (
            <button
              key={p.name}
              className={r?.names[r.turn] === p.name ? 'litN' : ''}
              disabled={p === g.ps[g.me]}
              onClick={() => aim(p.name)}
            >
              {p.face} {p.name} {p === g.ps[g.me] ? '(you)' : ''}{' '}
              {p.offline
                ? 'offline'
                : (
                      r && !r.done
                        ? !r.names.includes(p.name)
                        : !active.includes(p)
                    )
                  ? 'watching'
                  : ''}{' '}
              {p.reaction?.emoji}{' '}
              {p.toss && p.toss.emoji + ' → ' + p.toss.target}
            </button>
          ))}
      </div>
      {!r || r.done ? (
        <p>{help}</p>
      ) : (
        <details>
          <summary>How to play</summary>
          <p>{help}</p>
        </details>
      )}
      {err && <p role="alert">{err}</p>}
      {r && (
        <>
          <div className="statusN" role="status">
            {r.contentSource === 'AI' && r.kind !== 'draw' && (
              <small className="freshPrompt">✦ Fresh AI prompt</small>
            )}
            {r.done ? (
              <>
                <h2>
                  🏆{' '}
                  {r.winners.length
                    ? r.winners.map((j) => r.names[j]).join(' & ') + ' won!'
                    : 'Round over'}
                </h2>
                {c && (
                  <p>
                    ☕ Chai Mama{' '}
                    {c.ai ? '· AI' : c.pendingAI ? '· brewing…' : ''} ·{' '}
                    {c.pendingAI
                      ? ''
                      : c.roast
                        ? c.roast.name + ', ' + c.roast.line
                        : c.praise}
                    {c.next && (
                      <>
                        <br />
                        Up next? {catalog[c.next][0]}
                      </>
                    )}
                  </p>
                )}
              </>
            ) : r.i < 0 ? (
              'Spectating · '
            ) : (
              r.turn >= 0 && (
                <strong>
                  {r.i === r.turn
                    ? 'Your turn'
                    : r.names[r.turn] +
                      (g.thinking ? ' is thinking…' : ' to play')}{' '}
                  ·{' '}
                </strong>
              )
            )}
            {r.message}
          </div>
          {cricket ? (
            <Suspense fallback={design?<GameLoading>Opening stadium…</GameLoading>:<p>Opening stadium…</p>}>
              <Cricket key={r.id} {...{ r, act, soundOn }} />
            </Suspense>
          ) : (
            <Actions key={r.id} {...{ r, act, Card }} />
          )}
        </>
      )}
      <div className="rowN">
        {cricket && host && (!r || r.done) && (
          <>
            <label>
              Overs{' '}
              <select value={overs} onChange={(e) => format(+e.target.value)}>
                {[1, 2, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Wickets{' '}
              <select value={lives} onChange={(e) => wickets(+e.target.value)}>
                {[1, 2, 3, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {!r || r.done ? (
          host ? (
            <button
              className="gold"
              disabled={busy || active.length < min || !!g.proposal}
              onClick={() => act('start', undefined, { overs, lives })}
            >
              {active.length < min
                ? 'Waiting for ' + (min - active.length) + ' more'
                : r
                  ? 'Next round'
                  : 'Start game'}
            </button>
          ) : (
            'Waiting for the host to start'
          )
        ) : (
          host &&
          g.mode !== 'teen' && (
            <button
              onClick={() =>
                confirm('End this round without scores?') && act('abort')
              }
            >
              End round
            </button>
          )
        )}
      </div>
      {g.mode === 'teen' && (!r || r.done) && <Loans {...{ g, busy, send }} />}
    </section>
  )
}
