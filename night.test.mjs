import {
  outcome,
  delivery,
  timeout,
  cricket,
  position,
} from './app/night/cricket/match.mjs'
import assert from 'node:assert/strict'
import { room, move, view } from './app/game.mjs'
import { compare, declare } from './app/night/cards.mjs'
import { handleRequest } from './app/api/handler.ts'
import { openDatabase } from './render/database.mjs'
import { createCommentary } from './render/commentary.mjs'
const run = (g, i, op, value, extra = {}) =>
  move(g, String(i), {
    type: 'night',
    seq: g.seq,
    round: g.round?.id,
    op,
    value,
    ball: g.round?.delivery,
    phaseNo: g.round?.phaseNo,
    ...extra,
  })
function start(mode, n = 2) {
  const g = { ...room({ mode }), blind: 5, start: 1000 }
  for (let i = 0; i < n; i++)
    move(g, String(i), { type: 'join', gender: 'Male', name: 'Seat' + i })
  run(g, 0, 'start')
  assert.throws(() => move(g, '0', { type: 'deal', seq: g.seq }))
  return g
}
const g = start('ludo', 4)
for (let n = 0; !g.round.done && n < 10000; n++) {
  const r = g.round
  if (r.die) run(g, r.turn, 'move', r.legal[0])
  else run(g, r.turn, 'roll')
}
assert(g.round.done)
assert.deepEqual(g.round.pawns[g.round.winners[0]], [56, 56, 56, 56])
run(g, 0, 'propose', 'cricket')
for (let i = 1; i < 3; i++) run(g, i, 'vote', true, { key: g.proposal.key })
run(g, 0, 'start')
const r = g.round
run(g, r.turn, 'bat')
const bowl = { line: 0, length: 1, pace: 140, spin: 0 }
r.lives = 1
const first = r.bat
assert.throws(() => run(g, first, 'deliver', bowl))
assert.throws(() => run(g, 1 - first, 'deliver', { ...bowl, pace: 180 }))
run(g, 1 - first, 'deliver', bowl)
assert.throws(() =>
  run(g, first, 'swing', { time: r.flight.contact, aim: 12, loft: true }),
)
assert.equal(timeout(r, r.flight.at + 3000), false)
assert(timeout(r, r.flight.at + 7600))
assert.equal(r.wickets[first], 1)
assert.equal(r.bat, 1 - first)
r.last.at = Date.now() - 2500
run(g, first, 'deliver', bowl)
r.flight.at -= 3000
run(g, r.bat, 'swing', { time: r.flight.contact, aim: 10, loft: true })
assert.equal(r.runs[r.bat], 6)
assert(r.done && r.winners[0] === r.bat)
const straight = delivery(0, 4, 120, 0),
  spin = delivery(0, 4, 120, 1)
assert(
  position(straight, straight.contact)[0] < position(spin, spin.contact)[0],
)
assert.equal(
  outcome(straight, { time: straight.contact, aim: 12, loft: false }).runs,
  4,
)
assert.equal(
  outcome(straight, { time: straight.contact - 370, aim: 0, loft: false }).runs,
  0,
)
assert.equal(g.matches.length, 2)
const cards = 'As 2s 3s 4d 5d 6d 7d Jh Js Jd 9c 9d X'.split(' ')
assert(declare(cards, 'K'))
assert(!declare('As Ac 3s 4d 5d 6d 7d Jh Js Jd 9c 9d X'.split(' '), 'K'))
const rm = start('rummy', 6)
assert.equal(view(rm, '0').round.cards.length, 13)
assert(
  !view(rm, '0').round.players &&
    !view(rm, '0').round.hands &&
    !view(rm, '0').round.stock,
)
run(rm, 0, 'stock')
rm.round.hands[0] = [...cards, '8s']
run(rm, 0, 'declare', 13)
assert(rm.round.done)
assert(compare(['As', '2s', '3s'], ['Qs', 'Js', 'Ks']) > 0)
assert(compare(['Ks', 'Kh', 'Kc'], ['As', 'Qs', 'Ks']) > 0)
const t = start('teen', 3)
assert.equal(view(t, '0').round.cards.length, 0)
run(t, 1, 'see')
assert.equal(view(t, '1').round.cards.length, 3)
assert.equal(view(t, '0').round.cards.length, 0)
move(t, '2', { type: 'leave' })
assert.equal(t.round.turn, 0)
run(t, 0, 'show')
assert.equal(t.ps.reduce((s, p) => s + p.stack, 0) + t.departed['2'], 3000)
assert.equal(view(t, '1').round.showdown.length, 2)
for (const mode of ['act', 'draw']) {
  const x = start(mode)
  assert(!view(x, '1').round.clue)
  if (mode === 'draw') run(x, 0, 'stroke', [10, 10, 20, 30])
  run(x, 1, 'guess', x.round.secret)
  assert(x.round.done)
}
const d = start('dare')
run(d, 0, 'truth')
run(d, 0, 'done')
assert(d.round.done)
for (const mode of ['quiz', 'vote', 'lie']) {
  const x = start(mode)
  if (mode === 'lie') run(x, 0, 'write', ['A', 'B', 'C'], { lie: 1 })
  assert(!view(x, '1').round.secret)
  if (mode !== 'lie') run(x, 0, 'pick', 0)
  run(x, 1, 'pick', 1)
  assert(x.round.done)
}
const m = start('mafia', 5)
const roles = m.round.roles
assert(!view(m, '0').round.roles)
const mob = roles.indexOf('Mafia'),
  villager = roles.indexOf('Villager')
