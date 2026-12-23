import assert from 'node:assert/strict'
import { room, move as act, view } from '../app/game.mjs'
import { advanceClock } from '../app/night/room.mjs'
import { handleRequest } from '../app/api/handler.ts'
import { openDatabase } from './database.mjs'
import * as B from '../app/night/business.mjs'
const { board, notes, sites } = B
const run = (g, i, op, value, extra) =>
  act(g, 'id' + i, { type: 'night', seq: g.seq, round: g.round?.id, op, value, ...extra })
function table(n = 3, limit = 25) {
  const g = { ...room({ mode: 'business' }), start: 1000, seconds: 60 }
  for (let i = 0; i < n; i++) act(g, 'id' + i, { type: 'join', gender: 'Male', name: 'Seat' + i })
  run(g, 0, 'start', undefined, { limit })
  return g
}
const at = (g, i, n, a, b) => {
  // put a pawn so that this throw lands on square n
  const r = g.round
  r.turn = i
  r.phase = 'roll'
  r.doubles = 0
  r.pos[i] = (n - a - b + 36) % 36
  if (r.pos[i] > n) r.cash[i] -= B.SALARY
  B.move(r, i, a, b)
  return r
}
// Board shape
assert.equal(board.length, 36)
assert.deepEqual([0, 9, 18, 27].map((n) => board[n].kind), ['start', 'jail', 'club', 'rest'])
assert.equal(board.filter((s) => s.kind === 'chance').length, 2)
assert.equal(board.filter((s) => s.kind === 'fund').length, 2)
assert.equal(board.filter((s) => s.price).length, 26)
assert.equal(Object.values(sites).flat().length, 20)
for (const deck of ['chance', 'fund'])
  assert.deepEqual(Object.keys(notes[deck]).map(Number), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
// Buy, rent, sets
{
  const g = table(),
    r = at(g, 0, 1, 1, 2)
  assert.equal(r.phase, 'buy')
  assert.throws(() => run(g, 1, 'buy'))
  assert.throws(() => run(g, 0, 'end'))
  run(g, 0, 'buy')
  assert.equal(r.cash[0], 15000 - 1200)
  assert.equal(r.own[1], 0)
  assert.equal(r.phase, 'end')
  run(g, 0, 'end')
  assert.equal(r.turn, 1)
  at(g, 1, 1, 1, 2)
  assert.deepEqual([r.cash[0], r.cash[1]], [13920, 14880])
  r.own[2] = r.own[4] = 0
  assert.equal(B.rentFor(r, 1), 240)
  r.level[1] = 4
  assert.equal(B.rentFor(r, 1), 2880)
  r.mort[4] = true
  assert.equal(B.rentFor(r, 4), 0)
  for (const n of [5, 16, 23]) r.own[n] = 2
  assert.equal(B.rentFor(r, 5), 1000)
  r.own[11] = 2
  assert.equal(B.rentFor(r, 11, 9), 360)
  r.own[31] = 2
  assert.equal(B.rentFor(r, 11, 9), 900)
}
// Doubles, three doubles, Jail and bail
{
  const g = table(),
    r = at(g, 0, 18, 2, 2)
  assert.equal(r.phase, 'roll', 'a double gives another throw')
  assert.deepEqual(r.cash, [14600, 15200, 15200])
  r.doubles = 2
  B.move(r, 0, 5, 5)
  assert.equal(r.pos[0], 9)
  assert.equal(r.phase, 'end')
  assert(r.jail[0])
  run(g, 0, 'end')
  r.turn = 0
  run(g, 0, 'bail')
  assert.equal(r.cash[0], 14100)
  assert(!r.jail[0])
  at(g, 1, 9, 2, 3)
  assert(r.jail[1], 'landing on Jail locks you in')
  r.phase = 'roll'
  B.move(r, 1, 1, 2)
  r.phase = 'roll'
  B.move(r, 1, 1, 2)
  assert.equal(r.pos[1], 9)
  r.phase = 'roll'
  const before = r.cash[1]
  B.move(r, 1, 1, 2)
  assert.equal(r.pos[1], 12)
  assert.equal(r.cash[1], before - 500)
  r.jail[2] = 1
  r.pos[2] = 9
  r.turn = 2
  r.phase = 'roll'
  B.move(r, 2, 3, 3)
  assert.equal(r.pos[2], 15)
  assert(!r.again, 'a double out of Jail does not throw again')
}
// Every message, corner and tax. Dice totals pick the line.
{
  const dice = (t) => (t < 8 ? [1, t - 1] : [6, t - 6])
  const outcome = (square, total, prep = () => {}) => {
    const g = table()
    prep(g.round)
    return at(g, 0, square, ...dice(total))
  }
  const cash = (square, total, prep) => outcome(square, total, prep).cash
  for (const [t, d] of [[3, 1500], [4, -500], [5, 800], [6, -700], [8, -1000], [9, 1200], [11, 2000]])
    assert.equal(cash(21, t)[0], 15000 + d, 'chance ' + t)
  for (const [t, d] of [[3, -700], [4, 1000], [5, -900], [7, -400], [8, 600], [10, 900], [12, 1800]])
    assert.equal(cash(14, t)[0], 15000 + d, 'fund ' + t)
  assert.equal(outcome(21, 2).pos[0], 9)
  assert.equal(outcome(14, 11).jail[0], 1)
  assert.equal(outcome(21, 7).pos[0], 0)
  assert.equal(cash(21, 7)[0], 16500)
  assert.deepEqual(cash(21, 12), [14500, 15250, 15250])
  assert.deepEqual(cash(14, 2), [15600, 14700, 14700])
  assert.equal(outcome(14, 6).pos[0], 27)
  assert.deepEqual(cash(14, 6), [15400, 14800, 14800])
  const built = (r) => {
    r.own[1] = r.own[2] = 0
    r.level[1] = 2
    r.level[2] = 4
  }
  assert.equal(cash(21, 10, built)[0], 15000 - 800)
  assert.equal(cash(14, 9, built)[0], 15000 - 1000)
  assert.equal(cash(6, 3, built)[0], 14600)
  assert.equal(cash(34, 3, built)[0], 15000 - 1200)
  assert.deepEqual(cash(27, 3), [15400, 14800, 14800])
}
// Building, mortgage
{
  const g = table(),
    r = g.round
  r.turn = 0
  r.own[1] = 0
  assert.throws(() => run(g, 0, 'build', 2))
  run(g, 0, 'build', 1)
  run(g, 0, 'build', 1)
  assert.throws(() => run(g, 0, 'build', 1), 'third house needs the set')
  assert.throws(() => run(g, 0, 'mortgage', 1))
  r.own[2] = r.own[4] = 0
  run(g, 0, 'build', 1)
  run(g, 0, 'build', 1)
  assert.throws(() => run(g, 0, 'build', 1))
  assert.equal(r.cash[0], 15000 - 2400)
  run(g, 0, 'sell', 1)
  assert.equal(r.cash[0], 12900)
  run(g, 0, 'mortgage', 2)
  assert.equal(r.cash[0], 13550)
  assert.throws(() => run(g, 0, 'build', 2))
  run(g, 0, 'redeem', 2)
  assert.equal(r.cash[0], 13550 - 720)
  for (const bad of [-1, 99, 0, 1.5, '1', null, {}, '__proto__'])
    for (const op of ['build', 'sell', 'mortgage', 'redeem']) assert.throws(() => run(g, 0, op, bad))
}
// The bank: loans, interest, repayment and running games from before it opened
{
  const g = table(),
    r = g.round
  r.turn = 0
  assert.equal(r.bank, B.VAULT - 45000)
  for (const bad of [0, 500, -1000, 6000, 1.5, '1000', null]) assert.throws(() => run(g, 0, 'borrow', bad))
  run(g, 0, 'borrow', 3000)
  assert.deepEqual([r.cash[0], r.loan[0], r.bank], [18000, 3000, B.VAULT - 48000])
  assert.throws(() => run(g, 0, 'borrow', 3000), 'credit limit')
  assert.throws(() => run(g, 1, 'borrow', 1000), 'own turn only')
  assert.equal(B.worth(r, 0), 15000)
  r.pos[0] = 35
  B.move(r, 0, 1, 2) // passes Start and lands on Bhubaneswar
  assert.equal(r.cash[0], 18000 + 1500 - 300)
  run(g, 0, 'pass')
  assert.throws(() => run(g, 0, 'repay', 4000))
  run(g, 0, 'repay', 3000)
  assert.deepEqual([r.cash[0], r.loan[0]], [16200, 0])
  assert.equal(r.bank + r.cash.reduce((a, b) => a + b, 0), B.VAULT)
  // a debt is covered by the bank before anyone goes bust
  r.own[35] = 1
  r.level[35] = 1
  r.cash[0] = 0
  at(g, 0, 35, 1, 2)
  run(g, 0, 'pay')
  assert(!r.out[0] && r.loan[0] === 3000)
  const old = table(),
    o = old.round
  delete o.bank
  delete o.loan
  delete o.event
  o.turn = 0
  run(old, 0, 'roll')
  assert(Number.isInteger(o.bank) && o.loan.length === 3)
}
// Trades
{
  const g = table(),
    r = g.round
  r.turn = 0
  r.own[1] = 0
  r.own[5] = 1
  for (const bad of [
    null,
    { to: 0, give: [1], want: [], cash: 0 },
    { to: 1, give: [5], want: [], cash: 0 },
    { to: 1, give: [], want: [], cash: 50 },
    { to: 1, give: [1], want: [5], cash: 1e6 },
    { to: 1, give: [1], want: [5], cash: -1e6 },
    { to: 1, give: [1, 1], want: [5], cash: 0 },
    { to: 1, give: [1], want: [5], cash: 0.5 },
    { to: 9, give: [1], want: [], cash: 0 },
  ])
    assert.throws(() => run(g, 0, 'offer', bad))
  run(g, 0, 'offer', { to: 1, give: [1], want: [5], cash: 700 })
  assert.throws(() => run(g, 2, 'accept'))
  assert.throws(() => run(g, 0, 'accept'))
  run(g, 1, 'accept')
  assert.deepEqual([r.own[1], r.own[5], r.cash[0], r.cash[1]], [1, 0, 14300, 15700])
  run(g, 0, 'offer', { to: 2, give: [5], want: [], cash: -900 })
  run(g, 2, 'decline')
  assert.equal(r.own[5], 0)
  run(g, 0, 'offer', { to: 2, give: [5], want: [], cash: -900 })
  run(g, 0, 'withdraw')
  assert.throws(() => run(g, 2, 'accept'))
}
// Debt, automatic raising, bankruptcy and winning
{
  const g = table(),
    r = g.round
  r.own[35] = 1
  r.level[35] = 4
  r.own[1] = r.own[33] = 0
  r.level[33] = 1
  r.cash[0] = 13000
  at(g, 0, 35, 1, 2)
  assert.equal(r.phase, 'debt')
  assert.throws(() => run(g, 0, 'end'))
  assert.throws(() => run(g, 0, 'build', 1))
  const rich = r.cash[1]
  run(g, 0, 'pay')
  assert.equal(r.cash[1], rich + 13200)
  assert(r.mort[1] && r.cash[0] >= 0 && r.phase === 'end')
  r.cash[0] = 0
  at(g, 0, 35, 1, 2)
  run(g, 0, 'pay')
  assert(r.out[0])
  assert.equal(r.own[1], 1, 'property goes to the player who was owed')
  assert.notEqual(r.turn, 0)
  assert(!r.done)
  r.cash[2] = 0
  at(g, 2, 35, 1, 2)
  run(g, 2, 'pay')
  assert(r.done)
  assert.deepEqual(r.winners, [1])
  assert.equal(g.matches[0].mode, 'business')
  assert.deepEqual(g.matches[0].winners, ['Seat1'])
}
// Rounds run out: richest wins
{
  const g = table(2, 15),
    r = g.round
  r.lap = 15
  r.turn = (r.first + 1) % 2
  r.phase = 'end'
  r.cash = [9000, 9000]
  r.own[35] = 0
  run(g, r.turn, 'end')
  assert(r.done)
  assert.deepEqual(r.winners, [0])
}
// Quiet players are played for. Leaving returns property to the bank.
{
  const g = table(3),
    r = g.round,
    seat = r.turn
  assert.equal(advanceClock(g), false)
  for (let n = 0; r.turn === seat && n < 20; n++) {
    r.deadline = 1
    assert(advanceClock(g))
  }
  assert.notEqual(r.turn, seat)
  assert.equal(r.missed[seat], 1)
  r.own[1] = r.turn
  const gone = r.turn
  act(g, 'id' + gone, { type: 'leave' })
  assert.equal(r.own[1], -1)
  assert(!r.done && !r.out[r.turn])
  const last = [0, 1, 2].find((j) => j !== gone && j !== r.turn)
  act(g, 'id' + last, { type: 'leave' })
  assert(r.done)
  assert.equal(r.winners.length, 1)
}
// A creditor who leaves mid-debt
{
  const g = table(3),
    r = g.round
  r.own[35] = 1
  r.level[35] = 4
  r.cash[0] = 100
  r.own[33] = 0
  at(g, 0, 35, 1, 2)
  act(g, 'id1', { type: 'leave' })
  assert.equal(r.phase, 'debt')
  run(g, 0, 'pay')
  assert(r.done && r.winners[0] === 2)
}
// Nothing private reaches other players
{
  const g = table(3),
    v = JSON.stringify(view(g, 'id0'))
  assert(!v.includes('id1') && !v.includes('id2'))
}
// Whole games between practice players
let laps = 0
for (let k = 0; k < 120; k++) {
  const n = 2 + (k % 5),
    limit = [15, 25, 40, 0][k % 4],
    g = table(n, limit),
    r = g.round
  let moves = 0
  while (!r.done) {
    assert(moves++ < 40000, 'game does not end')
    r.readyAt = 0
    const who = r.offer ? r.offer.to : r.turn
    const a = B.businessBot(r, who, ['Easy', 'Medium', 'Hard'][k % 3])
    assert(a, r.phase)
    run(g, who, a.op, a.value)
    assert(r.cash.every((c) => Number.isInteger(c) && c >= 0), 'cash ' + r.cash)
    assert.equal(r.bank + r.cash.reduce((a, b) => a + b, 0), B.VAULT, 'money leaks after ' + a.op)
    assert(r.loan.every((l) => l >= 0 && l <= B.CREDIT && l % 1000 === 0))
    assert(r.own.every((o, m) => o === -1 || (board[m].price && !r.out[o])))
    assert(r.level.every((l, m) => !l || (r.own[m] >= 0 && !r.mort[m])))
  }
  assert(r.winners.length)
  laps = Math.max(laps, r.lap)
}
// Friends over the real API, including two clients racing the same move
{
  const db = openDatabase(),
    ids = [0, 1, 2].map(() => crypto.randomUUID())
  const api = async (i, data) =>
    (await handleRequest({ json: () => ({ name: 'P' + i, gender: 'Male', id: ids[i], ...data }) }, db)).json()
  let s = await api(0, { type: 'create', mode: 'business' })
  const { code } = s
  await api(1, { type: 'join', code })
  await api(2, { type: 'join', code })
  s = await api(0, { type: 'poll', code })
  s = await api(0, { type: 'night', op: 'start', limit: 15, seq: s.seq, code })
  assert.equal(s.round.kind, 'business')
  assert.equal(s.round.i, 0)
  const go = { type: 'night', op: 'roll', round: s.round.id, seq: s.seq, code }
  assert((await api(1, go)).error, 'not their turn')
  const both = await Promise.all([api(0, go), api(0, go)])
  assert.equal(both.filter((x) => x.error).length, 1, 'one throw counts')
  const other = await api(2, { type: 'poll', code })
  assert.equal(other.round.tick, 1)
  assert.equal(other.round.i, 2)
}
console.log('Ind Business: board, rent, messages, taxes, Jail, building, mortgage, trades, debt, timeouts, leaving, 120 full games (longest ' + laps + ' rounds) and live rooms passed')
