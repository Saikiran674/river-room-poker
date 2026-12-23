import { useEffect, useRef, useState } from 'react'
import { Archive, BookOpen, Coins, CircleHelp, Handshake, Landmark, Lock, X } from 'lucide-react'
import TurnClock from './TurnClock'
import { photos } from './business-photos.mjs'
import {
  BAIL, SALARY, START_CASH, TREAT, board, canBuild, cityRent, groups, hasSet, houseCost, loan,
  money, notes, redeemCost, rentFor, rideRent, sites, worth,
} from './business.mjs'
import './business.css'
const colours = ['#d3213d', '#1766c2', '#16803c', '#e08a00', '#8a35b5', '#0c8f9b']
const tint = (s) =>
  s.group ? groups[s.group][1]
  : { ride: '#3d3230', util: '#3d3230', chance: '#cf3f22', fund: '#0d6e83', income: '#59605a', wealth: '#59605a', start: '#b3202f', jail: '#454b58', club: '#0e6d5c', rest: '#8d5b1d' }[s.kind]
const photo = (s) => '/business/' + s.name.toLowerCase().replace(/ /g, '-') + '.webp'
const short = (n) => n.toLocaleString('en-IN')
const effect = ([, , op, n = 0], tiny = false) =>
  ({
    cash: '+' + (tiny ? short(n) : money(n)),
    fine: '−' + (tiny ? short(n) : money(n)),
    each: tiny ? '+' + n + '×' : '+' + money(n) + ' each',
    payeach: tiny ? '−' + n + '×' : '−' + money(n) + ' each',
    repair: tiny ? '−' + n + '⌂' : '−' + money(n) + ' a house',
    jail: tiny ? 'Jail' : 'Go to Jail',
    start: tiny ? 'Start' : 'Go to Start',
    rest: tiny ? 'Rest' : 'Go to Rest House',
  })[op]
// Grid cell of each square, clockwise from Start at the bottom right.
const cell = (n) =>
  n < 10 ? [10, 10 - n] : n < 19 ? [19 - n, 1] : n < 28 ? [1, n - 17] : [n - 26, 10]
const side = (n) => (n % 9 === 0 ? 'co' : ['sb', 'sl', 'st', 'sr'][Math.floor(n / 9)])
const pad = 2, gap = 0.4, unit = (100 - 2 * pad - 9 * gap) / 11.5
const mid = (k) =>
  k === 1 ? pad + unit * 0.875 : k === 10 ? 100 - pad - unit * 0.875 : pad + 1.75 * unit + gap + (k - 2) * (unit + gap) + unit / 2
