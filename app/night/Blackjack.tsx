import {output} from '../audio-mix'
import { useState, useEffect, useRef } from 'react'
import {
  CircleHelp,
  RotateCcw,
  X,
  Plus,
  Hand,
  Copy,
  Columns2,
} from 'lucide-react'
import { choices, total } from './blackjack.mjs'
import TurnClock from './TurnClock'
import './blackjack.css'

const suits = { h: '♥', d: '♦', s: '♠', c: '♣' }
const inks = ['#238967', '#be3c4f', '#295cac', '#7e479f', '#222637']
const values = [1, 5, 10, 25, 100]
function chip(n) {
  return (
    <span className="bjChip" style={{ '--ink': inks[values.indexOf(n)] }}>
      <b>{n}</b>
    </span>
  )
}
function Card({ card, delay = 0 }) {
  const rank = card?.[0] === 'T' ? '10' : card?.[0],
    suit = suits[card?.[1]]
  return (
    <div
      className={
        'bjCard ' + (!card ? 'bjBack' : 'hd'.includes(card[1]) ? 'bjRed' : '')
      }
      style={{ animationDelay: delay + 'ms' }}
      aria-label={card ? rank + suit : 'Face down'}
    >
      {card ? (
        <>
          <b>
            {rank}
            <small>{suit}</small>
          </b>
          <em>{suit}</em>
          <b>
            {rank}
            <small>{suit}</small>
          </b>
        </>
      ) : (
        <span>♠</span>
      )}
    </div>
  )
}
function Row({ cards, seat = 0, count = 1, dealer = false }) {
  return (
    <div
      className="bjRow"
      style={{
        '--overlap':
          cards.length > 5
            ? '-0.76em'
            : cards.length > 3
              ? '-0.62em'
              : '-0.40em',
      }}
    >
      {cards.map((card, j) => (
        <Card
          key={j + ':' + card}
          card={card}
          delay={j < 2 ? (j * count + seat) * 75 : dealer ? (j - 1) * 270 : 0}
        />
      ))}
    </div>
  )
}
const labels = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' }
const icons = { hit: Plus, stand: Hand, double: Copy, split: Columns2 }
const signed = (n) => (n > 0 ? '+' + n : String(n))
let sound
function chime(win = false) {
  try {
    sound ??= new AudioContext()
    if (sound.state === 'suspended') sound.resume()
    for (const [j, f] of (win
      ? [523, 659, 784, 1046]
      : [1240, 1740]
    ).entries()) {
      const o = sound.createOscillator(),
        v = sound.createGain(),
        at = sound.currentTime + j * (win ? 0.105 : 0.022)
      o.frequency.value = f
      v.gain.setValueAtTime(0.06, at)
      v.gain.exponentialRampToValueAtTime(0.0001, at + (win ? 0.34 : 0.08))
      o.connect(v)
      v.connect(output(sound))
      o.start(at)
      o.stop(at + 0.4)
    }
  } catch {}
}
export default function Blackjack({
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
  const [bet, setBet] = useState(0),
    [rules, toggle] = useState(false)
  const bets = r?.stage === 'bets',
    done = r?.done,
    settled = r?.stage === 'settled'
  const i = r?.i,
    canBet = bets && i >= 0 && r.stake[i] === null
  const mine = r?.stage === 'play' && i >= 0 && r.turn === i
  const [reveal, show] = useState(false)
  const initial = useRef(!settled)
  const balance = r && i >= 0 ? r.balance[i] : g.ps[g.me].stack
  const names = r?.names || active.map((p) => p.name)
  const count = names.length + 1
  const payout =
    settled && i >= 0 && r.stake[i] ? r.balance[i] - r.initial[i] : null
  useEffect(() => {
    if (!settled) return
    show(false)
    const t = setTimeout(
      () => {
        show(true)
        if (initial.current && soundOn && payout > 0) chime(true)
      },
      count * 160 + Math.max(0, r.dealer.length - 2) * 270 + 420,
    )
    return () => clearTimeout(t)
  }, [settled])
  function play(op, v) {
    if (soundOn) chime()
    act(op, v)
  }
  function seat(name, j) {
    const player = g.ps.find((p) => p.name === name && !p.left)
    const lane = r?.lanes[j] || []
    const current = r?.turn === j
    const delta = settled ? r.balance[j] - r.initial[j] : 0
    return (
      <div
        key={name}
        className={
          'bjSeat ' + (current ? 'bjTurn ' : '') + (j === i ? 'bjSelf' : '')
        }
      >
        <div className="bjHands">
          {lane.length ? (
            lane.map((h, k) => (
              <div
                key={k}
                className={
                  'bjHand ' + (current && r.index === k ? 'bjFocus' : '')
                }
              >
                <Row cards={h.cards} seat={j} count={count} />
                <span
                  className={'bjTotal ' + (total(h.cards) > 21 ? 'isBust' : '')}
                >
                  {total(h.cards)} ·{' '}
                  {settled && reveal ? h.outcome : h.bet + ' chips'}
                </span>
              </div>
            ))
          ) : (
            <div className="bjSpot">
              {bets ? (
                r.stake[j] === null ? (
                  'Betting'
                ) : r.stake[j] === 0 ? (
                  'Sitting out'
                ) : (
                  <>
                    {chip(values.findLast((n) => n <= r.stake[j]))}
                    <strong>{r.stake[j]} in</strong>
                  </>
                )
              ) : (
                '♠'
              )}
            </div>
          )}
        </div>
        <button
          className="bjName"
          disabled={!player || player === g.ps[g.me]}
          onClick={() => aim(name)}
        >
          <b>{player?.reaction?.emoji || player?.face || '♠'}</b>
          <span>
            {name}
            {player === g.ps[g.me] ? ' · You' : ''}
            <small>
              {settled && !reveal
                ? 'Counting…'
                : (r ? r.balance[j] : player?.stack) + ' chips'}
              {player?.offline ? ' · Offline' : ''}
            </small>
          </span>
          {settled && reveal && r.stake[j] > 0 && (
            <strong className={delta < 0 ? 'lost' : ''}>{signed(delta)}</strong>
          )}
        </button>
      </div>
    )
  }
  return (
    <section className="bjRoom">
      <div className="bjMarquee">
        <div>
          <small>CHIPS WITH CHAI</small>
          <h2>Blackjack</h2>
        </div>
        <span>
          {r && !done ? <TurnClock r={r} /> : <small>PLAY CHIPS</small>}
          <button aria-label="Blackjack rules" onClick={() => toggle(true)}>
            <CircleHelp />
            Rules
          </button>
        </span>
      </div>
      <div className="bjTable">
        <div className="bjTray" aria-hidden="true">
          {[5, 1, 10, 100, 25].map((n) => (
            <div key={n}>{chip(n)}</div>
          ))}
        </div>
        <div className="bjShoe" aria-hidden="true">
          <Card />
        </div>
        <div className="bjDealer">
          <small>
            DEALER{' '}
            {r?.dealer.length > 0 && (
              <b>{settled && !reveal ? '…' : total(r.dealer)}</b>
            )}
          </small>
          <Row
            cards={
              !r?.dealer.length
                ? [null, null]
                : settled
                  ? r.dealer
                  : [r.dealer[0], null]
            }
            count={count}
            seat={names.length}
            dealer
          />
        </div>
        <div className="bjStamp">
          <span>♦</span> BLACKJACK PAYS 3 TO 2 <span>♦</span>
          <small>Dealer stands on all 17s</small>
        </div>
        <div className="bjSeats" data-seats={names.length}>
          {names.map(seat)}
          {!names.length && <p>Waiting for a player with chips</p>}
        </div>
      </div>
      <div className="bjDock">
        {err && <p role="alert">{err}</p>}
        {!r || done ? (
          <div className="bjSummary">
            <div aria-live="polite">
              <strong>
                {!r
                  ? 'Take a seat'
                  : !settled
                    ? 'No bets placed'
                    : !reveal
                      ? 'Dealer reveals…'
                      : payout === null
                        ? r.message
                        : payout > 0
                          ? 'You won ' + payout + ' chips'
                          : payout < 0
                            ? 'You lost ' + -payout + ' chips'
                            : 'Even hand'}
              </strong>
              <small>
                {!r
                  ? 'Play solo or invite up to four friends'
                  : settled && reveal && payout !== null
                    ? r.message +
                      ' · ' +
                      r.lanes[i].map((h) => h.outcome).join(' / ')
                    : 'Play chips only'}
              </small>
            </div>
            {host ? (
              <button
                className="gold"
                disabled={
                  busy || g.proposal || !active.length || (settled && !reveal)
                }
                onClick={() => play('start')}
              >
                {r ? 'Next hand' : 'Open betting'}
              </button>
            ) : (
              <span>Waiting for host</span>
            )}
          </div>
        ) : canBet ? (
          <div className="bjBet">
            <span>
              <small>YOUR BET</small>
              <strong>{bet}</strong>
              <small>of {balance}</small>
            </span>
            <div className="bjCoins">
              {values.map((n) => (
                <button
                  aria-label={'Add ' + n}
                  key={n}
                  disabled={busy || bet + n > balance}
                  onClick={() => {
                    if (soundOn) chime()
                    setBet((b) => Math.min(balance, b + n))
                  }}
                >
                  {chip(n)}
                </button>
              ))}
            </div>
            <button
              aria-label="Clear bet"
              disabled={!bet}
              onClick={() => setBet(0)}
            >
              <RotateCcw />
            </button>
            <button
              className="gold"
              disabled={!bet || busy}
              onClick={() => play('wager', bet)}
            >
              Bet {bet}
            </button>
            <button disabled={busy} onClick={() => play('wager', 0)}>
              Skip
            </button>
          </div>
        ) : bets ? (
          <strong>
            Waiting for bets · {r.stake.filter((v) => v !== null).length} /{' '}
            {names.length}
          </strong>
        ) : (
          <div className="bjPlay">
            <strong>
              {mine
                ? 'Your turn' +
                  (r.lanes[i].length > 1 ? ' · Hand ' + (r.index + 1) : '')
                : names[r.turn] + (g.thinking ? ' is thinking…' : ' to play')}
            </strong>
            {mine ? (
              choices(r, i).map((op) => {
                const Icon = icons[op]
                return (
                  <button
                    key={op}
                    className={op === 'hit' ? 'gold' : ''}
                    disabled={busy}
                    onClick={() => play(op)}
                  >
                    <Icon />
                    {labels[op]}
                  </button>
                )
              })
            ) : (
              <small>{r.message}</small>
            )}
          </div>
        )}
      </div>
      {rules && (
        <div className="overlay">
          <section className="dialog" role="dialog">
            <button
              className="x"
              aria-label="Close rules"
              onClick={() => toggle(false)}
            >
              <X />
            </button>
            <h2>Blackjack</h2>
            <p>{help}</p>
            <p>
              Tap chips to build your bet. Hit draws a card. Stand keeps your
              total. Double doubles your bet. Split creates a second hand for
              the same stake.
            </p>
          </section>
        </div>
      )}
    </section>
  )
}
