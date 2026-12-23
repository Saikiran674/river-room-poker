// Ind Business: a property trading game on a 36-square board. The server owns every rule.
import { check, random, finish } from './core.mjs'
export const START_CASH = 15000
export const SALARY = 1500
export const BAIL = 500
export const TREAT = 200
// Every rupee in play came from this vault, so cash + bank always adds up to VAULT.
export const VAULT = 1000000
export const CREDIT = 5000
export const interest = (owed) => owed / 10
export const groups = {
  east: ['East', '#0b7a80'],
  central: ['Central', '#c65a10'],
  north: ['North', '#74389c'],
  west: ['West', '#c02460'],
  south: ['South', '#2b7a2f'],
  metro: ['Metro', '#23408f'],
}
const city = (name, code, group, price) => ({ kind: 'city', name, code, group, price })
const ride = (name, code) => ({ kind: 'ride', name, code, price: 2000 })
const util = (name, code) => ({ kind: 'util', name, code, price: 1800 })
const spot = (kind, name, code) => ({ kind, name, code })
// Clockwise from Start. Corners are 0, 9, 18 and 27.
export const board = [
  spot('start', 'Start', 'START'),
  city('Guwahati', 'GHY', 'east', 1200),
  city('Bhubaneswar', 'BBS', 'east', 1300),
  spot('chance', 'Chance', 'CHNC'),
  city('Kolkata', 'KOL', 'east', 1600),
  ride('Railway', 'RAIL'),
  spot('income', 'Income Tax', 'TAX'),
  city('Raipur', 'RPR', 'central', 1700),
  city('Nagpur', 'NAG', 'central', 1800),
  spot('jail', 'Jail', 'JAIL'),
  city('Bhopal', 'BPL', 'central', 2000),
  util('Electricity', 'ELEC'),
  city('Varanasi', 'VNS', 'north', 2200),
  city('Lucknow', 'LKO', 'north', 2300),
  spot('fund', 'Community Fund', 'FUND'),
  city('Agra', 'AGR', 'north', 2400),
  ride('Bus', 'BUS'),
  city('Amritsar', 'ASR', 'north', 2600),
  spot('club', 'Club', 'CLUB'),
  city('Jaipur', 'JAI', 'west', 2700),
  city('Udaipur', 'UDR', 'west', 2800),
  spot('chance', 'Chance', 'CHNC'),
  city('Surat', 'SUR', 'west', 3000),
  ride('Airport', 'AIR'),
  city('Pune', 'PUN', 'west', 3200),
  city('Kochi', 'KOC', 'south', 3400),
  city('Hyderabad', 'HYD', 'south', 3600),
  spot('rest', 'Rest House', 'REST'),
  city('Chennai', 'CHE', 'south', 3800),
  spot('fund', 'Community Fund', 'FUND'),
  city('Bengaluru', 'BLR', 'south', 4200),
  util('Water Works', 'WATR'),
  ride('Ferry', 'FERY'),
  city('Delhi', 'DEL', 'metro', 4800),
  spot('wealth', 'Wealth Tax', 'TAX'),
  city('Mumbai', 'MUM', 'metro', 5500),
]
export const JAIL = 9
const REST = 27
// The dice total that brought you here picks the line: [message, short name, effect, amount]
export const notes = {
  chance: {
    2: ['Caught on the train without a ticket. Go to Jail.', 'No ticket', 'jail'],
    3: ['A film crew hires your building for a shoot.', 'Film shoot', 'cash', 1500],
    4: ['Traffic challan for jumping a signal.', 'Traffic challan', 'fine', 500],
    5: ['Your lucky draw coupon wins a prize.', 'Lucky draw', 'cash', 800],
    6: ['Your phone falls in the river. Buy a new one.', 'New phone', 'fine', 700],
    7: ['All signals are green. Go straight to Start.', 'Green signals', 'start'],
    8: ['Your scooter needs a new engine.', 'Scooter repair', 'fine', 1000],
    9: ['Your stall sells out at the mela.', 'Mela stall', 'cash', 1200],
    10: ['Monsoon damage: ₹150 a house, ₹500 a hotel.', 'Monsoon damage', 'repair', 150, 500],
    11: ['Your cricket team lifts the trophy.', 'Cricket trophy', 'cash', 2000],
    12: ['You lost the cricket bet. Treat every player.', 'Cricket bet', 'payeach', 250],
  },
  fund: {
    2: ['Diwali! Every player gives you a gift.', 'Diwali gifts', 'each', 300],
    3: ['School fees are due.', 'School fees', 'fine', 700],
    4: ['Your fixed deposit has matured.', 'Fixed deposit', 'cash', 1000],
    5: ['Gifts for a cousin’s wedding.', 'Wedding gifts', 'fine', 900],
    6: ['A friend books you a room. Go to the Rest House.', 'Room booked', 'rest'],
    7: ['Phone and broadband bills to pay.', 'Phone bills', 'fine', 400],
    8: ['The electricity board refunds an extra bill.', 'Bill refund', 'cash', 600],
    9: ['Society maintenance: ₹200 a house, ₹600 a hotel.', 'Maintenance', 'repair', 200, 600],
    10: ['Your mango crop sells out in a day.', 'Mango crop', 'cash', 900],
    11: ['Your papers are not in order. Go to Jail.', 'Missing papers', 'jail'],
    12: ['Your shop has a record wedding season.', 'Wedding season', 'cash', 1800],
  },
}
export const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
export const ownable = (n) => Number.isInteger(n) && !!board[n]?.price
export const houseCost = (n) => Math.round(board[n].price / 200) * 100
export const loan = (n) => board[n].price / 2
export const redeemCost = (n) => Math.round((loan(n) * 1.1) / 10) * 10
const members = (group) => board.flatMap((s, n) => (s.group === group ? [n] : []))
export const sites = Object.fromEntries(Object.keys(groups).map((g) => [g, members(g)]))
const steps = [0.1, 0.4, 0.9, 1.6, 2.4]
export const cityRent = (n, level) => Math.round((board[n].price * steps[level]) / 10) * 10
export const rideRent = [0, 250, 500, 1000, 1800]
const owned = (r, i) => r.own.flatMap((o, n) => (o === i ? [n] : []))
export const hasSet = (r, i, n) =>
  board[n].kind === 'city' && sites[board[n].group].every((m) => r.own[m] === i)
