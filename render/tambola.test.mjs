import assert from 'node:assert/strict'
import { room, move, view } from '../app/game.mjs'
import { advanceClock } from '../app/night/room.mjs'
import { creditTambola, prizeAmounts } from '../app/night/tambola.mjs'
const run = (g, i, op, value) =>
  move(g, String(i), {
    type: 'night',
    seq: g.seq,
    round: g.round?.id,
    op,
    value,
  })
function lobby() {
  const g = { ...room({ mode: 'tambola' }), start: 1000 }
  for (let i = 0; i < 3; i++)
    move(g, String(i), { type: 'join', gender: 'Male', name: 'Seat' + i })
  return g
}
const total = (g) => g.ps.reduce((n, p) => n + p.stack, 0)
const g = lobby()
assert.throws(() => run(g, 1, 'ticketPrice', 31))
assert.throws(() => run(g, 0, 'ticketPrice', 0))
run(g, 0, 'ticketPrice', 31)
run(g, 1, 'tickets', 3)
run(g, 2, 'tickets', 2)
run(g, 0, 'start')
const r = g.round
assert.equal(r.pot, 186)
assert.equal(total(g), 3000 - 186)
assert.deepEqual(
  r.ticketSets.map((t) => t.length),
  [1, 3, 2],
)
assert.equal(view(g, '1').round.tickets.length, 3)
assert(!('ticketSets' in view(g, '1').round))
assert(!('hands' in view(g, '1').round))
assert.throws(() => run(g, 0, 'ticketPrice', 50))
// Force all tickets to finish together, including uneven prize splits.
r.ticketSets = r.ticketSets.map((set) => set.map(() => r.hands[0]))
while (!r.done) {
  r.deadline = 1
  advanceClock(g)
  assert.equal(total(g) + r.pot - r.payouts.reduce((a, b) => a + b, 0), 3000)
}
assert.equal(total(g), 3000)
assert.equal(Object.keys(r.prizes).length, 6)
assert(Object.values(r.prizes).every((w) => w.length === 3))
const before = g.ps.map((p) => p.stack)
creditTambola(g, r)
assert.deepEqual(
  g.ps.map((p) => p.stack),
  before,
)
assert.equal(
  Object.values(prizeAmounts(7)).reduce((a, b) => a + b, 0),
  7,
)
const a = lobby()
run(a, 0, 'start')
let ar = a.round
while (!Object.keys(ar.prizes).length) {
  ar.deadline = 1
  advanceClock(a)
}
run(a, 0, 'abort')
assert.equal(total(a), 3000)
assert.equal(a.round, null)
const b = lobby()
b.ps[1].stack = 1
b.ps[2].stack = 1
assert.throws(() => run(b, 1, 'tickets', 1))
assert.throws(() => run(b, 0, 'start'))
assert.equal(total(b), 1002)
const c = lobby()
run(c, 0, 'start')
move(c, '1', { type: 'leave' })
assert(c.round && !c.round.done)
while (!c.round.done) {
  c.round.deadline = 1
  advanceClock(c)
}
assert.equal(
  total(c) + Object.values(c.departed || {}).reduce((a, b) => a + b, 0),
  3000,
)
console.log(
  'Tambola: ticket pricing, ownership, six prizes, tie splits, conservation, idempotent payouts, refunds, departures and insufficient funds passed',
)

const paced = lobby()
assert.throws(() => run(paced, 1, 'callSeconds', 20))
assert.throws(() => run(paced, 0, 'callSeconds', 2))
run(paced, 0, 'callSeconds', 20)
run(paced, 0, 'start')
assert.equal(paced.round.ticketPrice, 5)
assert.equal(paced.round.pot, 15)
assert.equal(advanceClock(paced), false)
paced.round.deadline = 1
advanceClock(paced)
assert(paced.round.deadline - Date.now() > 19000)
while (!paced.round.done) {
  paced.round.deadline = 1
  advanceClock(paced)
}
for (const [i, name] of paced.round.names.entries())
  assert.deepEqual(paced.tambolaLedger[name], {
    spent: 5,
    won: paced.round.payouts[i],
  })
const old = structuredClone(paced.tambolaLedger)
run(paced, 0, 'start')
for (const name of paced.round.names)
  assert.equal(paced.tambolaLedger[name].spent, old[name].spent + 5)
run(paced, 0, 'abort')
assert.deepEqual(paced.tambolaLedger, old)
console.log(
  'Tambola pace, 5-chip entry and cumulative net/refund tracking passed',
)
