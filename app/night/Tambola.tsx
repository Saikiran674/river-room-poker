import { useEffect, useState } from 'react'
import { tambolaPrizes, prizeAmounts } from './tambola.mjs'
import './tambola.css'
const fmt = (n) => (n || 0).toLocaleString('en-US')
function Coins({ amount }) {
  return (
    <span className="tambCoins">
      <i aria-hidden="true">◉</i>
      <i aria-hidden="true">◉</i>
      <i aria-hidden="true">◉</i>
      <b>{fmt(amount)}</b>
      <small>chips</small>
    </span>
  )
}
export function TambolaLobby({ g, host, act, busy, active }) {
  const price = g.ticketPrice || 5,
    me = g.ps[g.me],
    count = g.tambolaOrders?.[me?.name] ?? 1
  const [value, set] = useState(String(price))
  useEffect(() => set(String(price)), [price])
  const seats = active.filter(
    (p) =>
      (g.tambolaOrders?.[p.name] ?? 1) > 0 &&
      p.stack >= price * (g.tambolaOrders?.[p.name] ?? 1),
  )
  const pot = seats.reduce(
      (n, p) => n + price * (g.tambolaOrders?.[p.name] ?? 1),
      0,
    ),
    amounts = prizeAmounts(pot)
  return (
    <div className="tambLobby">
      <p className="tambEyebrow">CHAI TAMBOLA · PLAY CHIPS</p>
      <h3>Your ticket to game night</h3>
      <Coins amount={pot} />
      <small>Projected prize pot · chips deducted when the host starts</small>
      {host && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            act('ticketPrice', Number(value))
          }}
        >
          <label>
            Price per ticket
            <input
              type="number"
              min="1"
              max="1000"
              value={value}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <button disabled={busy}>Set price</button>
        </form>
      )}
      {host && (
        <label className="tambPace">
          Time between calls
          <select
            aria-label="Time between calls"
            disabled={busy}
            value={g.tambolaSeconds || 15}
            onChange={(e) => act('callSeconds', Number(e.target.value))}
          >
            {[10, 15, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n} seconds
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="tambBuy">
        <span>
          Your balance <b>{fmt(me?.stack)}</b>
        </span>
        <label>
          Your tickets
          <select
            disabled={busy}
            value={count}
            onChange={(e) => act('tickets', Number(e.target.value))}
          >
            {[0, 1, 2, 3].map((n) => (
              <option key={n} value={n} disabled={n * price > (me?.stack || 0)}>
                {n
                  ? n +
                    ' ticket' +
                    (n > 1 ? 's' : '') +
                    ' · ' +
                    fmt(n * price) +
                    ' chips'
                  : 'Sit out this round'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="tambSplit">
        {tambolaPrizes.map(([label, percent]) => (
          <span key={label}>
            {label}
            <b>{fmt(amounts[label])}</b>
            <small>{percent}%</small>
          </span>
        ))}
      </div>
      <p>
        {seats.length} players ready · {price} chips per ticket. Same-call
        winners split each prize. Any extra chip goes in seat order.
      </p>
      <small>No cash value. No automatic refills.</small>
    </div>
  )
}
export default function Tambola({ r, g }) {
  const [auto, toggle] = useState(true),
    [marks, mark] = useState([]),
    [selected, select] = useState(0),
    [tab, setTab] = useState(r.done ? 'leaderboard' : 'ticket'),
    [left, setLeft] = useState(0)
  const n = r.called.at(-1),
    tickets = r.tickets || [r.cards],
    ticket = tickets[selected] || tickets[0] || []
  useEffect(() => {
    if (r.done) setTab('leaderboard')
  }, [r.done])
  useEffect(() => {
    const end = Date.now() + (r.timeLeft || 0)
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)))
    tick()
    const t = setInterval(tick, 250)
    return () => clearInterval(t)
  }, [r.id, n, r.done])
  const paid = (r.payouts || []).reduce((a, b) => a + b, 0)
  const rows = r.names
    .map((name, i) => ({
      name,
      i,
      spent: r.costs?.[i] || 0,
      won: r.payouts?.[i] || 0,
      overall: g.tambolaLedger?.[name],
    }))
    .sort((a, b) => b.won - b.spent - (a.won - a.spent))
  const signed = (n) => (n >= 0 ? '+' : '') + fmt(n)
  const prizes = (
    <div className="tambPrizes">
      {tambolaPrizes.map(([label]) => (
        <div key={label} className={r.prizes[label] ? 'claimed' : ''}>
          <div>
            <b>{label}</b>
            <span>{fmt(r.prizeAmounts?.[label])} chips</span>
          </div>
          {r.prizes[label] ? (
            <p className="tambPaid">
              {(
                r.prizePayouts?.[label] ||
                r.prizes[label].map((i) => ({ i, amount: 0 }))
              ).map((p) => (
                <span key={p.i}>
                  {r.names[p.i]} <b>+{fmt(p.amount)}</b>
                </span>
              ))}
            </p>
          ) : (
            <small>Up for grabs</small>
          )}
        </div>
      ))}
    </div>
  )
  return (
    <div className="tambCompact">
      <div className="tambRoundSummary">
        <span>
          Entry <b>{fmt(r.ticketPrice)} / ticket</b>
        </span>
        <span>
          Pot <b>{fmt(r.pot)}</b>
        </span>
        <span>
          Your net{' '}
          <b>{signed((r.payouts?.[r.i] || 0) - (r.costs?.[r.i] || 0))}</b>
        </span>
      </div>
      <div className="tambViewTabs">
        {[
          ['ticket', 'Tickets'],
          ['prizes', 'Prizes'],
          ['leaderboard', 'Leaderboard'],
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {r.done && (
        <div className="tambComplete" role="status">
          Round complete · {r.winners.map((i) => r.names[i]).join(' & ')} won
          Full house
        </div>
      )}
      {tab === 'ticket' && (
        <section className="tambPlay">
          <div className="tambCall">
            <b key={n} className="tambInlineNumber" aria-live="polite">
              {n || '?'}
            </b>
            <div>
              <strong>
                {r.done ? 'Round complete' : `Next number in ${left}s`}
              </strong>
              <small>{r.called.length} / 90 called</small>
              <span>
                {r.called.slice(-6, -1).join(' · ') || 'Get your ticket ready'}
              </span>
            </div>
          </div>
          {tickets.length > 1 && (
            <div className="tambTabs">
              {tickets.map((_, i) => (
                <button
                  key={i}
                  aria-pressed={selected === i}
                  onClick={() => select(i)}
                >
                  Ticket {i + 1}
                </button>
              ))}
            </div>
          )}
          {ticket.length ? (
            <div className="ticketA">
              {ticket.map((v, j) => (
                <button
                  key={j}
                  disabled={!v}
                  aria-label={v ? String(v) : 'Blank'}
                  className={
                    v && r.called.includes(v) && (auto || marks.includes(v))
                      ? 'inkA'
                      : ''
                  }
                  onClick={() => {
                    if (!auto && r.called.includes(v)) mark([...marks, v])
                  }}
                >
                  {v || ''}
                </button>
              ))}
            </div>
          ) : (
            <p>Watching this round. Choose tickets before the next game.</p>
          )}
          <label className="tambAuto">
            <input
              type="checkbox"
              checked={auto}
              onChange={() => toggle(!auto)}
            />
            Auto mark <small>All tickets are checked for prizes.</small>
          </label>
          <details className="tambNumberList">
            <summary>View all called numbers ({r.called.length})</summary>
            <div className="numbersA">
              {Array.from({ length: 90 }, (_, i) => (
                <span key={i} className={r.called.includes(i + 1) ? 'lit' : ''}>
                  {i + 1}
                </span>
              ))}
            </div>
          </details>
          <div className="tambWallet">
            <span>
              Balance <b>{fmt(g.ps[g.me]?.stack)}</b>
            </span>
            <span>
              Won <b>+{fmt(r.payouts?.[r.i])}</b>
            </span>
            <span>
              Overall net{' '}
              <b>
                {signed(
                  (g.tambolaLedger?.[g.ps[g.me]?.name]?.won || 0) -
                    (g.tambolaLedger?.[g.ps[g.me]?.name]?.spent || 0),
                )}
              </b>
            </span>
          </div>
        </section>
      )}
      {tab === 'prizes' && (
        <section className="tambPot">
          <Coins amount={r.pot} />
          <p>
            {fmt((r.pot || 0) - paid)} left to win · {fmt(paid)} paid
          </p>
          {prizes}
        </section>
      )}
      {tab === 'leaderboard' && (
        <section className="tambResults">
          <h3>{r.done ? 'Final results' : 'Live leaderboard'}</h3>
          <div className="tambLeaderboard">
            <div className="tambLeaderHead">
              <span>Player</span>
              <span>Entry</span>
              <span>Won</span>
              <span>Net</span>
              <span>Overall</span>
            </div>
            {rows.map((p, j) => (
              <div key={p.i}>
                <b>
                  {j + 1}. {p.name}
                </b>
                <span>{fmt(p.spent)}</span>
                <span>{fmt(p.won)}</span>
                <strong>{signed(p.won - p.spent)}</strong>
                <strong>
                  {signed(
                    p.overall
                      ? p.overall.won - p.overall.spent
                      : p.won - p.spent,
                  )}
                </strong>
              </div>
            ))}
          </div>
          <small>
            Overall net covers Tambola rounds at this table since this update.
            All amounts are play chips.
          </small>
          {r.done && (
            <>
              <h3>Prize winners & payouts</h3>
              {prizes}
            </>
          )}
        </section>
      )}
      <small className="tambFootnote">Play chips · no cash value</small>
    </div>
  )
}