const boost = (r) => (!r.limit && r.lap > 30 ? 1 + (r.lap - 30) / 10 : 1)
export function rentFor(r, n, total = 7) {
  const s = board[n],
    i = r.own[n]
  if (i < 0 || r.mort[n]) return 0
  const same = r.own.filter((o, m) => o === i && board[m].kind === s.kind).length
  const base =
    s.kind === 'ride'
      ? rideRent[same]
      : s.kind === 'util'
        ? total * (same > 1 ? 100 : 40)
        : cityRent(n, r.level[n]) * (!r.level[n] && hasSet(r, i, n) ? 2 : 1)
  return Math.round((base * boost(r)) / 10) * 10
}
// Net worth decides the winner when the rounds run out.
export const worth = (r, i) =>
  owned(r, i).reduce(
    (sum, n) => sum + (r.mort[n] ? loan(n) : board[n].price) + (r.level[n] ? r.level[n] * houseCost(n) : 0),
    r.cash[i] - (r.loan?.[i] || 0),
  )
// Everything a player could still put on the counter, including what the bank would lend
export const canRaise = (r, i) =>
  owned(r, i).reduce(
    (sum, n) => sum + (r.mort[n] ? 0 : loan(n)) + (r.level[n] ? (r.level[n] * houseCost(n)) / 2 : 0),
    r.cash[i] + credit(r, i),
  )
