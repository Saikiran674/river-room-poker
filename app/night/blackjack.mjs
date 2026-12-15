import { check, deck, shuffle, finish } from './core.mjs'

export const value = (c) =>
  c[0] === 'A' ? 11 : Math.min(10, '--23456789TJQK'.indexOf(c[0]))
export function total(cards) {
  let sum = 0,
    aces = 0
  for (const card of cards) {
    sum += value(card)
    if (card[0] === 'A') aces++
  }
  while (sum > 21 && aces > 0) {
    sum -= 10
    aces--
  }
  return sum
}
export function blackjackStart(r) {
  Object.assign(r, {
    stage: 'bets',
    turn: -1,
    stake: r.names.map(() => null),
    balance: [...r.initial],
    lanes: r.names.map(() => []),
    dealer: [],
    stock: shuffle(Array.from({ length: 6 }, deck).flat()),
    message: 'Place your bets',
    deadline: Date.now() + r.seconds * 1000,
  })
}
const natural = (h) => !h.split && h.cards.length === 2 && total(h.cards) === 21
export function choices(r, i) {
  const h = r.lanes[i]?.[r.index]
  if (r.done || r.stage !== 'play' || i !== r.turn || !h) return []
  const actions = ['hit', 'stand']
  if (h.cards.length === 2 && r.balance[i] >= h.bet) {
    actions.push('double')
    if (!h.split && value(h.cards[0]) === value(h.cards[1]))
      actions.push('split')
  }
  return actions
}
function payout(r) {
  r.dealer.push(r.pickup)
  delete r.pickup
  if (r.lanes.flat().some((h) => total(h.cards) <= 21 && !natural(h))) {
    while (total(r.dealer) < 17) r.dealer.push(r.stock.pop())
  }
  const house = total(r.dealer),
    bj = house === 21 && r.dealer.length === 2
  const winners = []
  r.lanes.forEach((lane, i) => {
    for (const h of lane) {
      const score = total(h.cards)
      h.outcome =
        score > 21
          ? 'Bust'
          : bj
            ? natural(h)
              ? 'Push'
              : 'Loss'
            : natural(h)
              ? 'Blackjack'
              : house > 21 || score > house
                ? 'Win'
                : score === house
                  ? 'Push'
                  : 'Loss'
      h.net = {
        Blackjack: Math.floor(1.5 * h.bet),
        Win: h.bet,
        Push: 0,
        Loss: -h.bet,
        Bust: -h.bet,
      }[h.outcome]
      r.balance[i] += h.bet + h.net
    }
    if (r.balance[i] > r.initial[i]) winners.push(i)
  })
  r.stage = 'settled'
  finish(
    r,
    winners,
    bj
      ? 'Dealer blackjack'
      : house > 21
        ? 'Dealer busts'
        : house < 17
          ? 'Dealer shows ' + house
          : 'Dealer stands on ' + house,
  )
}
function advance(r) {
  for (let i = 0; i < r.lanes.length; i++) {
    if (r.gone?.includes(i)) continue
    const index = r.lanes[i].findIndex((h) => !h.closed && total(h.cards) < 21)
    if (index < 0) continue
    r.turn = i
    r.index = index
    r.deadline = Date.now() + r.seconds * 1000
    return
  }
  payout(r)
}
function deal(r) {
  if (r.stake.includes(null)) return
  if (!r.stake.some(Boolean)) {
    r.stage = 'cancelled'
    finish(r, [], 'No bets placed')
    return
  }
  r.stage = 'play'
  for (let pass = 0; pass < 2; pass++) {
    r.stake.forEach((bet, i) => {
      if (!bet) return
      if (!pass) r.lanes[i].push({ cards: [], bet })
      r.lanes[i][0].cards.push(r.stock.pop())
    })
    if (pass) r.pickup = r.stock.pop()
    else r.dealer.push(r.stock.pop())
  }
  r.message = 'Cards dealt'
  if (total([...r.dealer, r.pickup]) === 21) payout(r)
  else advance(r)
}
export function blackjack(r, i, { op, value: bet }) {
  check(!r.done && i >= 0 && i < r.names.length)
  if (r.stage === 'bets') {
    check(op === 'wager' && r.stake[i] === null)
    check(
      Number.isSafeInteger(bet) && bet >= 0 && bet <= r.balance[i],
      'Choose a bet within your stack.',
    )
    r.stake[i] = bet
    r.balance[i] -= bet
    deal(r)
    return
  }
  check(choices(r, i).includes(op))
  const h = r.lanes[i][r.index]
  r.message =
    r.names[i] +
    ' ' +
    { hit: 'hits', stand: 'stands', double: 'doubles', split: 'splits' }[op]
  if (op === 'double' || op === 'split') r.balance[i] -= h.bet
  if (op === 'split') {
    const second = h.cards.pop()
    h.split = true
    h.closed = second[0] === 'A'
    h.cards.push(r.stock.pop())
    r.lanes[i].push({
      cards: [second, r.stock.pop()],
      split: true,
      bet: h.bet,
      closed: h.closed,
    })
  } else {
    if (op === 'double') h.bet *= 2
    if (op !== 'stand') h.cards.push(r.stock.pop())
    if (op !== 'hit') h.closed = true
  }
  advance(r)
}
export function autoStand(r, i) {
  if (r.stage === 'bets') {
    if (r.stake[i] === null) blackjack(r, i, { op: 'wager', value: 0 })
  } else if (!r.done) {
    for (const h of r.lanes[i]) h.closed = true
    if (r.turn === i) advance(r)
  }
}
export function blackjackTimeout(r) {
  if (r.stage === 'bets') {
    r.stake = r.stake.map((v) => v ?? 0)
    deal(r)
  } else {
    const name = r.names[r.turn]
    blackjack(r, r.turn, { op: 'stand' })
    if (!r.done) r.message = name + ' timed out · Stand'
  }
}
