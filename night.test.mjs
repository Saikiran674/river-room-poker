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
  assert.match(JSON.parse(opts.body).instructions, /English only/)
  assert(!JSON.parse(opts.body).instructions.includes('Romanized Telugu'))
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

// Eight-ball. Test the shared room API as well as individual shot rulings.
{
  const { simulate, score, free, pool } = await import('./app/night/pool.mjs')
  const table = start('pool', 3)
  const game = table.round
  const shot = { power: 98, angle: 0 }
  assert.equal(game.balls.length, 16)
  assert.equal(game.balls[8].x, 723.6)
  assert.equal(view(table, '2').round.i, -1)
  for (const i of [1, 2]) assert.throws(() => run(table, i, 'shoot', shot))
  for (const power of [NaN, null, 0, 110, '10'])
    assert.throws(() => run(table, 0, 'shoot', { ...shot, power }))
  const frames = []
  const sim = simulate(game.balls, 0, 98, frames)
  assert(frames.length > 60 && sim.first && sim.rails.size > 0)
  run(table, 0, 'shoot', shot)
  assert.deepEqual(game.balls, sim.balls)
  assert.throws(() =>
    pool(game, game.turn, { op: 'shoot', value: shot }, game.shot.at + 1),
  )
  assert.deepEqual(view(table, '1').round.balls, game.balls)
  assert(!free(game.balls, 0, 0))
  const make = () => ({
    turn: 0,
    count: 1,
    sides: ['', ''],
    balls: [
      { n: 0, x: 150, y: 225 },
      { n: 1, x: 300, y: 225 },
      ...Array(6).fill(null),
      { n: 8, x: 450, y: 225 },
      { n: 9, x: 600, y: 225 },
      ...Array(6).fill(null),
    ],
  })
  const rule = (r, first, ns, call = 2, rails = []) => {
    score(
      r,
      0,
      {
        balls: r.balls.map((b) => (b && !ns.includes(b.n) ? b : null)),
        first,
        sunk: ns.map((n) => ({ n, hole: 2 })),
        rails: new Set(rails),
      },
      call,
    )
    return r
  }
  const assigned = rule(make(), 1, [1])
  assert.deepEqual(assigned.sides, ['Solids', 'Stripes'])
  assert.equal(assigned.turn, 0)
  assert.throws(() => pool(assigned, 0, { op: 'shoot', value: shot }))
  assert.deepEqual(rule(structuredClone(assigned), 8, [8], 3).winners, [1])
  assert.deepEqual(rule(structuredClone(assigned), 8, [8, 0]).winners, [1])
  assert.deepEqual(rule(assigned, 8, [8]).winners, [0])
  assert.deepEqual(rule(make(), 8, [8]).winners, [1])
  assert(rule({ ...make(), count: 0 }, 1, [8]).balls[8])
  assert(rule(make(), 1, []).hand)
  assert(!rule(make(), 1, [], 2, [0]).hand)
  assert(rule({ ...make(), sides: ['Solids', 'Stripes'] }, 9, [9]).hand)
  const scratch = rule(make(), 1, [0])
  assert(scratch.hand && scratch.turn === 1 && scratch.balls[0])
  assert.throws(() =>
    pool(scratch, 1, { op: 'shoot', value: { ...shot, x: 300, y: 225 } }),
  )
  const win = start('pool')
  Object.assign(win.round, make(), { sides: ['Solids', 'Stripes'] })
  win.round.balls[1] = null
  win.round.balls[0] = { n: 0, x: 450, y: 300 }
  run(win, 0, 'shoot', { angle: -Math.PI / 2, power: 30, call: 1 })
  assert.deepEqual(win.round.winners, [0])
  assert.deepEqual(win.matches[0].winners, ['Seat0'])
  run(win, 0, 'start')
  assert.equal(win.round.turn, 1)
  console.log(
    '8-ball break, physics, fouls, pocket calls, spectators, results and rematch passed',
  )
}
{
  const { advanceClock } = await import('./app/night/room.mjs')
  const { total } = await import('./app/night/blackjack.mjs')
  const solo = (...cards) => {
    const game = start('blackjack', 1)
    game.round.stock = cards.reverse()
    run(game, 0, 'wager', 20)
    return game
  }
  assert.equal(total(['Ah', 'Ad', '9d']), 21)
  assert.equal(solo('Ah', '9d', 'Ts', '8c').ps[0].stack, 1030)
  assert.equal(solo('Ah', 'As', 'Ts', 'Jc').ps[0].stack, 1000)
  assert.equal(solo('9h', 'As', 'Ts', 'Jc').ps[0].stack, 980)
  const dbl = solo('5h', '9d', '6s', '8c', 'Td')
  const visible = view(dbl, '0').round
  assert.deepEqual(visible.dealer, ['9d'])
  assert(!('pickup' in visible || 'stock' in visible))
  run(dbl, 0, 'double')
  assert.equal(dbl.ps[0].stack, 1040)
  const split = solo('8h', '6d', '8s', 'Tc', '3c', '2s', 'Th', '4s')
  run(split, 0, 'split')
  run(split, 0, 'hit')
  assert.equal(split.round.index, 1)
  run(split, 0, 'stand')
  assert.deepEqual(
    split.round.lanes[0].map((h) => h.outcome),
    ['Win', 'Loss'],
  )
  assert.equal(split.ps[0].stack, 1000)
  const pair = start('blackjack')
  pair.round.stock = ['3h', '9s', '7h', '8c', '6d'].reverse()
  assert.throws(() => run(pair, 0, 'wager', 1001))
  run(pair, 0, 'wager', 20)
  assert.throws(() => run(pair, 0, 'wager', 20))
  pair.round.deadline = 1
  assert(advanceClock(pair))
  assert.deepEqual(pair.round.stake, [20, 0])
  pair.round.deadline = 1
  assert(advanceClock(pair))
  assert(pair.round.done)
  assert.equal(pair.ps[0].stack, 980)
  const { simulate } = await import('./app/night/pool.mjs')
  const rack = start('pool')
  assert.throws(
    () => run(rack, 0, 'shoot', { angle: 0, power: 80, spin: { x: 1, y: 1 } }),
    /spin/,
  )
  rack.round.deadline = 1
  assert(advanceClock(rack))
  assert.equal(rack.round.turn, 1)
  assert(rack.round.hand)
  assert(!advanceClock(rack))
  run(rack, 1, 'shoot', {
    angle: 0,
    power: 90,
    x: 225,
    y: 225,
    spin: { x: 0.5, y: 0.5 },
  })
  assert.deepEqual(rack.round.shot.spin, { x: 0.5, y: 0.5 })
  assert(
    rack.round.deadline >=
      rack.round.shot.at + rack.round.shot.duration + rack.round.seconds * 1000,
  )
  const follow = (y) =>
    simulate(
      [
        { n: 0, x: 220, y: 225 },
        { n: 1, x: 350, y: 225 },
      ],
      0,
      25,
      undefined,
      { x: 0, y },
    ).balls[0].x
  assert(follow(-1) < follow(0) && follow(0) < follow(1))
  const english = (x) =>
    simulate([{ n: 0, x: 780, y: 225 }], 0, 25, undefined, { x, y: 0 }).balls[0]
      .y
  assert((english(-1) - 225) * (english(1) - 225) < 0)
  console.log('Blackjack, shot timer and cue spin checks passed')
}
{
  const { advanceClock } = await import('./app/night/room.mjs')
  const checkmate = start('chess')
  const play = (i, from, to) =>
    run(checkmate, i, 'move', { from, to, promotion: 'q' })
  assert.throws(() => play(1, 'e7', 'e5'))
  assert.throws(() => play(0, 'e2', 'e6'))
  play(0, 'f2', 'f3')
  play(1, 'e7', 'e5')
  play(0, 'g2', 'g4')
  play(1, 'd8', 'h4')
  assert.deepEqual(checkmate.round.winners, [1])
  run(checkmate, 0, 'start')
  assert.equal(checkmate.round.white, 1)
  const tambola = start('tambola', 10)
  for (const ticket of tambola.round.hands) {
    assert.equal(new Set(ticket.filter(Boolean)).size, 15)
    for (let row = 0; row < 3; row++)
      assert.equal(ticket.slice(row * 9, row * 9 + 9).filter(Boolean).length, 5)
    for (let j = 0; j < 9; j++) {
      const col = [ticket[j], ticket[j + 9], ticket[j + 18]].filter(Boolean)
      assert(
        col.length > 0 &&
          col.every(
            (v, i) =>
              Math.min(8, Math.floor(v / 10)) === j && (!i || v > col[i - 1]),
          ),
      )
    }
  }
  const ticketView = view(tambola, '2').round
  assert(!ticketView.hands && !ticketView.stock)
  assert.deepEqual(ticketView.cards, tambola.round.hands[2])
  while (!tambola.round.done) {
    tambola.round.deadline = 1
    assert(advanceClock(tambola))
  }
  assert.equal(Object.keys(tambola.round.prizes).length, 6)
  assert.equal(new Set(tambola.round.called).size, tambola.round.called.length)
  for (const i of tambola.round.winners)
    assert(
      tambola.round.hands[i].every(
        (v) => !v || tambola.round.called.includes(v),
      ),
    )
  const snake = start('snakes', 4)
  const rollRandom = crypto.getRandomValues
  try {
    crypto.getRandomValues = (values) => { values.fill(0); return values }
    const player = snake.round.turn
    snake.round.spots[player] = 98
    run(snake, player, 'roll')
    assert.equal(snake.round.roll.to, 99)
    assert.equal(snake.round.roll.end, 12)
    assert.equal(snake.round.spots[player], 12, 'The top snake slides from 99 to 12')
    assert.match(snake.round.message, /Snake!/)
    assert(!snake.round.done)
  } finally {
    crypto.getRandomValues = rollRandom
  }
  for (let j = 0; j < 6000 && !snake.round.done; j++) {
    snake.round.readyAt = 0
    run(snake, snake.round.turn, 'roll')
  }
  assert(snake.round.done && snake.round.spots.includes(100))
  const { scorecard, throwBall } = await import('./app/night/sports.mjs')
  assert.equal(scorecard([...Array(9).fill([5, 5]), [5, 5, 5]]), 150)
  const bowling = start('bowling', 2)
  const shot = { x: 0.2, aim: 0, hook: 0, power: 100 }
  assert.equal(
    throwBall(bowling.round.pins, { ...shot, x: 1, aim: 1 }).length,
    0,
  )
  assert.throws(() => run(bowling, 0, 'bowl', { ...shot, power: 999 }))
  run(bowling, 0, 'bowl', shot)
  assert(
    bowling.round.readyAt - Date.now() > 4000,
    'Keep the lane locked through the roll and pin settle',
  )
  assert.throws(
    () => run(bowling, bowling.round.turn, 'bowl', shot),
    /Wait for your turn/,
  )

  for (let j = 0; j < 40 && !bowling.round.done; j++) {
    bowling.round.readyAt = 0
    run(bowling, bowling.round.turn, 'bowl', shot)
  }
  assert.deepEqual(bowling.round.scores, [300, 300])
  assert.deepEqual(bowling.round.winners, [0, 1])
  const race = start('racing')
  const drive = (i, keys) => run(race, i, 'drive', { at: 0, keys })
  assert.throws(() => drive(0, '111'))
  race.round.go = Date.now() - 88000
  drive(0, '11111')
  drive(0, '11111')
  assert.equal(race.round.cars[0].t, 5)
  drive(0, '1'.repeat(1750))
  drive(1, '5'.repeat(1750))
  race.round.deadline = 1
  assert(advanceClock(race))
  assert.deepEqual(race.round.winners, [0])
  console.log('Chess, Tambola, Snakes & Ladders, Bowling and Racing passed')
}