export const credit = (r, i) => CREDIT - (r.loan?.[i] || 0)
// Positive amounts are paid out by the bank, negative ones are paid in.
function bank(r, i, amount) {
  r.cash[i] += amount
  r.bank -= amount
}
// What everyone at the table is shown in the middle of the board.
function show(r, type, seat, more = {}) {
  r.event = { k: (r.event?.k || 0) + 1, type, seat, ...more }
}
// Games that were already running before the bank opened
function open(r) {
  r.loan ??= r.names.map(() => 0)
  r.bank ??= VAULT - r.cash.reduce((a, b) => a + b, 0)
}
const alive = (r) => r.names.flatMap((_, i) => (r.out[i] ? [] : [i]))
function say(r, text) {
  r.message = text
  r.log = [text, ...r.log].slice(0, 40)
}
export function businessStart(r, { limit, seconds } = {}) {
  const each = (v) => r.names.map(() => v)
  Object.assign(r, {
    limit: [15, 25, 40, 0].includes(limit) ? limit : 25,
    seconds: seconds || 60,
    lap: 1,
    first: r.turn,
    pos: each(0),
    cash: each(START_CASH),
    loan: each(0),
    bank: VAULT - START_CASH * r.names.length,
    event: null,
    out: each(false),
    jail: each(0),
    missed: each(0),
    asked: each(0),
    own: board.map(() => -1),
    level: board.map(() => 0),
    mort: board.map(() => false),
    dice: [3, 4],
    doubles: 0,
    again: false,
    phase: 'roll',
    tick: 0,
    trail: null,
    note: null,
    debt: null,
    offer: null,
    log: [],
  })
  say(r, 'The bank gives everyone ' + money(START_CASH) + '. ' + r.names[r.turn] + ' throws first.')
  touch(r)
}
function touch(r) {
  if (r.done) return
  r.deadline = Date.now() + 1000 * (r.missed[r.turn] > 1 ? Math.min(15, r.seconds) : r.seconds)
}
function pay(r, i, to, amount) {
  r.cash[i] -= amount
  const people = Array.isArray(to) ? to : to === null ? [] : [to]
  if (!people.length) r.bank += amount
  for (const j of people) r.cash[j] += amount / people.length
}
// to is a player, a list of players who share equally, or null for the bank
function charge(r, i, amount, to, why) {
  if (!amount) return
  if (r.cash[i] >= amount) return pay(r, i, to, amount)
  r.debt = { amount, to, why }
  r.phase = 'debt'
}
function collect(r, i, amount) {
  let sum = 0
  for (const j of alive(r)) {
    if (j === i) continue
    const n = Math.min(amount, r.cash[j])
    r.cash[j] -= n
    sum += n
  }
  r.cash[i] += sum
  return sum
}
function toJail(r, i) {
  r.pos[i] = JAIL
  r.jail[i] = 1
  r.again = false
  show(r, 'jail', i, { n: JAIL })
  if (r.trail.hops.at(-1).to !== JAIL) r.trail.hops.push({ to: JAIL, walk: false })
}
function count(r, i) {
  let houses = 0,
    hotels = 0
  for (const n of owned(r, i)) r.level[n] > 3 ? hotels++ : (houses += r.level[n])
  return { houses, hotels }
}
function readNote(r, i, deck, total) {
  const [text, , op, amount, hotel] = notes[deck][total]
  const name = board[r.pos[i]].name
  r.note = { deck, total }
  const drawn = { deck, total, n: r.pos[i] }
  show(r, 'note', i, drawn)
  say(r, `${r.names[i]} · ${name} ${total}: ${text}`)
  const others = alive(r).filter((j) => j !== i)
  if (op === 'cash') bank(r, i, amount)
  else if (op === 'fine') charge(r, i, amount, null, text)
  else if (op === 'each') collect(r, i, amount)
  else if (op === 'payeach') charge(r, i, amount * others.length, others, text)
  else if (op === 'repair') {
    const { houses, hotels } = count(r, i)
    charge(r, i, houses * amount + hotels * hotel, null, text)
  } else if (op === 'jail') {
    toJail(r, i)
    show(r, 'note', i, drawn)
  } else if (op === 'start') {
    r.pos[i] = 0
    atStart(r, i)
    r.trail.hops.push({ to: 0, walk: false })
  } else if (op === 'rest') {
    r.pos[i] = REST
    r.trail.hops.push({ to: REST, walk: false })
    collect(r, i, TREAT)
  }
}
// Salary in, loan interest out
function atStart(r, i) {
  bank(r, i, r.salary)
  const due = Math.min(interest(r.loan[i]), r.cash[i])
  bank(r, i, -due)
  const got = r.salary ? ` collected ${money(r.salary)}` : ' passed Start'
  r.log = [`${r.names[i]}${got}${due ? ` and paid the bank ${money(due)} interest` : ''}.`, ...r.log].slice(0, 40)
}
function land(r, i, total) {
  const n = r.pos[i],
    s = board[n],
    who = r.names[i]
  if (ownable(n)) {
    const o = r.own[n]
    if (o < 0) {
      r.phase = 'buy'
      show(r, 'sale', i, { n })
      say(r, `${who} landed on ${s.name}. It is for sale at ${money(s.price)}.`)
    } else if (o === i) say(r, `${who} is home at ${s.name}.`)
    else if (r.mort[n]) say(r, `${s.name} is mortgaged, so ${who} pays no rent.`)
    else {
      const due = rentFor(r, n, total)
      say(r, `${who} owes ${r.names[o]} ${money(due)} rent for ${s.name}.`)
      show(r, 'rent', i, { n, to: o, amount: due })
      charge(r, i, due, o, 'Rent for ' + s.name)
    }
  } else if (s.kind === 'chance' || s.kind === 'fund') readNote(r, i, s.kind, total)
  else if (s.kind === 'income') {
    const due = 200 * owned(r, i).length
    say(r, due ? `${who} pays ${money(due)} Income Tax, ₹200 a property.` : `${who} owns nothing yet, so there is no Income Tax.`)
    show(r, 'tax', i, { n, amount: due })
    charge(r, i, due, null, 'Income Tax')
  } else if (s.kind === 'wealth') {
    const { houses, hotels } = count(r, i),
      due = 200 * houses + 800 * hotels
    say(r, due ? `${who} pays ${money(due)} Wealth Tax on buildings.` : `${who} has no buildings, so there is no Wealth Tax.`)
    show(r, 'tax', i, { n, amount: due })
    charge(r, i, due, null, 'Wealth Tax')
  } else if (s.kind === 'club') {
    const others = alive(r).filter((j) => j !== i)
    say(r, `${who} treats everyone at the Club, ${money(TREAT)} each.`)
    show(r, 'club', i, { n, amount: TREAT * others.length })
    charge(r, i, TREAT * others.length, others, 'Treat at the Club')
  } else if (s.kind === 'rest') {
    const sum = collect(r, i, TREAT)
    show(r, 'rest', i, { n, amount: sum })
    say(r, `${who} relaxes at the Rest House and collects ${money(sum)} from the others.`)
  } else if (s.kind === 'jail') {
    toJail(r, i)
    say(r, `${who} is in Jail.`)
  } else say(r, `${who} is on Start.`)
}
function settleMove(r) {
  if (r.done || ['buy', 'debt'].includes(r.phase)) return
  r.phase = r.again ? 'roll' : 'end'
}
function roll(r, i) {
  const a = 1 + random(6),
    b = 1 + random(6),
    total = a + b
  move(r, i, a, b, total)
}
export function move(r, i, a, b, total = a + b) {
  const who = r.names[i],
    from = r.pos[i]
  r.dice = [a, b]
  r.note = null
  r.offer = null
  r.phase = 'moving'
  r.tick++
  r.salary = !r.limit && r.lap > 30 ? 0 : SALARY
  r.trail = { seat: i, from, hops: [] }
  r.again = false
  if (r.jail[i]) {
    if (a !== b && r.jail[i] < 3) {
      r.jail[i]++
      r.phase = 'end'
      r.trail.hops.push({ to: from, walk: false })
      say(r, `${who} threw ${total}, not a double, and stays in Jail.`)
      return pace(r, 0)
    }
    if (a !== b) bank(r, i, -Math.min(r.cash[i], BAIL))
    r.jail[i] = 0
  } else if (a === b) {
    r.doubles++
    if (r.doubles === 3) {
      r.trail.hops.push({ to: from, walk: false })
      toJail(r, i)
      r.phase = 'end'
      say(r, `${who} threw three doubles in a row and goes to Jail.`)
      return pace(r, 0)
    }
    r.again = true
  }
  const to = (from + total) % board.length
  if (from + total >= board.length) {
    atStart(r, i)
  }
  r.pos[i] = to
  r.trail.hops.push({ to, walk: true })
  land(r, i, total)
  settleMove(r)
  pace(r, total)
}
// Friends see the pawn walk before a practice opponent moves on.
function pace(r, walked) {
  r.readyAt = Date.now() + 1000 + walked * 170 + (r.note ? 1800 : 300)
}
function bust(r, i, to) {
  const heirs = Array.isArray(to) ? null : to
  say(r, `${r.names[i]} is out of cash and out of the game.`)
  show(r, 'bust', i)
  for (const n of owned(r, i)) {
    r.level[n] = 0
    r.own[n] = heirs ?? -1
    if (heirs === null) r.mort[n] = false
  }
  const people = Array.isArray(to) ? to : heirs === null ? [] : [heirs]
  if (people.length) {
    const share = Math.floor(r.cash[i] / people.length)
    for (const j of people) r.cash[j] += share
    r.cash[i] -= share * people.length
  }
  bank(r, i, -r.cash[i])
  r.loan[i] = 0
  r.out[i] = true
  r.jail[i] = 0
  r.debt = null
}
function over(r) {
  const left = alive(r)
  if (left.length > 1) return false
  finish(r, left, left.length ? r.names[left[0]] + ' owns the board and wins Ind Business!' : 'Game over.')
  r.phase = 'done'
  return true
}
function nextTurn(r) {
  if (over(r)) return
  r.offer = r.debt = r.note = null
  r.doubles = 0
  r.again = false
  r.auto = false
  let j = r.turn
  do {
    j = (j + 1) % r.names.length
    if (j === r.first) r.lap++
  } while (r.out[j])
  if (r.limit && r.lap > r.limit) {
    r.lap = r.limit
    const best = Math.max(...alive(r).map((k) => worth(r, k)))
    const winners = alive(r).filter((k) => worth(r, k) === best)
    finish(r, winners, `Time is up. ${winners.map((k) => r.names[k]).join(' & ')} won with ${money(best)}.`)
    r.phase = 'done'
    return
  }
  r.turn = j
  r.phase = 'roll'
}
function sellHouse(r, i, n) {
  check(r.own[n] === i && r.level[n] > 0, 'There is nothing to sell there.')
  r.level[n]--
  bank(r, i, houseCost(n) / 2)
}
function mortgage(r, i, n) {
  check(r.own[n] === i && !r.mort[n], 'You cannot mortgage that.')
  check(!r.level[n], 'Sell the buildings on it first.')
  r.mort[n] = true
  bank(r, i, loan(n))
}
function borrow(r, i, amount) {
  check(Number.isInteger(amount) && amount > 0 && amount % 1000 === 0 && amount <= credit(r, i), `The bank lends up to ${money(CREDIT)}, in thousands.`)
  r.loan[i] += amount
  bank(r, i, amount)
}
// Mortgages the cheapest plots first, then borrows, then sells buildings.
function raise(r, i, amount, lend = true) {
  while (r.cash[i] < amount) {
    const mine = owned(r, i).sort((a, b) => board[a].price - board[b].price)
    const plot = mine.find((n) => !r.mort[n] && !r.level[n])
    const built = mine.find((n) => r.level[n])
    if (plot !== undefined) mortgage(r, i, plot)
    else if (lend && credit(r, i) > 0) borrow(r, i, Math.min(credit(r, i), Math.ceil((amount - r.cash[i]) / 1000) * 1000))
    else if (built !== undefined) sellHouse(r, i, built)
    else return false
  }
  return true
}
function settleDebt(r, i) {
  const { amount, to } = r.debt
  if (canRaise(r, i) < amount) {
    raise(r, i, Infinity, false)
    bust(r, i, to)
    return nextTurn(r)
  }
  raise(r, i, amount)
  pay(r, i, to, amount)
  r.debt = null
  say(r, `${r.names[i]} raised the cash and paid ${money(amount)}.`)
  r.phase = 'end'
  settleMove(r)
}
export const canBuild = (r, i, n) =>
  board[n].kind === 'city' &&
  r.own[n] === i &&
  !r.mort[n] &&
  r.level[n] < 4 &&
  (r.level[n] < 2 || hasSet(r, i, n)) &&
  r.cash[i] >= houseCost(n)