function Art({ s }) {
  if (s.kind === 'chance') return <span className="bzArt"><CircleHelp /></span>
  if (s.kind === 'fund') return <span className="bzArt"><Archive /></span>
  if (s.kind === 'income') return <span className="bzArt"><Coins /></span>
  if (s.kind === 'wealth') return <span className="bzArt"><Landmark /></span>
  if (s.kind === 'start') return <span className="bzArt bzGo"><b>←</b><small>Collect {money(SALARY)}</small></span>
  return <img src={photo(s)} alt="" draggable={false} />
}
const pips = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }
const turned = { 1: '0deg,0deg', 2: '0deg,-90deg', 3: '-90deg,0deg', 4: '90deg,0deg', 5: '0deg,90deg', 6: '0deg,180deg' }
function Die({ v, rolling }) {
  const [x, y] = turned[v].split(',')
  return (
    <span className={'bzDie' + (rolling ? ' rolling' : '')}>
      <span className="bzCube" style={{ transform: `rotateX(-16deg) rotateY(18deg) rotateX(${x}) rotateY(${y})` }}>
        {[1, 2, 3, 4, 5, 6].map((f) => (
          <i key={f} className={'f' + f}>
            {pips[f].map((p) => <u key={p} style={{ gridArea: `${Math.ceil(p / 3)}/${((p - 1) % 3) + 1}` }} />)}
          </i>
        ))}
      </span>
    </span>
  )
}
function Houses({ level }) {
  if (!level) return null
  return (
    <span className="bzHouses" aria-hidden="true">
      {level > 3 ? <i className="hotel" /> : Array.from({ length: level }, (_, k) => <i key={k} />)}
    </span>
  )
}
function Notes({ deck, odd, r, open }) {
  const lines = Object.entries<any>(notes[deck]).filter(([n]) => Number(n) % 2 === Number(odd))
  const hit = r?.note?.deck === deck && r.note.total
  return (
    <button className={'bzNotes ' + deck} onClick={open} aria-label={`Read the ${deck === 'chance' ? 'Chance' : 'Community Fund'} messages`}>
      <h4>
        {deck === 'chance' ? <CircleHelp /> : <Archive />}
        <span>{deck === 'chance' ? 'Chance' : 'Community Fund'}</span>
        <small>{odd ? 'odd' : 'even'}</small>
      </h4>
      {lines.map(([n, l]) => (
        <p key={n} className={Number(n) === hit ? 'hit' : ''}>
          <b>{n}</b>
          <span className="full">{l[1]}</span>
          <em className="full">{effect(l)}</em>
          <em className="tiny">{effect(l, true)}</em>
        </p>
      ))}
    </button>
  )
}
// Walks pawns to where the server says they are.
function useWalk(r) {
  const [pos, setPos] = useState<number[]>(r?.pos || []),
    [stage, setStage] = useState('')
  const seen = useRef(r?.tick)
  useEffect(() => {
    if (!r) return
    const { trail } = r,
      fresh = seen.current !== undefined && r.tick === seen.current + 1
    seen.current = r.tick
    if (!fresh || !trail || document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches) {
      setPos(r.pos)
      setStage('')
      return
    }
    const timers: any[] = [],
      put = (n) => setPos((p) => p.map((q, j) => (j === trail.seat ? n : q)))
    setPos(r.pos.map((q, j) => (j === trail.seat ? trail.from : q)))
    setStage('dice')
    let t = 850,
      at = trail.from
    timers.push(setTimeout(() => setStage('walk'), t))
    for (const h of trail.hops) {
      if (h.walk)
        while (at !== h.to) {
          at = (at + 1) % board.length
          const n = at
          timers.push(setTimeout(() => put(n), (t += 170)))
        }
      else if (h.to !== at) {
        at = h.to
        const n = at
        timers.push(setTimeout(() => put(n), (t += r.note ? 1300 : 500)))
      }
    }
    timers.push(setTimeout(() => { setPos(r.pos); setStage('') }, t + 260))
    return () => timers.forEach(clearTimeout)
  }, [r?.id, r?.tick])
  return { pos, stage }
}
function Sheet({ title, close, children }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])
  return (
    <dialog
      className="bzSheet" ref={ref} aria-label={title}
      onCancel={(e) => { e.preventDefault(); close() }}
      onClick={(e) => { if (e.target === e.currentTarget) close() }}
    >
      <div>
        <button className="bzClose" aria-label="Close" onClick={close}><X /></button>
        {children}
      </div>
    </dialog>
  )
}
function Rents({ n, r }) {
  const s = board[n]
  const rows =
    s.kind === 'city'
      ? [
          ['Rent', cityRent(n, 0)], ['Whole colour set', cityRent(n, 0) * 2], ['1 house', cityRent(n, 1)],
          ['2 houses', cityRent(n, 2)], ['3 houses', cityRent(n, 3)], ['Hotel', cityRent(n, 4)],
        ].map(([a, b]) => [a, money(b)])
      : s.kind === 'ride'
        ? [1, 2, 3, 4].map((k) => [k + (k > 1 ? ' transport squares' : ' transport square'), money(rideRent[k])])
        : [['One utility', '₹40 × dice'], ['Both utilities', '₹100 × dice']]
  const now =
    r && r.own[n] >= 0
      ? s.kind === 'city'
        ? r.level[n] ? r.level[n] + 1 : hasSet(r, r.own[n], n) ? 1 : 0
        : r.own.filter((o, m) => o === r.own[n] && board[m].kind === s.kind).length - 1
      : -1
  return (
    <table className="bzRents">
      <tbody>{rows.map(([a, b], k) => <tr key={a} className={k === now ? 'now' : ''}><td>{a}</td><td>{b}</td></tr>)}</tbody>
    </table>
  )
}
function Deed({ n, r, act, busy, my, trade }) {
  const s = board[n],
    o = r ? r.own[n] : -1,
    mine = r && o === r.i && o >= 0
  const free = my && ['roll', 'end'].includes(r.phase),
    sell = my && ['roll', 'end', 'debt', 'buy'].includes(r.phase)
  const about = {
    start: `Collect ${money(SALARY)} each time you reach or pass Start.`,
    jail: `Land here or get sent here and you are locked in. On your turn pay ${money(BAIL)} bail, or throw a double to walk out. After the third try you pay and move.`,
    club: `You treat everyone. Pay each player ${money(TREAT)}.`,
    rest: `Put your feet up. Every player gives you ${money(TREAT)}.`,
    income: 'Pay the bank ₹200 for every property you own.',
    wealth: 'Pay the bank ₹200 a house and ₹800 a hotel.',
    chance: 'Your dice total picks the message. Odd totals are good news, even totals are not.',
    fund: 'Your dice total picks the message. Even totals are good news, odd totals are not.',
  }[s.kind]
  const city = s.kind === 'city'
  return (
    <>
      <div className="bzDeedTop" style={{ '--g': tint(s) } as any}>
        <Art s={s} />
        <div><h3>{s.name}</h3><span>{s.group ? groups[s.group][0] + ' set' : s.kind === 'ride' ? 'Transport' : s.kind === 'util' ? 'Utility' : ''}</span></div>
      </div>
      {about ? <p>{about}</p> : (
        <>
          <p>
            <b>{money(s.price)}</b> ·{' '}
            {o < 0 ? 'For sale' : `Owned by ${mine ? 'you' : r.names[o]}`}
            {r?.mort[n] ? ' · Mortgaged, no rent' : ''}
          </p>
          <Rents n={n} r={r} />
          <p className="bzFine">
            {city && <>A house or hotel costs {money(houseCost(n))}. Two houses on any city you own. The third house and the hotel need the whole {groups[s.group][0]} set: {sites[s.group].map((m) => board[m].name).join(', ')}. </>}
            Mortgage value {money(loan(n))}.
          </p>
          {mine && !r.done && (
            <div className="bzRow">
              {city && r.level[n] < 4 && (
                <button className="bzGold" disabled={busy || !free || !canBuild(r, r.i, n)} onClick={() => act('build', n)}>
                  Build {r.level[n] === 3 ? 'hotel' : 'house'} · {money(houseCost(n))}
                </button>
              )}
              {r.level[n] > 0 && <button disabled={busy || !sell} onClick={() => act('sell', n)}>Sell building · +{money(houseCost(n) / 2)}</button>}
              {!r.mort[n] && !r.level[n] && <button disabled={busy || !sell} onClick={() => act('mortgage', n)}>Mortgage · +{money(loan(n))}</button>}
              {r.mort[n] && <button disabled={busy || !free || r.cash[r.i] < redeemCost(n)} onClick={() => act('redeem', n)}>Pay off · {money(redeemCost(n))}</button>}
            </div>
          )}
          {mine && !my && !r.done && <p className="bzFine">You can build and mortgage on your turn.</p>}
          {!mine && o >= 0 && r.i >= 0 && free && !r.out[r.i] && !r.level[n] && (
            <div className="bzRow"><button className="bzGold" onClick={() => trade(o, n)}>Make {r.names[o]} an offer</button></div>
          )}
        </>
      )}
    </>
  )
}
function Trade({ r, act, busy, start, done }) {
  const others = r.names.map((_, j) => j).filter((j) => j !== r.i && !r.out[j])
  const [to, setTo] = useState(start?.to ?? others[0]),
    [give, setGive] = useState<number[]>([]),
    [want, setWant] = useState<number[]>(start?.n !== undefined ? [start.n] : []),
    [dir, setDir] = useState('pay'),
    [cash, setCash] = useState(start?.n !== undefined ? String(Math.min(r.cash[r.i], Math.round(board[start.n].price * 1.2))) : '0')
  const amount = Math.max(0, Math.floor(Number(cash) || 0)),
    max = dir === 'pay' ? r.cash[r.i] : r.cash[to]
  const Pick = ({ who, chosen, set, label }) => {
    const all = r.own.flatMap((o, n) => (o === who && !r.level[n] ? [n] : []))
    return (
      <fieldset>
        <legend>{label}</legend>
        {all.length ? all.map((n) => (
          <button key={n} type="button" className="bzChip" style={{ '--g': tint(board[n]) } as any} aria-pressed={chosen.includes(n)}
            onClick={() => set(chosen.includes(n) ? chosen.filter((m) => m !== n) : [...chosen, n])}>
            {board[n].name}<small>{money(board[n].price)}{r.mort[n] ? ' · mortgaged' : ''}</small>
          </button>
        )) : <p className="bzFine">No property to trade.</p>}
      </fieldset>
    )
  }
  return (
    <form className="bzTrade" onSubmit={async (e) => {
      e.preventDefault()
      await act('offer', { to, give, want, cash: dir === 'pay' ? amount : -amount })
      done()
    }}>
      <h3>Make an offer</h3>
      <label>Trade with
        <select value={to} onChange={(e) => { setTo(Number(e.target.value)); setWant([]) }}>
          {others.map((j) => <option key={j} value={j}>{r.names[j]} · {money(r.cash[j])}</option>)}
        </select>
      </label>
      {Pick({ who: to, chosen: want, set: setWant, label: 'You get' })}
      {Pick({ who: r.i, chosen: give, set: setGive, label: 'You give' })}
      <div className="bzCashRow">
        <select aria-label="Cash direction" value={dir} onChange={(e) => setDir(e.target.value)}>
          <option value="pay">You also pay</option><option value="get">You also get</option>
        </select>
        <input aria-label="Cash amount" type="number" inputMode="numeric" min="0" max={max} value={cash} onChange={(e) => setCash(e.target.value)} />
      </div>
      {amount > max && <p className="bzWarn">{dir === 'pay' ? 'You have' : r.names[to] + ' has'} {money(max)}.</p>}
      <button className="bzGold" disabled={busy || !(give.length + want.length) || amount > max}>Send offer to {r.names[to]}</button>
    </form>
  )
}
function Rules() {
  return (
    <>
      <h3>How to play</h3>
      <ul>
        <li>Everyone starts with {money(START_CASH)}. Collect {money(SALARY)} each time you reach or pass Start.</li>
        <li>Throw two dice and move. A double gives another throw. Three doubles in a row send you to Jail.</li>
        <li>Land on an unowned city, transport or utility and you can buy it. Land on someone else’s and you pay rent.</li>
        <li>Own every city of a colour and its bare rent doubles.</li>
        <li>Build up to two houses on any city you own. The third house and the hotel need the whole colour set.</li>
        <li>Chance: an odd dice total is good news, an even total is not. Community Fund is the other way round. Your total picks the line.</li>
        <li>Club: treat every player, {money(TREAT)} each. Rest House: every player gives you {money(TREAT)}.</li>
        <li>Jail: pay {money(BAIL)} bail or throw a double. After the third try you pay and move.</li>
        <li>Income Tax is ₹200 a property. Wealth Tax is ₹200 a house and ₹800 a hotel.</li>
        <li>Banking: mortgage a property for half its price. It earns no rent until you pay it off with 10% interest. Buildings sell back for half.</li>
        <li>Trade property and cash with anyone on your turn.</li>
        <li>If you cannot pay, you are out and your property goes to the player you owe, or back to the bank.</li>
        <li>The last player standing wins. When the rounds run out, the richest wins: cash, property and buildings.</li>
        <li>With no round limit, Start stops paying after round 30 and rents rise 10% every round.</li>
        <li>If your time runs out the game plays a simple move for you. It never buys for you.</li>
      </ul>
      <p className="bzFine">Game money only. Your play chips are not used.</p>
      <details>
        <summary>Photo credits</summary>
        <p className="bzFine">All photos are licensed <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>, cropped and colour adjusted.</p>
        <ul className="bzCredits">
          {photos.map(([sq, title, by, url]) => <li key={sq}>{sq}: <a href={url} target="_blank" rel="noreferrer">{title}</a> by {by}</li>)}
        </ul>
      </details>
    </>
  )
}
function DeckList({ deck, r }) {
  return (
    <>
      <h3>{deck === 'chance' ? 'Chance' : 'Community Fund'}</h3>
      <p className="bzFine">Your dice total picks the line.</p>
      <table className="bzRents">
        <tbody>
          {Object.entries<any>(notes[deck]).map(([n, l]) => (
            <tr key={n} className={r?.note?.deck === deck && r.note.total === Number(n) ? 'now' : ''}><td><b>{n}</b></td><td>{l[0]}</td><td>{effect(l)}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
export default function Business({ g, r, host, act, busy, aim, err, active, min }) {
  const [sheet, setSheet] = useState<any>(null),
    [limit, setLimit] = useState('25'),
    [held, hold] = useState('')
  const { pos, stage } = useWalk(r)
  const live = !!r && !r.done,
    names = r ? r.names : active.map((p) => p.name),
    my = live && r.turn === r.i && !stage,
    out = live && r.i >= 0 && r.out[r.i],
    s = r && board[r.pos[r.turn]]
  const face = (name) => g.ps.find((p) => p.name === name)
  const close = () => setSheet(null)
  const open = (v) => { hold(r ? r.tick + ':' + r.turn : ''); setSheet(v) }
  const offer = live && r.offer,
    asked = offer && offer.to === r.i
  // With nothing left to do the turn passes by itself. Opening anything stops that.
  const canAct = my && r.phase === 'end' && !offer
  const waiting = canAct && !sheet && held !== r.tick + ':' + r.turn
  useEffect(() => {
    if (!waiting || busy) return
    const t = setTimeout(() => act('end'), 7000)
    return () => clearTimeout(t)
  }, [waiting, busy, g.seq])
  useEffect(() => { if (asked || (r && r.done)) setSheet(null) }, [asked, r?.done])
  const mine = live && r.i >= 0 ? r.own.flatMap((o, n) => (o === r.i ? [n] : [])) : []
  const buildable = my && ['roll', 'end'].includes(r.phase) ? mine.filter((n) => canBuild(r, r.i, n)) : []
  const rank = r ? r.names.map((name, i) => ({ name, i, worth: worth(r, i) })).sort((a, b) => Number(r.out[a.i]) - Number(r.out[b.i]) || b.worth - a.worth) : []
  const list = (ns, cash) => [...ns.map((n) => board[n].name), ...(cash > 0 ? [money(cash)] : [])].join(' + ') || 'nothing'
  const prompt = () => {
    if (!live) return null
    if (stage) return <p className="bzSay">{r.names[r.trail.seat]} threw {stage === 'dice' ? '…' : r.dice[0] + r.dice[1]}</p>
    if (asked)
      return (
        <div className="bzCard">
          <h3>{r.names[offer.from]} has an offer</h3>
          <p>You get <b>{list(offer.give, offer.cash)}</b></p>
          <p>You give <b>{list(offer.want, -offer.cash)}</b></p>
          <div className="bzRow"><button className="bzGold" disabled={busy} onClick={() => act('accept')}>Accept</button><button disabled={busy} onClick={() => act('decline')}>No thanks</button></div>
        </div>
      )
    if (my && offer) return <div className="bzCard"><p>Waiting for {r.names[offer.to]} to answer.</p><button disabled={busy} onClick={() => act('withdraw')}>Take it back</button></div>
    if (my && r.phase === 'buy') {
      const poor = r.cash[r.i] < s.price
      return (
        <div className="bzCard bzBuy" style={{ '--g': tint(s) } as any}>
          <div className="bzHead"><Art s={s} /><div><h3>{s.name}</h3><span>Rent {s.kind === 'util' ? '₹40 × dice' : money(s.kind === 'ride' ? rideRent[1] : cityRent(r.pos[r.i], 0))}{s.group ? ' · Hotel ' + money(cityRent(r.pos[r.i], 4)) : ''}</span></div></div>
          {poor && <p className="bzWarn">You need {money(s.price - r.cash[r.i])} more. Mortgage something first, or pass.</p>}
          <div className="bzRow"><button className="bzGold" disabled={busy || poor} onClick={() => act('buy')}>Buy · {money(s.price)}</button><button disabled={busy} onClick={() => act('pass')}>Pass</button></div>
        </div>
      )
    }
    if (my && r.phase === 'debt') {
      const broke = worthNow(r) < r.debt.amount
      return (
        <div className="bzCard">
          <h3>You owe {money(r.debt.amount)}</h3>
          <p>{r.debt.why}. You have {money(r.cash[r.i])}. {broke ? 'Everything you own will not cover it.' : 'Sell or mortgage from your properties, or let the bank pick the cheapest.'}</p>
          <button className="bzGold" disabled={busy} onClick={() => act('pay')}>{broke ? 'Declare bankruptcy' : r.cash[r.i] >= r.debt.amount ? 'Pay ' + money(r.debt.amount) : 'Raise the cash and pay'}</button>
        </div>
      )
    }
    return null
  }
  const card = prompt()
  const control = my && !offer && (
    r.phase === 'roll' ? (
      <>
        <button className="bzGold bzMain" disabled={busy} onClick={() => act('roll')}>{r.jail[r.i] ? 'Try for a double' : r.doubles ? 'Throw again' : 'Throw dice'}</button>
        {!!r.jail[r.i] && <button disabled={busy || r.cash[r.i] < BAIL} onClick={() => act('bail')}>Pay {money(BAIL)} bail</button>}
      </>
    ) : r.phase === 'end' ? (
      <button className={'bzGold bzMain' + (waiting ? ' bzDrain' : '')} key={'e' + waiting} disabled={busy} onClick={() => act('end')}>End turn</button>
    ) : null
  )
  return (
    <section className="bizA">
      <div className="bzBar">
        <h2>Ind Business</h2>
        {r && <span className="bzPill">Round {r.lap}{r.limit ? ' of ' + r.limit : ''}</span>}
        {live && !g.solo && r.deadline && <TurnClock r={r} />}
        <span className="bzGrow" />
        <button onClick={() => open({ k: 'rules' })}><BookOpen /> Rules</button>
        {live && host && <button onClick={() => confirm('End this game without a winner?') && act('abort')}>End game</button>}
      </div>
      {err && <p className="bzWarn" role="alert">{err}</p>}
      <div className="bzLayout">
        <div className="bzBoard">
          <div className="bzGrid">
            {board.map((q, n) => {
              const [row, col] = cell(n),
                o = r ? r.own[n] : -1
              return (
                <button key={n} className={`bzSq ${side(n)} k-${q.kind}${o >= 0 ? ' owned' : ''}${r?.mort[n] ? ' mort' : ''}${live && !stage && r.pos[r.turn] === n ? ' here' : ''}`}
                  style={{ gridArea: `${row}/${col}`, '--g': tint(q), '--o': o >= 0 ? colours[o] : undefined } as any}
                  onClick={() => open({ k: 'deed', n })}
                  aria-label={`${q.name}${q.price ? ', ' + money(q.price) : ''}${o >= 0 ? ', owned by ' + r.names[o] : ''}`}>
                  <span className="bzPic"><Art s={q} /><Houses level={r?.level[n]} />{o >= 0 && <span className="bzOwner">{r.names[o][0].toUpperCase()}</span>}</span>
                  <span className="bzLab">
                    <span className={'bzName' + (q.name.length > 9 ? ' long' : '')}>{q.name}</span><span className="bzCode">{q.code}</span>
                    {q.price ? <span className="bzPrice">{r?.mort[n] ? 'Mortgaged' : o >= 0 ? <>Rent {q.kind === 'util' ? '×dice' : money(rentFor(r, n))}</> : money(q.price)}</span> : null}
                    {q.price ? <span className="bzPrice tinyPrice">{r?.mort[n] ? 'Mort.' : short(o >= 0 && q.kind !== 'util' ? rentFor(r, n) : q.price)}</span> : null}
                  </span>
                </button>
              )
            })}
            <div className="bzMid">
              <Notes deck="fund" odd={false} r={stage ? null : r} open={() => open({ k: 'notes', deck: 'fund' })} />
              <Notes deck="chance" odd r={stage ? null : r} open={() => open({ k: 'notes', deck: 'chance' })} />
              <div className="bzTitle"><b>Ind Business</b><small>Buy, build and bargain across India</small></div>
              <button className="bzDice" disabled={!(my && r.phase === 'roll') || busy} onClick={() => act('roll')} aria-label="Throw the dice">
                <span><Die v={r?.dice[0] || 3} rolling={stage === 'dice'} /><Die v={r?.dice[1] || 4} rolling={stage === 'dice'} /></span>
                <em>{my && r.phase === 'roll' ? 'Tap to throw' : live ? (stage === 'dice' ? 'Rolling…' : r.dice[0] + r.dice[1]) : ''}</em>
              </button>
              <Notes deck="chance" odd={false} r={stage ? null : r} open={() => open({ k: 'notes', deck: 'chance' })} />
              <Notes deck="fund" odd r={stage ? null : r} open={() => open({ k: 'notes', deck: 'fund' })} />
            </div>
          </div>
          <div className="bzPawns" aria-hidden="true">
            {names.map((name, i) => {
              if (r?.out[i]) return null
              const at = pos[i] ?? 0,
                [row, col] = cell(at),
                mates = names.map((_, j) => j).filter((j) => !r?.out[j] && (pos[j] ?? 0) === at),
                k = mates.indexOf(i),
                where = side(at),
                // stand on the photo, clear of the name and price
                ox = where === 'sl' ? -4 : where === 'sr' ? 4 : 0,
                oy = where === 'co' ? -1.2 : where === 'sb' || where === 'st' ? 2.8 : 0,
                spread = where === 'co' ? 4 : 2.3,
                dx = mates.length > 1 ? ((k % 3) - (Math.min(mates.length, 3) - 1) / 2) * spread : 0,
                dy = mates.length > 3 ? (k < 3 ? -spread / 2 : spread / 2) : 0
              return (
                <span key={name} className={'bzPawn' + (live && r.turn === i ? ' on' : '') + (r?.jail[i] ? ' locked' : '')}
                  style={{ left: mid(col) + ox + dx + 'cqw', top: mid(row) + oy + dy + 'cqw', '--o': colours[i], zIndex: 3 + row + k } as any}>
                  <i>{face(name)?.face || name[0]}</i>
                </span>
              )
            })}
          </div>
        </div>
        <aside className="bzSide">
          {!r || r.done ? (
            <div className="bzPanel">
              {r?.done ? (
                <>
                  <h3>{r.winners.length ? r.winners.map((j) => r.names[j]).join(' & ') + (r.winners.length > 1 ? ' win!' : ' wins!') : 'Game over'}</h3>
                  <table className="bzRents"><tbody>{rank.map((p, k) => <tr key={p.i} className={r.winners.includes(p.i) ? 'now' : ''}><td>{k + 1}. {p.name}</td><td>{r.out[p.i] ? 'Out' : money(p.worth)}</td></tr>)}</tbody></table>
                </>
              ) : (
                <>
                  <h3>{g.solo ? 'You and Chintu' : 'Waiting room'}</h3>
                  <p>{g.solo ? 'Practise the rules before you play with friends.' : 'Share the invite link at the top. Two to six can play.'}</p>
                </>
              )}
              {host ? (
                <>
                  <label>Game length
                    <select value={limit} onChange={(e) => setLimit(e.target.value)}>
                      <option value="15">15 rounds · quick</option><option value="25">25 rounds</option><option value="40">40 rounds · long</option><option value="0">Until one player is left</option>
                    </select>
                  </label>
                  <button className="bzGold bzMain" disabled={busy || active.length < min} onClick={() => act('start', undefined, { limit: Number(limit) })}>
                    {active.length < min ? 'Waiting for one more player' : r ? 'Play again' : `Start with ${active.length} players`}
                  </button>
                </>
              ) : <p>Waiting for the host to start.</p>}
            </div>
          ) : (
            <div className={'bzPanel bzTurn' + (my || asked ? ' mine' : '')} role="status">
              <h3><i style={{ background: colours[r.turn] }} />{r.turn === r.i ? 'Your turn' : r.names[r.turn] + '’s turn'}</h3>
              {!stage && <p className="bzSay">{r.message}</p>}
              {card}
              {control && <div className="bzRow">{control}</div>}
              {my && !offer && ['roll', 'end'].includes(r.phase) && (
                <div className="bzRow">
                  {buildable.length > 0 && <button onClick={() => open({ k: 'build' })}><Landmark /> Build</button>}
                  <button onClick={() => open({ k: 'trade' })} disabled={!r.own.some((o) => o >= 0)}><Handshake /> Trade</button>
                </div>
              )}
              {out && <p>You are out. Stay and watch.</p>}
              {r.i < 0 && <p>You are watching. You can play the next game.</p>}
            </div>
          )}
          <div className="bzPlayers">
            {names.map((name, i) => {
              const p = face(name)
              return (
                <button key={name} className={(live && r.turn === i ? 'on ' : '') + (r?.out[i] ? 'gone' : '')} style={{ '--o': colours[i] } as any}
                  onClick={() => p && p !== g.ps[g.me] && aim(name)} title={p === g.ps[g.me] ? undefined : 'Send a reaction'}>
                  <i>{p?.face || name[0]}</i>
                  <span><b>{name}{p === g.ps[g.me] ? ' (you)' : ''}</b>
                    <small>{r?.out[i] ? 'Out' : r ? r.own.filter((o) => o === i).length + ' owned' : 'Ready'}{p?.offline ? ' · offline' : ''}{r?.jail[i] ? <> · <Lock size={11} /> Jail</> : ''}</small></span>
                  <strong>{money(r ? r.cash[i] : START_CASH)}</strong>
                  {p?.reaction && <em>{p.reaction.emoji}</em>}
                </button>
              )
            })}
          </div>
          {mine.length > 0 && (
            <div className="bzPanel">
              <h4>Your property</h4>
              <div className="bzDeeds">{mine.map((n) => <button key={n} className={'bzChip' + (r.mort[n] ? ' mort' : '')} style={{ '--g': tint(board[n]) } as any} onClick={() => open({ k: 'deed', n })}>{board[n].name}<Houses level={r.level[n]} /></button>)}</div>
            </div>
          )}
          {r && <details className="bzPanel bzLog"><summary>Game log</summary>{r.log.map((t, k) => <p key={r.log.length - k + t}>{t}</p>)}</details>}
        </aside>
      </div>
      {sheet && (
        <Sheet title="Ind Business" close={close}>
          {sheet.k === 'rules' ? <Rules />
          : sheet.k === 'notes' ? <DeckList deck={sheet.deck} r={r} />
          : sheet.k === 'deed' ? <Deed n={sheet.n} {...{ r, act, busy, my }} trade={(to, n) => setSheet({ k: 'trade', to, n })} />
          : sheet.k === 'build' ? (
            <>
              <h3>Build</h3>
              <p>You have {money(r.cash[r.i])}.</p>
              {buildable.length ? buildable.map((n) => (
                <div className="bzBuild" key={n} style={{ '--g': tint(board[n]) } as any}>
                  <b>{board[n].name}<Houses level={r.level[n]} /></b>
                  <small>Rent {money(rentFor(r, n))} → {money(cityRent(n, r.level[n] + 1))}</small>
                  <button className="bzGold" disabled={busy} onClick={() => act('build', n)}>{r.level[n] === 3 ? 'Hotel' : 'House'} · {money(houseCost(n))}</button>
                </div>
              )) : <p>Nothing more to build right now.</p>}
            </>
          ) : my ? <Trade key={sheet.to + ':' + sheet.n} {...{ r, act, busy }} start={sheet} done={close} />
          : <p>You can trade on your turn.</p>}
          {err && <p className="bzWarn" role="alert">{err}</p>}
        </Sheet>
      )}
    </section>
  )
}
const worthNow = (r) =>
  r.own.reduce((sum, o, n) => sum + (o !== r.i ? 0 : (r.mort[n] ? 0 : loan(n)) + (r.level[n] ? (r.level[n] * houseCost(n)) / 2 : 0)), r.cash[r.i])
