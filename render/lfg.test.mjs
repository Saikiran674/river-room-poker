import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { room, move, view } from '../app/game.mjs'
import { seatBots, playBot, prepareSolo } from '../app/live.mjs'
import { advanceClock } from '../app/night/room.mjs'
import { lfgRoad, lfgGates, lfgSeconds, lfgLimit } from '../app/night/lfg.mjs'
// The server's road must be the road in the game.
const page = readFileSync(new URL('../public/lfg/index.html', import.meta.url), 'utf8')
const road = page.slice(page.indexOf('const PLAN = ['), page.indexOf('const HALF ='))
const marks = page.match(/const GATES = .+;/)[0]
const [start, end, gates] = new Function(road + marks + 'return [START, FINISH, GATES]')()
assert.equal(end - start, lfgRoad)
assert.deepEqual(gates.map((s) => s - start), lfgGates)

const real = Date.now
let now = real()
Date.now = () => now
const setup = (n) => {
  const g = room({ mode: 'lfg' })
  for (let i = 0; i < n; i++)
    move(g, 'racer-' + i, { type: 'join', name: 'Racer ' + i, gender: 'Male' })
  move(g, 'racer-0', { type: 'night', op: 'start', seq: g.seq })
  return g
}
const ride = (g, i, value) =>
  move(g, 'racer-' + i, {
    type: 'night',
    op: 'ride',
    seq: 0,
    round: g.round.id,
    value: { done: false, ...value },
  })
try {
  assert.equal(setup(1).round.racers.length, 1, 'One player may race alone')
  let g = setup(3),
    r = g.round
  assert(r.go > now && view(g, 'racer-1').round.raceAge < 0)
  assert(!JSON.stringify(view(g, 'racer-1').round).includes('racer-0'))
  assert.throws(() => ride(g, 0, { t: 2000, d: 500 }), 'No driving early')

  now = r.go + 20000
  ride(g, 0, { t: 2000, d: 900 })
  assert.throws(() => ride(g, 0, { t: 2000, d: 800 }), 'No going back')
  assert.throws(() => ride(g, 0, { t: 2000, d: 1500 }), 'Impossible speed')
  assert.throws(() => ride(g, 0, { t: 2000, d: 950, done: true }), 'Early finish')
  assert.throws(() => ride(g, 0, { t: 9000, d: 950 }), 'Future time')
  assert.throws(() => ride(g, 0, { t: 2000, d: 950.5 }))
  ride(g, 0, { t: 1000, d: 10 })
  assert.equal(r.racers[0].d, 900, 'Late packets are ignored')

  // Rooms are stored as JSON between requests.
  g = JSON.parse(JSON.stringify(g))
  r = g.round
  now = r.go + 100000
  assert.throws(() => ride(g, 0, { t: lfgLimit(900) + 1, d: 900 }), 'Clock ran out')
  ride(g, 0, { t: lfgLimit(900), d: 900, done: true })
  ride(g, 1, { t: 9512, d: lfgRoad, done: true })
  assert(!r.done && r.racers[1].done)
  // Leaving does not end the race for the others.
  move(g, 'racer-2', { type: 'leave' })
  assert(r.done)
  assert.deepEqual(r.winners, [1])
  assert.equal(r.message, 'Home in 1:35.1')
  assert.equal(g.matches[0].mode, 'lfg')

  // Fastest time wins, not first report. Equal times share the win.
  g = setup(3)
  r = g.round
  now = r.go + 110000
  ride(g, 0, { t: 9900, d: lfgRoad, done: true })
  ride(g, 1, { t: 9700, d: lfgRoad, done: true })
  ride(g, 2, { t: 9700, d: lfgRoad, done: true })
  assert.deepEqual(r.winners, [1, 2])

  // A racer who vanishes cannot stall the room, and distance decides it.
  g = setup(2)
  r = g.round
  now = r.go + 30000
  ride(g, 1, { t: 3000, d: 1200 })
  assert.equal(advanceClock(g), false)
  now = r.deadline + 1
  assert(advanceClock(g))
  assert.deepEqual(r.winners, [1])

  // Chintu drives whole races within the rules, and harder settings are faster.
  const times = {}
  for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    const all = []
    for (let n = 0; n < 25; n++) {
      const g = room({ mode: 'lfg', solo: true, difficulty })
      Object.assign(g, { solo: true, difficulty })
      move(g, 'me', { type: 'join', name: 'Sai', gender: 'Male' })
      seatBots(g)
      const start = { type: 'night', op: 'start', seq: g.seq }
      move(g, 'me', start)
      prepareSolo(g, start)
      const r = g.round,
        chintu = r.racers[1]
      for (let was = 0; !chintu.done; was = chintu.d) {
        now += 850
        assert(now < r.deadline, 'Chintu must get home')
        playBot(g)
        assert(chintu.d >= was)
      }
      assert.equal(chintu.d, lfgRoad)
      assert(!r.done, 'The player can still race')
      all.push(chintu.t / 100)
      // Once the player is out, Chintu's known finish settles it at once.
      const e = room({ mode: 'lfg', solo: true, difficulty })
      Object.assign(e, { solo: true, difficulty })
      move(e, 'me', { type: 'join', name: 'Sai', gender: 'Male' })
      seatBots(e)
      move(e, 'me', { type: 'night', op: 'start', seq: e.seq })
      now = e.round.go + 45100
      move(e, 'me', { type: 'night', op: 'ride', seq: 0, round: e.round.id, value: { t: 4500, d: 400, done: true } })
      assert(e.round.done)
      assert.deepEqual(e.round.winners, [1])
    }
    times[difficulty] = [Math.min(...all), Math.max(...all)]
  }
  assert(times.Easy[0] > times.Hard[1] && times.Easy[1] < lfgSeconds)
  assert(times.Medium[0] > times.Hard[0] && times.Medium[1] < times.Easy[1])
  console.log('LFG: road, limits, leaving, ties, timeouts and Chintu passed.', times)
} finally {
  Date.now = real
}
