import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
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
  const price = g.ticketPrice || 25,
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
    [reveal, show] = useState(false)
  const n = r.called.at(-1),
    tickets = r.tickets || [r.cards],
    ticket = tickets[selected] || tickets[0] || []
  useEffect(() => {
    show(!!n && r.revealMs > 0)
    const t = setTimeout(() => show(false), r.revealMs || 0)
    return () => clearTimeout(t)
  }, [n, r.id])
  const paid = (r.payouts || []).reduce((a, b) => a + b, 0),
    remaining = (r.pot || 0) - paid
  return (
    <div className="tambStudio">
      <section className="tambPlay">
        <div className="tambCall">
          <b key={n}>{n || '?'}</b>
          <div>
            <small>LATEST CALL</small>
            <strong>{r.called.length} / 90</strong>
            <span>
              {r.called.slice(-7, -1).join(' · ') || 'Eyes on your ticket'}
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
          Auto mark{' '}
          <small>Prizes are checked automatically for every ticket.</small>
        </label>
        <div className="numbersA">
          {Array.from({ length: 90 }, (_, i) => (
            <span className={r.called.includes(i + 1) ? 'lit' : ''} key={i}>
              {i + 1}
            </span>
          ))}
        </div>
        <div className="tambWallet">
          <span>
            Your balance <b>{fmt(g.ps[g.me]?.stack)}</b>
          </span>
          <span>
            Won this round <b>+{fmt(r.payouts?.[r.i])}</b>
          </span>
        </div>
      </section>
      <aside className="tambPot">
        <p className="tambEyebrow">THE PRIZE POT</p>
        <Coins amount={r.pot} />
        <p>
          {fmt(remaining)} left to win · {fmt(paid)} paid
        </p>
        <div className="tambPrizes">
          {tambolaPrizes.map(([label, percent]) => (
            <div key={label} className={r.prizes[label] ? 'claimed' : ''}>
              <div>
                <b>{label}</b>
                <span>
                  {fmt(r.prizeAmounts?.[label])} chips{' '}
                  <small>· {percent}%</small>
                </span>
              </div>
              {r.prizes[label] ? (
                <p key={r.prizes[label].join(',')} className="tambPaid">
                  {(
                    r.prizePayouts?.[label] ||
                    r.prizes[label].map((i) => ({ i, amount: 0 }))
                  ).map((p) => (
                    <span key={p.i}>
                      🪙 {r.names[p.i]} +{fmt(p.amount)}
                    </span>
                  ))}
                </p>
              ) : (
                <small>Up for grabs</small>
              )}
            </div>
          ))}
        </div>
        <small>Play chips · no cash value</small>
      </aside>
      {r.done && (
        <section className="tambResults">
          <h3>🏆 House full. Pockets fuller.</h3>
          {r.names.map((name, i) => (
            <div key={i}>
              <b>{name}</b>
              <span>Tickets −{fmt(r.costs?.[i])}</span>
              <span>Prizes +{fmt(r.payouts?.[i])}</span>
              <strong>
                Net{' '}
                {(r.payouts?.[i] || 0) - (r.costs?.[i] || 0) >= 0 ? '+' : ''}
                {fmt((r.payouts?.[i] || 0) - (r.costs?.[i] || 0))}
              </strong>
            </div>
          ))}
        </section>
      )}
      {reveal &&
        createPortal(
          <div className="tambReveal" role="status" aria-label={'Number ' + n}>
            <div key={n}>
              <small>YOUR NEXT NUMBER</small>
              <b>{n}</b>
              <span>✦ CHAI TAMBOLA ✦</span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
