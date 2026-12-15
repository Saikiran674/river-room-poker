import { shuffle, deck, ranks, check, next, finish } from './core.mjs'
const rank = (c) => ranks.indexOf(c[0]) + 2
const distinct = (list) => new Set(list).size === list.length
const run = (cards, len) => {
  if (
    !cards.length ||
    !cards.every((c) => c[1] === cards[0][1]) ||
    !distinct(cards)
  )
    return false
  const v = cards.map(rank)
  return [v, v.map((n) => (n === 14 ? 1 : n))].some(
    (a) => Math.max(...a) - Math.min(...a) < len,
  )
}
// Partition the full hand into disjoint melds. Require two runs, one natural.
export function declare(cards, wild) {
  if (cards.length !== 13) return null
  const groups = Array.from({ length: 13 }, () => [])
  for (let mask = 1; mask < 8192; mask++) {
    const part = cards.filter((_, i) => mask & (1 << i)),
      n = part.length
    if (n < 3) continue
    const natural = part.filter((c) => c !== 'X' && c[0] !== wild)
    const pure = !part.includes('X') && run(part, n)
    const sequence = pure || run(natural, n)
    const set =
      n <= 4 &&
      natural.length > 0 &&
      distinct(natural) &&
      natural.every((c) => c[0] === natural[0][0])
    if (sequence || set)
      groups[31 - Math.clz32(mask & -mask)].push({ mask, part, pure, sequence })
  }
  const misses = new Set()
  function solve(mask, seq, pure) {
    if (!mask) return seq >= 2 && pure ? [] : null
    const key = mask * 10 + Math.min(2, seq) * 2 + Number(pure)
    if (misses.has(key)) return null
    for (const x of groups[31 - Math.clz32(mask & -mask)]) {
      if ((x.mask & mask) !== x.mask) continue
      const rest = solve(
        mask ^ x.mask,
        seq + Number(x.sequence),
        pure || x.pure,
      )
      if (rest) return [x.part, ...rest]
    }
    misses.add(key)
    return null
  }
  return solve(8191, 0, false)
}
export function rummyStart(r) {
  const stock = shuffle([...deck(), ...deck(), 'X', 'X'])
  r.hands = r.names.map(() => stock.splice(0, 13))
  r.cut = stock.pop()
  r.wild = r.cut === 'X' ? 'A' : r.cut[0]
  r.pile = [stock.pop()]
  r.stock = stock
  r.drawn = false
}
export function rummy(r, i, a) {
  check(i === r.turn)
  const hand = r.hands[i]
  if (!r.drawn) {
    check(['stock', 'open'].includes(a.op))
    if (!r.stock.length && r.pile.length > 1)
      r.stock = shuffle(r.pile.splice(0, r.pile.length - 1))
    const source = a.op === 'open' ? r.pile : r.stock
    check(source.length, 'That pile is empty.')
    r.pickup = a.op === 'open' ? source.at(-1) : null
    hand.push(source.pop())
    r.drawn = true
    r.message = r.names[i] + ' drew a card.'
    return
  }
  check(
    ['discard', 'declare'].includes(a.op) &&
      Number.isInteger(a.value) &&
      hand[a.value],
  )
  check(hand[a.value] !== r.pickup, 'Keep the open card you just picked up.')
  const remaining = hand.filter((_, j) => j !== a.value)
  if (a.op === 'declare') {
    const groups = declare(remaining, r.wild)
    check(
      groups,
      'You need two runs including a pure run. All remaining cards must form runs or sets.',
    )
    r.groups = groups
    finish(r, [i], 'Valid declaration · 13 cards')
  } else {
    r.turn = next(r, i)
    r.message = r.names[i] + ' discarded.'
  }
  r.pile.push(hand.splice(a.value, 1)[0])
  r.drawn = false
  r.pickup = null
}

// A-K-Q, then A-2-3, then K-Q-J. Larger tuples win.
export function teenScore(cards) {
  const v = cards.map(rank).sort((a, b) => b - a),
    [a, b, c] = v
  const suit = cards.every((k) => k[1] === cards[0][1])
  const straight =
    a === 14 && b === 3 && c === 2 ? 13.5 : a === b + 1 && b === c + 1 ? a : 0
  if (a === c) return [5, a]
  if (straight) return [suit ? 4 : 3, straight]
  if (suit) return [2, ...v]
  if (a === b || b === c) return [1, b, a === b ? c : a]
  return [0, ...v]
}
export function compare(l, r) {
  const a = teenScore(l),
    b = teenScore(r)
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}
export const teenRanks = [
  'High card',
  'Pair',
  'Color',
  'Sequence',
  'Pure sequence',
  'Trail',
]
export function teenStart(r) {
  const cards = shuffle(deck())
  r.hands = r.names.map(() => cards.splice(0, 3))
  r.seen = r.names.map(() => false)
  r.packed = []
  r.stake = r.boot
  r.paid = r.names.map(() => r.boot)
  r.pot = r.boot * r.names.length
  r.balance = r.initial.map((n) => n - r.boot)
  r.steps = 0
}
function payPot(r, live) {
  let best = live[0]
  for (const j of live) if (compare(r.hands[j], r.hands[best]) > 0) best = j
  const won = live.filter((j) => compare(r.hands[j], r.hands[best]) === 0)
  won.forEach(
    (j, k) =>
      (r.balance[j] +=
        Math.floor(r.pot / won.length) + Number(k < r.pot % won.length)),
  )
  r.reveal = live.length > 1 ? live : []
  finish(
    r,
    won,
    r.pot +
      ' chips · ' +
      (live.length > 1
        ? teenRanks[teenScore(r.hands[best])[0]]
        : 'All others packed'),
  )
}
export function teen(r, i, a, depart = false) {
  check(!r.packed.includes(i))
  if (a.op === 'see') {
    check(!r.seen[i])
    r.seen[i] = true
    return
  }
  check(i === r.turn || depart)
  const prior = r.turn
  const live = () =>
    r.names.map((_, j) => j).filter((j) => !r.packed.includes(j))
  const others = live().filter((j) => j !== i)
  if (a.op === 'pack') {
    r.packed.push(i)
    r.message = r.names[i] + ' packed.'
  } else {
    check(['play', 'double', 'show'].includes(a.op))
    if (a.op === 'show')
      check(others.length === 1, 'Show is available heads up.')
    const stake = r.stake * (a.op === 'double' ? 2 : 1),
      cost = stake * (r.seen[i] ? 2 : 1)
    check(cost <= r.balance[i], 'Insufficient chips.')
    r.stake = stake
    r.pot += cost
    r.balance[i] -= cost
    r.paid[i] += cost
    r.message = r.names[i] + ' played ' + cost + ' chips.'
    if (a.op === 'show') return payPot(r, live())
  }
  r.steps++
  if (
    live().length === 1 ||
    r.steps >= 40 ||
    r.pot >= r.boot * 100 ||
    live().some((j) => r.balance[j] === 0)
  )
    return payPot(r, live())
  r.turn = prior === i ? next(r, i, r.packed) : prior
}