run(m, mob, 'pick', villager)
run(m, roles.indexOf('Doctor'), 'pick', villager)
run(m, roles.indexOf('Detective'), 'pick', mob)
assert.equal(m.round.phase, 'Day')
for (let i = 0; i < 5; i++) run(m, i, 'pick', i === mob ? villager : mob)
assert(m.round.done && !m.round.winners.includes(mob))
const db = openDatabase(),
  id = crypto.randomUUID(),
  guest = crypto.randomUUID()
const request = async (fields) =>
  (
    await handleRequest(
      new Request('http://localhost/api', {
        method: 'POST',
        body: JSON.stringify({ gender: 'Male', id, ...fields }),
      }),
      db,
    )
  ).json()
const result = await request({
  type: 'create',
  mode: 'dare',
  pin: 'secret',
  name: 'Tester',
})
const code = result.code
assert(code && !result.pinHash)
assert((await request({ code, id: guest, type: 'join', name: 'Friend' })).error)
assert(
  !(
    await request({
      code,
      id: guest,
      type: 'join',
      name: 'Friend',
      pin: 'secret',
    })
  ).error,
)
const ai = createCommentary({ OPENAI_API_KEY: 'fake' }, async (_, opts) => {
  assert(!opts.body.includes('Seat0'))
  return Response.json({
    status: 'completed',
    output: [
      {
        type: 'message',
        content: [
          {
            type: 'output_text',
            text: JSON.stringify({
              next: 'cricket',
              praise: 'Full marks!',
              roast: 'Almost!',
            }),
          },
        ],
      },
    ],
  })
})
d.round.commentary.pendingAI = true
db.prepare('UPDATE rooms SET data=? WHERE code=?')
  .bind(JSON.stringify(d), code)
  .run()
await ai(db, code, d)
assert(
  JSON.parse(
    db.prepare('SELECT data FROM rooms WHERE code=?').bind(code).first().data,
  ).round.commentary.ai,
)
console.log(
  'Game night engines, voting, private state, passwords, chips and mocked commentary passed',
)
assert.equal(
  outcome(straight, { time: straight.contact + 100, aim: -10.5, loft: true })
    .label,
  'Caught!',
)
// Two full overs of deliberate leaves outside the stumps, then a tied match.
const match = {
  kind: 'cricket',
  names: ['One', 'Two'],
  phase: 'toss',
  turn: 0,
  delivery: 0,
  runs: [0, 0],
  wickets: [0, 0],
  balls: [0, 0],
  innings: 1,
  history: [],
  lives: 2,
  overs: 1,
}
cricket(match, 0, { op: 'bowl', ball: 0 })
for (let j = 0; j < 12; j++) {
  const now = j * 10000
  cricket(
    match,
    match.turn,
    { op: 'deliver', ball: j, value: { ...bowl, line: 0.44 } },
    now,
  )
  assert.throws(() =>
    cricket(match, match.turn, { op: 'leaveBall', ball: j + 1 }, now + 1),
  )
  cricket(match, match.turn, { op: 'leaveBall', ball: j + 1 }, now + 3000)
}
assert(match.done)
assert.deepEqual(match.balls, [6, 6])
assert.deepEqual(match.winners, [])
console.log(
  'Cricket physics, sixes, fours, catches, leaves, timeout, chase and tie passed',
)
