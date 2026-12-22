import assert from 'node:assert/strict'
import { room, move, view } from '../app/game.mjs'
import { advanceClock } from '../app/night/room.mjs'
import { surfSeconds } from '../app/night/surf.mjs'
const real = Date.now
let now = real()
Date.now = () => now
const setup = (n, stop) => {
  let g = room({ mode: 'surf' })
  for (let i = 0; i < n; i++)
    move(g, 'surfer-' + i, { type: 'join', name: 'Surfer ' + i, gender: 'Male' })
  move(g, 'surfer-0', { type: 'night', op: 'start', seq: g.seq, stop })
  return g
}
const ride = (g, i, value) =>
  move(g, 'surfer-' + i, {
    type: 'night',
    op: 'ride',
    seq: 0,
    round: g.round.id,
    value: { boards: 3, done: false, ...value },
  })
try {
  // One player may surf alone, and the host's choice of wave is kept.
  assert.equal(setup(1, 4).round.stop, 4)
  assert(setup(1, 99).round.stop < 3)
  let g = setup(3, 1),
    r = g.round
  assert(r.go > now && r.surfers.length === 3)
  assert(view(g, 'surfer-1').round.raceAge < 0)
  assert(!JSON.stringify(view(g, 'surfer-1').round).includes('surfer-0'))

  assert.throws(() => ride(g, 0, { t: 50, score: 10 }), 'No scoring early')
  now = r.go + 20000
  ride(g, 0, { t: 200, score: 9000, best: 'Backflip' })
  assert.throws(() => ride(g, 0, { t: 200, score: 8000 }), 'No going back')
  assert.throws(() => ride(g, 0, { t: 200, score: 4e6 }), 'Impossible score')
  assert.throws(() => ride(g, 0, { t: 200, score: 9500, done: true }), 'Early finish')
  assert.throws(() => ride(g, 0, { t: 200, score: 1.5 }))
  assert.throws(() => ride(g, 0, { t: 600, score: 9500 }), 'Future time')
  ride(g, 0, { t: 100, score: 1 })
  assert.equal(r.surfers[0].score, 9000, 'Late packets are ignored')

  // Rooms are stored as JSON between requests.
  g = JSON.parse(JSON.stringify(g))
  r = g.round
  ride(g, 1, { t: 200, score: 12000, boards: 0, done: true })
  assert(r.surfers[1].done && !r.done)
  assert.throws(() => ride(g, 0, { t: 201, score: 9000, boards: 4 }))
  // Leaving does not end the heat for the others, and a leaver cannot win.
  ride(g, 2, { t: 200, score: 30000 })
  move(g, 'surfer-2', { type: 'leave' })
  assert(g.round && !g.round.done)
  now = r.go + surfSeconds * 1000 + 500
  ride(g, 0, { t: surfSeconds * 10, score: 12000, done: true })
  assert(r.done)
  assert.deepEqual(r.winners, [0, 1], 'Equal scores share the win')
  assert.equal(g.matches[0].mode, 'surf')

  // A surfer who vanishes cannot stall the room.
  const h = setup(2, 0)
  now = h.round.go + 30000
  ride(h, 1, { t: 300, score: 5000 })
  assert.equal(advanceClock(h), false)
  now = h.round.deadline + 1
  assert(advanceClock(h))
  assert.deepEqual(h.round.winners, [1])
  console.log('Big Wave: heats, score limits, leaving, ties and timeouts passed.')
} finally {
  Date.now = real
}