const list = (x) => Array.isArray(x) && x.length <= 26 && new Set(x).size === x.length && x.every(Number.isInteger)
function checkOffer(r, o) {
  check(o && Number.isInteger(o.to) && o.to !== o.from && o.to >= 0 && o.to < r.names.length && !r.out[o.to], 'Choose a player.')
  check(list(o.give) && list(o.want) && Number.isInteger(o.cash), 'Check the offer.')
  check(o.give.length + o.want.length > 0, 'Add at least one property.')
  check(o.give.every((n) => r.own[n] === o.from) && o.want.every((n) => r.own[n] === o.to), 'Those properties have changed hands.')
  check([...o.give, ...o.want].every((n) => !r.level[n]), 'Sell the buildings before trading that city.')
  check(o.cash <= r.cash[o.from] && -o.cash <= r.cash[o.to], 'There is not enough cash for that.')
}
export function business(r, i, a) {
  open(r)
  const n = a.value,
    who = r.names[i]
  check(!r.out[i], 'You are out of this game.')
  if (['accept', 'decline'].includes(a.op)) {
    const o = r.offer
    check(o && o.to === i, 'That offer has gone.')
    if (a.op === 'accept') {
      checkOffer(r, o)
      for (const m of o.give) r.own[m] = o.to
      for (const m of o.want) r.own[m] = o.from
      r.cash[o.from] -= o.cash
      r.cash[o.to] += o.cash
      show(r, 'deal', o.from, { to: o.to, give: o.give, want: o.want, amount: o.cash })
      say(r, `Deal! ${r.names[o.from]} and ${who} traded.`)
    } else say(r, `${who} said no to ${r.names[o.from]}’s offer.`)
    r.offer = null
    return touch(r)
  }
  check(r.turn === i, 'Wait for your turn.')
  r.missed[i] = 0
  r.auto = false
  step(r, i, a.op, n, who)
  touch(r)
}
function step(r, i, op, n, who) {
  const free = ['roll', 'end'].includes(r.phase)
  switch (op) {
    case 'roll':
      check(r.phase === 'roll')
      return roll(r, i)
    case 'bail':
      check(r.phase === 'roll' && r.jail[i] && r.cash[i] >= BAIL, 'Bail costs ' + money(BAIL) + '.')
      bank(r, i, -BAIL)
      r.jail[i] = 0
      return say(r, `${who} paid ${money(BAIL)} bail.`)
    case 'buy': {
      const at = r.pos[i]
      check(r.phase === 'buy' && r.own[at] < 0)
      check(r.cash[i] >= board[at].price, 'You need more cash.')
      bank(r, i, -board[at].price)
      r.own[at] = i
      show(r, 'sold', i, { n: at, set: hasSet(r, i, at) })
      say(r, `${who} bought ${board[at].name} for ${money(board[at].price)}.`)
      r.phase = 'end'
      return settleMove(r)
    }
    case 'pass':
      check(r.phase === 'buy')
      say(r, `${who} left ${board[r.pos[i]].name} with the bank.`)
      r.phase = 'end'
      return settleMove(r)
    case 'build':
      check(free && ownable(n) && canBuild(r, i, n), 'You cannot build there now.')
      bank(r, i, -houseCost(n))
      r.level[n]++
      show(r, 'build', i, { n })
      return say(r, `${who} built a ${r.level[n] > 3 ? 'hotel' : 'house'} in ${board[n].name}.`)
    case 'sell':
      check(r.phase !== 'moving' && ownable(n))
      sellHouse(r, i, n)
      return say(r, `${who} sold a building in ${board[n].name} to the bank.`)
    case 'mortgage':
      check(r.phase !== 'moving' && ownable(n))
      mortgage(r, i, n)
      return say(r, `${who} mortgaged ${board[n].name} for ${money(loan(n))}.`)
    case 'redeem':
      check(free && ownable(n) && r.own[n] === i && r.mort[n] && r.cash[i] >= redeemCost(n), 'You need more cash.')
      bank(r, i, -redeemCost(n))
      r.mort[n] = false
      return say(r, `${who} paid off the mortgage on ${board[n].name}.`)
    case 'borrow':
      check(r.phase !== 'moving')
      borrow(r, i, n)
      show(r, 'loan', i, { amount: n })
      return say(r, `${who} borrowed ${money(n)} from the bank.`)
    case 'repay':
      check(free && Number.isInteger(n) && n > 0 && n % 1000 === 0 && n <= r.loan[i] && n <= r.cash[i], 'You need more cash.')
      r.loan[i] -= n
      bank(r, i, -n)
      return say(r, `${who} paid back ${money(n)} to the bank.`)
    case 'offer': {
      check(free && !r.offer, 'Finish this move first.')
      const o = { from: i, to: n?.to, give: n?.give, want: n?.want, cash: n?.cash }
      checkOffer(r, o)
      r.offer = o
      r.asked[i] = r.lap
      return say(r, `${who} made ${r.names[o.to]} an offer.`)
    }
    case 'withdraw':
      check(r.offer)
      r.offer = null
      return say(r, `${who} took the offer back.`)
    case 'pay':
      check(r.phase === 'debt')
      return settleDebt(r, i)
    case 'end':
      check(r.phase === 'end')
      return nextTurn(r)
    default:
      check(false)
  }
}
// A player who has gone quiet is played for, one step at a time, so the table never stalls.
export function businessTimeout(r) {
  open(r)
  const i = r.turn
  if (r.offer) r.offer = null
  if (!r.auto) r.missed[i]++
  r.auto = true
  if (r.phase === 'roll') roll(r, i)
  else step(r, i, { buy: 'pass', debt: 'pay', end: 'end' }[r.phase], undefined, r.names[i])
  if (r.done) return
  if (r.turn !== i) touch(r)
  else r.deadline = Math.max(Date.now(), r.readyAt || 0) + 2000
}
export function businessLeave(r, i) {
  open(r)
  if (i < 0 || r.out[i] || r.done) return
  const mine = r.turn === i
  if (r.offer && [r.offer.from, r.offer.to].includes(i)) r.offer = null
  if (r.debt && !mine) {
    // Money owed to someone who has left goes to the bank, or to whoever still shares it.
    const { to, amount } = r.debt
    if (to === i) r.debt.to = null
    else if (Array.isArray(to)) {
      r.debt.to = to.filter((j) => j !== i)
      r.debt.amount = (amount / to.length) * (to.length - 1)
      if (!r.debt.to.length) r.debt.to = null
    }
  }
  bankrupt(r, i)
  if (over(r)) return
  if (mine) {
    nextTurn(r)
    touch(r)
  }
}
function bankrupt(r, i) {
  const { debt } = r
  bust(r, i, null)
  if (r.turn !== i) r.debt = debt
  say(r, `${r.names[i]} left. Their properties are back with the bank.`)
}
// Practice opponent
function setGain(r, i, gets, loses) {
  let sum = 0
  for (const g of Object.keys(sites)) {
    const price = sites[g].reduce((s, n) => s + board[n].price, 0)
    const now = sites[g].every((n) => r.own[n] === i)
    const then = sites[g].every((n) => (r.own[n] === i || gets.includes(n)) && !loses.includes(n))
    sum += (Number(then) - Number(now)) * price * 0.4
  }
  return sum
}
const value = (r, ns) => ns.reduce((s, n) => s + (r.mort[n] ? loan(n) * 0.8 : board[n].price), 0)
export function fairFor(r, i) {
  const o = r.offer,
    other = o.from
  const gets = o.give,
    loses = o.want
  return (
    value(r, gets) - value(r, loses) * 1.15 + o.cash +
    setGain(r, i, gets, loses) - setGain(r, other, loses, gets) * 0.7
  )
}
export function businessBot(r, i, difficulty = 'Medium') {
  if (r.out[i]) return
  if (r.offer) {
    if (r.offer.to === i) return { op: fairFor(r, i) >= 0 ? 'accept' : 'decline' }
    return
  }
  if (r.turn !== i || r.readyAt > Date.now()) return
  const reserve = { Easy: 3500, Medium: 1500, Hard: 900 }[difficulty] ?? 1500,
    cash = r.cash[i],
    at = r.pos[i]
  if (r.phase === 'debt') return { op: 'pay' }
  if (r.phase === 'buy') {
    const { price, group } = board[at]
    const near = group && sites[group].some((n) => r.own[n] === i)
    return { op: cash - price >= (near ? reserve / 3 : reserve) ? 'buy' : 'pass' }
  }
  if (r.phase === 'roll' && r.jail[i]) return { op: cash > 4000 && r.lap < 12 ? 'bail' : 'roll' }
  const mine = owned(r, i)
  const plan = mine
    .filter((n) => canBuild(r, i, n) && cash - houseCost(n) >= reserve + 600)
    .sort((a, b) => hasSet(r, i, b) - hasSet(r, i, a) || r.level[a] - r.level[b] || board[b].price - board[a].price)[0]
  if (plan !== undefined) return { op: 'build', value: plan }
  const back = mine.find((n) => r.mort[n] && cash - redeemCost(n) > reserve * 2)
  if (back !== undefined) return { op: 'redeem', value: back }
  if (r.loan?.[i] && cash - 1000 > reserve * 1.6) return { op: 'repay', value: 1000 }
  if (r.phase === 'roll') return { op: 'roll' }
  if (difficulty !== 'Easy' && r.lap - r.asked[i] >= 4) {
    for (const g of Object.keys(sites)) {
      const missing = sites[g].filter((n) => r.own[n] !== i)
      if (missing.length !== 1) continue
      const n = missing[0],
        cost = Math.round((board[n].price * 1.5) / 100) * 100
      if (r.own[n] >= 0 && !r.level[n] && cash - cost >= reserve)
        return { op: 'offer', value: { to: r.own[n], give: [], want: [n], cash: cost } }
    }
  }
  return { op: 'end' }
}
