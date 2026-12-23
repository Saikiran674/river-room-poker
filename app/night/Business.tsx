import { useEffect, useRef, useState } from 'react'
import { Archive, BookOpen, Building2, Coins, CircleHelp, Handshake, Landmark, Lock, Smile, X } from 'lucide-react'
import TurnClock from './TurnClock'
import { photos } from './business-photos.mjs'
import { play } from './business-sound'
import {
  BAIL, CREDIT, SALARY, START_CASH, TREAT, VAULT, board, canBuild, canRaise, cityRent, credit, groups, hasSet, houseCost, interest,
  loan, money, notes, redeemCost, rentFor, rideRent, sites, worth,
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
const pad = 1.8, gap = 0.5, unit = (100 - 2 * pad - 9 * gap) / 11.5
const mid = (k) =>
  k === 1 ? pad + unit * 0.875 : k === 10 ? 100 - pad - unit * 0.875 : pad + 1.75 * unit + gap + (k - 2) * (unit + gap) + unit / 2
const sets = [...Object.values(sites), board.flatMap((s, n) => (s.kind === 'ride' ? [n] : [])), board.flatMap((s, n) => (s.kind === 'util' ? [n] : []))]
const setName = (n) => (board[n].group ? groups[board[n].group][0] : board[n].kind === 'ride' ? 'Transport' : 'Utilities')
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
function Postmark({ name, word = '' }) {
  return (
    <span className={'bzMark' + (word ? ' word' : '')} aria-hidden="true">
      <b>{word || name[0].toUpperCase()}</b>
      {word && <small>{name}</small>}
    </span>
  )
}
// Every square is a postage stamp. Its owner's postmark and colour show who holds it. Sized in em.
function Stamp({ n, r, className = '', word = '', plain = false }: any) {
  const s = board[n],
    o = r && !plain ? r.own[n] : -1,
    mort = r?.mort[n] && !plain,
    rent = o >= 0 && s.kind !== 'util'
  return (
    <span className={`bzStamp k-${s.kind} ${n % 9 === 0 ? 'big' : Math.floor(n / 9) % 2 ? 'wide' : ''} ${o >= 0 ? 'owned' : ''} ${mort ? 'mort' : ''} ${o >= 0 && hasSet(r, o, n) ? 'whole' : ''} ${className}`}
      style={{ '--g': tint(s), '--o': o >= 0 ? colours[o] : undefined } as any}>
      <span className="bzCap"><span className={'bzName' + (s.name.length > 10 ? ' long xl' : s.name.length > 8 ? ' long' : '')}>{s.name}</span><span className="bzCode">{s.code}</span></span>
      <span className="bzPic">
        <Art s={s} />
        <Houses level={plain ? 0 : r?.level[n]} />
        {s.price ? (
          <span className={'bzPrice' + (rent && rentFor(r, n) > 9999 ? ' xl' : '')}>{mort ? 'Mortgaged' : rent ? <><small>Rent </small>{money(rentFor(r, n))}</> : o >= 0 ? <><small>Dice </small>× ₹{r.own.filter((q, m) => q === o && board[m].kind === 'util').length > 1 ? 100 : 40}</> : money(s.price)}</span>
        ) : null}
        {o >= 0 && <Postmark name={r.names[o]} word={word} />}
      </span>
    </span>
  )
}
function BankArt() {
  return (
    <svg viewBox="0 0 120 92" aria-hidden="true">
      <path d="M4 34 60 4l56 30v7H4z" fill="#e9b949" stroke="#7a4a0a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M22 33 60 12l38 21z" fill="#b3202f" />
      <circle cx="60" cy="25" r="7.500" fill="#ffe9a8" stroke="#7a4a0a" strokeWidth="1.500" />
      <text x="60" y="29.500" fontSize="12" fontWeight="700" textAnchor="middle" fill="#7a4a0a" fontFamily="Arial">₹</text>
      {[13, 34, 76, 97].map((x) => <g key={x}><path d={`M${x} 44h11v32H${x}z`} fill="#fff4d6" stroke="#a87a2c" strokeWidth="1.500" /><path d={`M${x + 3.6} 46v28M${x + 7.4} 46v28`} stroke="#d8b878" strokeWidth="1.400" /></g>)}
      <path d="M51 76V56q0-9 9-9t9 9v20z" fill="#0c4549" stroke="#7a4a0a" strokeWidth="2" />
      <path d="M8 76h104v6H8zM2 82h116v8H2z" fill="#d79f35" stroke="#7a4a0a" strokeWidth="2" />
    </svg>
  )
}
// Cash as a stack of the game's own notes
function CashStack({ cash }) {
  let left = cash
  const rows = [5000, 1000, 500, 100].map((v) => {
    const k = Math.floor(left / v)
    left -= k * v
    return [v, k]
  })
  return (
    <div className="bzCash">
      {rows.map(([v, k]) => k > 0 && (
        <span key={v} className={'bzNote n' + v} style={{ '--k': Math.min(k, 5) } as any}><b>₹{short(v)}</b><small>× {k}</small></span>
      ))}
      {left > 0 && <span className="bzNote n10"><b>₹{left}</b><small>coins</small></span>}
      {!cash && <p className="bzFine">No cash.</p>}
    </div>
  )
}
// One slim chip for every property in the game, filled in when this player owns it
function Holdings({ r, i }) {
  return (
    <span className="bzHold" aria-hidden="true">
      {sets.map((ns, k) => (
        <span key={k} className={ns.every((n) => r?.own[n] === i) ? 'whole' : ''}>
          {ns.map((n) => <i key={n} className={(r?.own[n] === i ? 'has' : '') + (r?.mort[n] ? ' mort' : '')} style={{ '--g': tint(board[n]) } as any} />)}
        </span>
      ))}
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
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches
// Cash on show catches up with the server once the pawn has arrived, and notes fly between purses.
function useMoney(r, stage, root, soundOn) {
  const [cash, setCash] = useState<number[]>(r?.cash || []),
    [change, setChange] = useState<any>({ k: 0, by: [] })
  const last = useRef(r && { cash: r.cash, bank: r.bank })
  const key = r ? r.cash.join() : ''
  useEffect(() => {
    if (!r || stage) return
    const before = last.current
    last.current = { cash: r.cash, bank: r.bank }
    setCash(r.cash)
    if (!before) return
    const by = r.cash.map((c, i) => c - before.cash[i])
    if (!by.some(Boolean)) return
    setChange((c) => ({ k: c.k + 1, by }))
    if (soundOn) play('coin')
    if (document.hidden || still()) return
    const bank = -by.reduce((a, b) => a + b, 0)
    const all = [...by.map((d, i) => [String(i), d]), ['bank', bank]] as [string, number][]
    const payers = all.filter(([, d]) => d < 0),
      takers = all.filter(([, d]) => d > 0)
    const spot = (who) => root.current?.querySelector(`[data-purse="${who}"]`)?.getBoundingClientRect()
    for (const [from] of payers)
      for (const [to, d] of takers) {
        const a = spot(from),
          b = spot(to)
        if (!a || !b) continue
        const many = Math.min(6, 2 + Math.floor(d / 1200))
        for (let k = 0; k < many; k++) {
          const e = document.createElement('span')
          e.className = 'bzFly'
          e.textContent = '₹'
          root.current.append(e)
          const x = a.left + a.width / 2, y = a.top + a.height / 2, u = b.left + b.width / 2, v = b.top + b.height / 2,
            turn = (k % 2 ? 1 : -1) * (14 + k * 9)
          e.animate(
            [
              { transform: `translate(${x}px,${y}px) rotate(0) scale(.6)`, opacity: 0 },
              { transform: `translate(${(x + u) / 2}px,${Math.min(y, v) - 46 - k * 9}px) rotate(${turn}deg) scale(1.15)`, opacity: 1, offset: 0.5 },
              { transform: `translate(${u}px,${v}px) rotate(${turn * 2}deg) scale(.6)`, opacity: 0.2 },
            ],
            { duration: 950, delay: k * 85, easing: 'ease-in-out', fill: 'both' },
          ).onfinish = () => e.remove()
        }
      }
  }, [r?.id, key, stage])
  return { cash, change }
}
// The latest big moment, held in the middle of the board long enough to watch.
function useEvent(r, stage, soundOn) {
  const seen = useRef(r?.event?.k),
    [event, setEvent] = useState<any>(null)
  const k = r?.event?.k
  useEffect(() => {
    if (!r || stage) return
    const fresh = k !== undefined && k !== seen.current
    seen.current = k
    if (!fresh) return
    const e = r.event
    setEvent(e)
    if (soundOn) play({ sold: 'stamp', build: 'stamp', note: 'note', deal: 'note', jail: 'jail', bust: 'jail' }[e.type])
    const t = setTimeout(() => setEvent(null), { note: 4600, sold: 2600, rent: 3200, deal: 3400, bust: 3400 }[e.type] || 2400)
    return () => clearTimeout(t)
  }, [k, stage])
  // a new throw clears whatever was still showing
  useEffect(() => { if (stage) setEvent(null) }, [stage])
  useEffect(() => { if (soundOn && stage === 'dice') play('dice') }, [stage])
  return event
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
    city = s.kind === 'city',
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
  return (
    <>
      <div className="bzDeedTop" style={{ '--g': tint(s) } as any}>
        <Stamp n={n} r={r} />
        <div><h3>{s.name}</h3><span>{s.price ? setName(n) + (city ? ' set' : '') : ''}</span></div>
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
        <li>Bank loans: borrow up to {money(CREDIT)} on your turn, in thousands. Every time you pass Start you pay 10% interest. Pay it back whenever you like. Loans count against you at the end.</li>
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
function PlayerSheet({ g, r, i, set, my, trade, aim, close }) {
  const name = r.names[i],
    p = g.ps.find((q) => q.name === name),
    self = i === r.i,
    mine = r.own.flatMap((o, n) => (o === i ? [n] : []))
  const land = mine.reduce((t, n) => t + (r.mort[n] ? loan(n) : board[n].price), 0),
    built = mine.reduce((t, n) => t + (r.level[n] ? r.level[n] * houseCost(n) : 0), 0),
    owes = r.loan?.[i] || 0
  return (
    <>
      <div className="bzTabs" role="tablist" aria-label="Players">
        {r.names.map((x, j) => (
          <button key={x} role="tab" aria-selected={j === i} style={{ '--o': colours[j] } as any} onClick={() => set(j)}>
            <i>{g.ps.find((q) => q.name === x)?.face || x[0]}</i>{x}
          </button>
        ))}
      </div>
      <h3>{self ? 'Your purse and album' : name + '’s purse and album'}</h3>
      {r.out[i] ? <p>{name} is out of the game.</p> : (
        <>
          <CashStack cash={r.cash[i]} />
          <dl className="bzSums">
            <div><dt>Cash</dt><dd>{money(r.cash[i])}</dd></div>
            <div><dt>Property</dt><dd>{money(land)}</dd></div>
            <div><dt>Buildings</dt><dd>{money(built)}</dd></div>
            {owes > 0 && <div><dt>Bank loan</dt><dd>−{money(owes)}</dd></div>}
            <div className="all"><dt>Worth</dt><dd>{money(worth(r, i))}</dd></div>
          </dl>
          <div className="bzAlbum">
            {sets.filter((ns) => ns.some((n) => r.own[n] === i)).map((ns) => (
              <section key={ns[0]}>
                <h4 style={{ color: tint(board[ns[0]]) }}>{setName(ns[0])} <small>{ns.filter((n) => r.own[n] === i).length} of {ns.length}</small></h4>
                <div>
                  {ns.map((n) => r.own[n] === i ? (
                    <button key={n} onClick={() => set(null, n)} aria-label={board[n].name}><Stamp n={n} r={r} /></button>
                  ) : (
                    <button key={n} className="gap" onClick={() => set(null, n)}><b>{board[n].name}</b><small>{r.own[n] < 0 ? 'With the bank' : r.names[r.own[n]]}</small></button>
                  ))}
                </div>
              </section>
            ))}
            {!mine.length && <p>No stamps in this album yet.</p>}
          </div>
          {!self && (
            <div className="bzRow">
              {my && r.i >= 0 && ['roll', 'end'].includes(r.phase) && <button className="bzGold" onClick={() => trade(i)}><Handshake /> Make an offer</button>}
              {p && <button onClick={() => { close(); aim(name) }}><Smile /> React</button>}
            </div>
          )}
        </>
      )}
    </>
  )
}
function BankSheet({ r, act, busy, my, open }) {
  const i = r.i,
    playing = i >= 0 && !r.done && !r.out[i],
    free = my && ['roll', 'end'].includes(r.phase),
    owes = playing ? r.loan?.[i] || 0 : 0,
    left = playing ? credit(r, i) : 0,
    mine = playing ? r.own.flatMap((o, n) => (o === i ? [n] : [])) : []
  const forSale = board.flatMap((s, n) => (s.price && r.own[n] < 0 ? [n] : []))
  const debts = r.names.map((n, j) => [n, r.loan?.[j] || 0]).filter(([, d]) => d)
  return (
    <>
      <div className="bzBankTop"><BankArt /><div><h3>The Bank</h3><p>In the vault</p><strong>{money(r.bank ?? VAULT)}</strong></div></div>
      {playing && (
        <section className="bzCounter">
          <h4>Loans</h4>
          <p>{owes ? <>You owe <b>{money(owes)}</b>. Interest is {money(interest(owes))} each time you pass Start.</> : <>Borrow up to {money(CREDIT)}. Interest is 10% each time you pass Start.</>}</p>
          <div className="bzRow">
            <button className="bzGold" disabled={busy || !my || left < 1000} onClick={() => act('borrow', 1000)}>Borrow ₹1,000</button>
            {left >= 3000 && <button disabled={busy || !my} onClick={() => act('borrow', left)}>Borrow {money(left)}</button>}
            {owes > 0 && <button disabled={busy || !free || r.cash[i] < 1000} onClick={() => act('repay', 1000)}>Pay back ₹1,000</button>}
            {owes > 1000 && <button disabled={busy || !free || r.cash[i] < owes} onClick={() => act('repay', owes)}>Pay back all</button>}
          </div>
          {!my && <p className="bzFine">The counter opens on your turn.</p>}
        </section>
      )}
      {mine.length > 0 && (
        <section className="bzCounter">
          <h4>Mortgages and buildings</h4>
          {mine.map((n) => (
            <div className="bzBuild" key={n} style={{ '--g': tint(board[n]) } as any}>
              <b>{board[n].name}<Houses level={r.level[n]} /></b>
              <small>{r.mort[n] ? 'Mortgaged' : r.level[n] ? 'Sell a building' : 'Mortgage for half price'}</small>
              {r.mort[n] ? <button disabled={busy || !free || r.cash[i] < redeemCost(n)} onClick={() => act('redeem', n)}>Pay off · {money(redeemCost(n))}</button>
              : r.level[n] ? <button disabled={busy || !my} onClick={() => act('sell', n)}>Sell · +{money(houseCost(n) / 2)}</button>
              : <button disabled={busy || !my} onClick={() => act('mortgage', n)}>Mortgage · +{money(loan(n))}</button>}
            </div>
          ))}
        </section>
      )}
      {debts.length > 0 && <section className="bzCounter"><h4>Who owes the bank</h4>{debts.map(([n, d]) => <p key={n}>{n} · {money(d)}</p>)}</section>}
      <section className="bzCounter">
        <h4>Still for sale <small>{forSale.length} of 26</small></h4>
        <div className="bzShelf">{forSale.map((n) => <button key={n} onClick={() => open(n)} aria-label={board[n].name}><Stamp n={n} r={r} /></button>)}</div>
        {!forSale.length && <p>Everything has been sold.</p>}
      </section>
    </>
  )
}
export default function Business({ g, r, host, act, busy, aim, err, active, min, soundOn }) {
  const [sheet, setSheet] = useState<any>(null),
    [limit, setLimit] = useState('25'),
    [held, hold] = useState('')
  const root = useRef<HTMLElement>(null)
  const { pos, stage } = useWalk(r)
  const { cash, change } = useMoney(r, stage, root, soundOn)
  const event = useEvent(r, stage, soundOn)
  const live = !!r && !r.done,
    names = r ? r.names : active.map((p) => p.name),
    my = live && r.turn === r.i && !stage,
    out = live && r.i >= 0 && r.out[r.i],
    here = r && r.pos[r.turn],
    s = r && board[here]
  const person = (name) => g.ps.find((p) => p.name === name)
  const face = (i) => person(names[i])?.face || names[i]?.[0]
  const close = () => setSheet(null)
  const open = (v) => { hold(r ? r.tick + ':' + r.turn : ''); setSheet(v) }
  const offer = live && r.offer,
    asked = offer && offer.to === r.i
  // With nothing left to do the turn passes by itself. Opening anything stops that.
  const waiting = my && r.phase === 'end' && !offer && !sheet && held !== r.tick + ':' + r.turn
  useEffect(() => {
    if (!waiting || busy) return
    const t = setTimeout(() => act('end'), 7000)
    return () => clearTimeout(t)
  }, [waiting, busy, g.seq])
  useEffect(() => { if (asked || (r && r.done)) setSheet(null) }, [asked, r?.done])
  const mine = live && r.i >= 0 ? r.own.flatMap((o, n) => (o === r.i ? [n] : [])) : []
  const buildable = my && ['roll', 'end'].includes(r.phase) ? mine.filter((n) => canBuild(r, r.i, n)) : []
  const rank = r ? r.names.map((name, i) => ({ name, i, worth: worth(r, i) })).sort((a, b) => Number(r.out[a.i]) - Number(r.out[b.i]) || b.worth - a.worth) : []
  const lead = live && r.lap > 1 ? rank[0].i : -1
  const list = (ns, n) => [...ns.map((m) => board[m].name), ...(n > 0 ? [money(n)] : [])].join(' + ') || 'nothing'
  const start = r ? 'Play again' : `Start with ${active.length} players`
  // Centre stage: what is happening right now, big enough for everyone to follow
  const spotlight = () => {
    if (!live || stage) return null
    const who = (i) => <b className="bzWho" style={{ '--o': colours[i] } as any}>{r.names[i]}</b>
    if (r.phase === 'buy') {
      const poor = my && r.cash[r.i] < s.price
      return (
        <div className="bzSpot sale" key={'sale' + r.tick}>
          <Stamp n={here} r={r} />
          <div>
            <h3>{s.name}</h3>
            <p>{my ? 'Yours for' : <>{who(r.turn)} can buy it for</>} <strong>{money(s.price)}</strong></p>
            <p className="bzHint">Rent {s.kind === 'util' ? '₹40 × dice' : money(s.kind === 'ride' ? rideRent[1] : cityRent(here, 0))}{s.group ? ' · with hotel ' + money(cityRent(here, 4)) : ''}</p>
            {poor && <p className="bzHint">You are {money(s.price - r.cash[r.i])} short. The bank can lend.</p>}
            {my && (
              <div className="bzRow">
                {poor ? <button className="bzGold" onClick={() => open({ k: 'bank' })}>Visit the bank</button> : <button className="bzGold" disabled={busy} onClick={() => act('buy')}>Buy · {money(s.price)}</button>}
                <button disabled={busy} onClick={() => act('pass')}>Pass</button>
              </div>
            )}
          </div>
        </div>
      )
    }
    const e = event
    if (!e) return null
    const box = (kind, art, body) => <div className={'bzSpot ' + kind} key={e.k} style={{ '--o': colours[e.seat] } as any}>{art}<div>{body}</div></div>
    const art = e.n !== undefined && <Stamp n={e.n} r={r} word={e.type === 'sold' ? 'SOLD' : ''} />
    switch (e.type) {
      case 'sold': return box('sold', art, <><h3>Sold!</h3><p>{who(e.seat)} bought {board[e.n].name}{e.set ? ` and completes the ${setName(e.n)} set!` : '.'}</p></>)
      case 'rent': return box('rent', art, <><h3>{money(e.amount)} rent</h3><p>{who(e.seat)} pays {who(e.to)}</p></>)
      case 'note': {
        const line = notes[e.deck][e.total]
        return box('note ' + e.deck, <span className="bzDrawn">{e.deck === 'chance' ? <CircleHelp /> : <Archive />}<b>{e.total}</b></span>, <><h3>{e.deck === 'chance' ? 'Chance' : 'Community Fund'}</h3><p>{line[0]}</p><p><strong>{effect(line)}</strong> · {who(e.seat)}</p></>)
      }
      case 'jail': return box('jail', art, <><h3>Locked up!</h3><p>{who(e.seat)} is in Jail.</p></>)
      case 'tax': return box('tax', art, <><h3>{board[e.n].name}</h3><p>{who(e.seat)} {e.amount ? <>pays the bank <strong>{money(e.amount)}</strong></> : 'has nothing to pay'}</p></>)
      case 'club': return box('club', art, <><h3>Club night</h3><p>{who(e.seat)} treats everyone. <strong>{money(e.amount)}</strong></p></>)
      case 'rest': return box('rest', art, <><h3>Rest House</h3><p>{who(e.seat)} collects <strong>{money(e.amount)}</strong></p></>)
      case 'build': return box('build', art, <><h3>{r.level[e.n] > 3 ? 'Grand opening!' : 'New house'}</h3><p>{who(e.seat)} builds in {board[e.n].name}. Rent is now <strong>{money(rentFor(r, e.n))}</strong></p></>)
      case 'deal': return box('deal', <span className="bzDrawn"><Handshake /></span>, <><h3>Deal!</h3><p>{who(e.seat)} gives {list(e.give, e.amount)}</p><p>{who(e.to)} gives {list(e.want, -e.amount)}</p></>)
      case 'loan': return box('loan', <span className="bzBankSmall"><BankArt /></span>, <><h3>Bank loan</h3><p>{who(e.seat)} borrows <strong>{money(e.amount)}</strong></p></>)
      case 'bust': return box('bust', <span className="bzDrawn">{face(e.seat)}</span>, <><h3>Out of the game</h3><p>{who(e.seat)} has gone bankrupt.</p></>)
    }
    return null
  }
  const card = () => {
    if (!live || stage) return null
    if (asked)
      return (
        <div className="bzCard">
          <h3>{r.names[offer.from]} has an offer</h3>
          <div className="bzSwap">
            <div><small>You get</small><span>{offer.give.map((n) => <Stamp key={n} n={n} r={r} />)}</span><b>{list(offer.give, offer.cash)}</b></div>
            <div><small>You give</small><span>{offer.want.map((n) => <Stamp key={n} n={n} r={r} />)}</span><b>{list(offer.want, -offer.cash)}</b></div>
          </div>
          <div className="bzRow"><button className="bzGold" disabled={busy} onClick={() => act('accept')}>Accept</button><button disabled={busy} onClick={() => act('decline')}>No thanks</button></div>
        </div>
      )
    if (my && offer) return <div className="bzCard"><p>Waiting for {r.names[offer.to]} to answer.</p><button disabled={busy} onClick={() => act('withdraw')}>Take it back</button></div>
    if (my && r.phase === 'debt') {
      const broke = canRaise(r, r.i) < r.debt.amount,
        ok = r.cash[r.i] >= r.debt.amount
      return (
        <div className="bzCard">
          <h3>You owe {money(r.debt.amount)}</h3>
          <p>{r.debt.why}. You have {money(r.cash[r.i])}. {broke ? 'Even with a bank loan, everything you own will not cover it.' : ok ? '' : 'Raise it yourself at the bank, or let the bank sort it out: it mortgages first, then lends, then buys back buildings.'}</p>
          <div className="bzRow">
            <button className="bzGold" disabled={busy} onClick={() => act('pay')}>{broke ? 'Declare bankruptcy' : ok ? 'Pay ' + money(r.debt.amount) : 'Raise the cash and pay'}</button>
            {!broke && !ok && <button onClick={() => open({ k: 'bank' })}>Visit the bank</button>}
          </div>
        </div>
      )
    }
    return null
  }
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
  const left = r ? board.filter((q, n) => q.price && r.own[n] < 0).length : 26
  const lines = r && (stage ? r.log.slice(1) : r.log)
  return (
    <section className="bizA" ref={root}>
      <div className="bzBar">
        <h2>Ind Business</h2>
        {r && <span className="bzPill">Round {r.lap}{r.limit ? ' of ' + r.limit : ''}</span>}
        {live && !g.solo && r.deadline && <TurnClock r={r} />}
        <span className="bzGrow" />
        <button onClick={() => open({ k: 'rules' })}><BookOpen /> Rules</button>
        {live && host && <button onClick={() => confirm('End this game without a winner?') && act('abort')}>End game</button>}
      </div>
      {err && <p className="bzWarn" role="alert">{err}</p>}
      <div className={'bzLayout' + (names.length > 3 ? ' crowd' : '')}>
        <div className="bzPlayers">
          {names.map((name, i) => {
            const p = person(name),
              d = change.by[i],
              owned = r ? r.own.filter((o) => o === i).length : 0
            return (
              <button key={name} data-purse={i} className={'bzTicket ' + (live && r.turn === i ? 'on ' : '') + (r?.out[i] ? 'gone' : '')} style={{ '--o': colours[i] } as any}
                disabled={!r} onClick={() => open({ k: 'player', i })} aria-label={r ? `${name}, ${money(r.cash[i])}, ${owned} properties. Open album` : name}>
                <span className="stub"><i>{face(i)}</i></span>
                <span className="body">
                  <span className="who"><b>{name}</b>{p === g.ps[g.me] && <small>You</small>}{i === lead && <small className="lead">Richest</small>}{!!r?.jail[i] && <small><Lock /> Jail</small>}{p?.offline && <small>Offline</small>}</span>
                  <strong>{r?.out[i] ? 'Out' : money(cash[i] ?? START_CASH)}</strong>
                  <Holdings r={r} i={i} />
                </span>
                {!!d && <em key={change.k} className={'bzDelta ' + (d > 0 ? 'up' : 'down')}>{d > 0 ? '+' : '−'}{money(Math.abs(d))}</em>}
                {p?.reaction && <em className="bzReact">{p.reaction.emoji}</em>}
              </button>
            )
          })}
        </div>
        <div className="bzBoard">
          <div className="bzGrid">
            {board.map((q, n) => {
              const [row, col] = cell(n),
                o = r ? r.own[n] : -1
              return (
                <button key={n} className={'bzSq' + (live && !stage && here === n ? ' here' : '')} style={{ gridArea: `${row}/${col}` }} onClick={() => open({ k: 'deed', n })}
                  aria-label={`${q.name}${q.price ? ', ' + money(q.price) : ''}${o >= 0 ? ', owned by ' + r.names[o] : ''}`}>
                  <Stamp n={n} r={r} />
                </button>
              )
            })}
            <div className="bzMid">
              <Notes deck="fund" odd={false} r={stage ? null : r} open={() => open({ k: 'notes', deck: 'fund' })} />
              <Notes deck="chance" odd r={stage ? null : r} open={() => open({ k: 'notes', deck: 'chance' })} />
              <div className="bzTitle"><b>Ind Business</b></div>
              <div className="bzCentre">
                <button className="bzBank" data-purse="bank" disabled={!r} onClick={() => open({ k: 'bank' })} aria-label="Open the bank"><BankArt /><span>Bank</span></button>
                <button className={'bzDice' + (stage === 'dice' ? ' big' : '')} disabled={!(my && r.phase === 'roll') || busy} onClick={() => act('roll')} aria-label="Throw the dice">
                  <span><Die v={r?.dice[0] || 3} rolling={stage === 'dice'} /><Die v={r?.dice[1] || 4} rolling={stage === 'dice'} /></span>
                  <em>{my && r.phase === 'roll' ? 'Tap to throw' : live ? (stage === 'dice' ? 'Rolling…' : r.dice[0] + r.dice[1]) : ''}</em>
                </button>
                <button className="bzPack" disabled={!r} onClick={() => open({ k: 'bank' })} aria-label={left + ' properties still for sale'}><span><Stamp n={35} plain /></span><b>{left} left</b></button>
              </div>
              <Notes deck="chance" odd={false} r={stage ? null : r} open={() => open({ k: 'notes', deck: 'chance' })} />
              <Notes deck="fund" odd r={stage ? null : r} open={() => open({ k: 'notes', deck: 'fund' })} />
              <div className="bzStage" aria-live="polite">{spotlight()}</div>
            </div>
          </div>
          <div className="bzPawns" aria-hidden="true">
            {names.map((name, i) => {
              if (r?.out[i]) return null
              const at = pos[i] ?? 0,
                [row, col] = cell(at),
                mates = names.map((_, j) => j).filter((j) => !r?.out[j] && (pos[j] ?? 0) === at),
                k = mates.indexOf(i),
                spread = at % 9 === 0 ? 3.8 : 2.4,
                dx = mates.length > 1 ? ((k % 3) - (Math.min(mates.length, 3) - 1) / 2) * spread : 0,
                dy = mates.length > 3 ? (k < 3 ? -1.6 : 1.6) : 0
              return (
                <span key={name} className={'bzPawn' + (live && r.turn === i ? ' on' : '') + (stage === 'walk' && r.trail?.seat === i ? ' walking' : '')}
                  style={{ left: mid(col) + dx + 'cqw', top: mid(row) + (row > 1 && row < 10 ? 2.7 : 1.6) + dy + 'cqw', '--o': colours[i], zIndex: 3 + row + k } as any}>
                  <span><svg viewBox="0 0 40 30"><path d="M12 1h16q-2 9 8 19 3 3 1 7-17 5-34 0-2-4 1-7Q14 10 12 1z" fill="var(--o)" stroke="#fff" strokeWidth="2" /><path d="M15 4q0 9-7 17" stroke="#fff9" strokeWidth="3" fill="none" strokeLinecap="round" /></svg><i>{face(i)}</i></span>
                </span>
              )
            })}
          </div>
        </div>
        <aside className="bzSide">
          {!live ? (
            <div className="bzPanel paper">
              {r ? (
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
                    {active.length < min ? 'Waiting for one more player' : start}
                  </button>
                </>
              ) : <p>Waiting for the host to start.</p>}
            </div>
          ) : (
            <div className={'bzPanel bzTurn' + (my || asked ? ' mine' : '')} style={{ '--o': colours[r.turn] } as any} role="status">
              <h3><i>{face(r.turn)}</i>{r.turn === r.i ? 'Your turn' : r.names[r.turn] + '’s turn'}</h3>
              <p>{stage ? (stage === 'dice' ? 'The dice are rolling…' : `${r.names[r.trail.seat]} moves ${r.dice[0] + r.dice[1]}.`) : r.message}</p>
              {card()}
              {control && <div className="bzRow">{control}</div>}
              {my && !offer && ['roll', 'end'].includes(r.phase) && (
                <div className="bzRow three">
                  <button onClick={() => open({ k: 'build' })} disabled={!buildable.length}><Building2 /> Build</button>
                  <button onClick={() => open({ k: 'trade' })} disabled={!r.own.some((o) => o >= 0)}><Handshake /> Trade</button>
                  <button onClick={() => open({ k: 'bank' })}><Landmark /> Bank</button>
                </div>
              )}
              {out && <p>You are out. Stay and watch.</p>}
              {r.i < 0 && <p>You are watching. You can play the next game.</p>}
            </div>
          )}
          {mine.length > 0 && (
            <div className="bzPanel paper">
              <h4>Your stamps</h4>
              <div className="bzShelf">{mine.map((n) => <button key={n} onClick={() => open({ k: 'deed', n })} aria-label={board[n].name}><Stamp n={n} r={r} /></button>)}</div>
            </div>
          )}
          {r && (
            <div className="bzPanel bzLog">
              <h4>What just happened</h4>
              {lines.slice(0, 4).map((t, k) => <p key={lines.length - k + t}>{t}</p>)}
              {lines.length > 4 && <details><summary>Earlier moves</summary>{lines.slice(4).map((t, k) => <p key={lines.length - k + t}>{t}</p>)}</details>}
            </div>
          )}
        </aside>
      </div>
      {sheet && (
        <Sheet title="Ind Business" close={close}>
          {sheet.k === 'rules' ? <Rules />
          : sheet.k === 'notes' ? <DeckList deck={sheet.deck} r={r} />
          : sheet.k === 'deed' ? <Deed n={sheet.n} {...{ r, act, busy, my }} trade={(to, n) => setSheet({ k: 'trade', to, n })} />
          : sheet.k === 'player' ? <PlayerSheet {...{ g, r, my, aim, close }} i={sheet.i} set={(i, n) => setSheet(n === undefined ? { k: 'player', i } : { k: 'deed', n })} trade={(to) => setSheet({ k: 'trade', to })} />
          : sheet.k === 'bank' ? <BankSheet {...{ r, act, busy, my }} open={(n) => setSheet({ k: 'deed', n })} />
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
