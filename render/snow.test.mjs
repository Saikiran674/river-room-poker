import assert from 'node:assert/strict'
import {
  snowStep,
  rider,
  obstacle,
  snowLength,
  snowTicks,
  snowBot,
} from '../app/night/snow.mjs'
import { begin, arcade, arcadeTick } from '../app/night/arcade.mjs'
const a = rider()
for (let i = 0; i < 200; i++) snowStep(a, 1, 42)
assert(a.d > 150 && a.v > 20)
const b = { ...a }
for (let i = 0; i < 30; i++) snowStep(b, 5, 42)
assert(b.v < a.v)
const jump = rider()
snowStep(jump, 9, 42)
assert(jump.y > 0)
for (let i = 0; i < 50; i++) snowStep(jump, 9, 42)
assert.equal(jump.y, 0, 'Holding jump must not repeatedly jump')
assert(jump.score > 0)
const collision = rider(),
  o = obstacle(0, 42)
Object.assign(collision, { x: o.x, d: o.d - 0.5, v: 30 })
snowStep(collision, 1, 42)
assert.equal(collision.crashes, 1)
const x = rider(),
  y = rider(),
  inputs = []
for (let i = 0; i < snowTicks && x.d < snowLength; i++) {
  const key = snowBot(x, 27, 'Hard')
  inputs.push(key)
  snowStep(x, key, 27)
}
for (const key of inputs) snowStep(y, key, 27)
assert.deepEqual(x, y)
assert.equal(x.d, snowLength, 'Chintu should finish the course')
const round = { kind: 'snow', names: ['A', 'B'] }
begin(round)
round.go = Date.now() - 10000
assert.throws(
  () => arcade(round, 0, { op: 'drive', value: { at: 0, keys: '3' } }),
  'Reject invalid steering',
)
assert.throws(
  () =>
    arcade(round, 0, { op: 'drive', value: { at: 0, keys: '1'.repeat(300) } }),
  'Reject future input',
)
assert.throws(() =>
  arcade(round, 0, { op: 'drive', value: { at: -1, keys: '1' } }),
)
arcade(round, 0, { op: 'drive', value: { at: 0, keys: '1'.repeat(100) } })
const snapshot = { ...round.cars[0] }
arcade(round, 0, { op: 'drive', value: { at: 0, keys: '1'.repeat(100) } })
assert.deepEqual(round.cars[0], snapshot, 'Replay retries must be idempotent')
round.cars = [
  { ...rider(), d: snowLength, t: 1500 },
  { ...rider(), d: snowLength, t: 1600 },
]
arcadeTick(round)
assert.deepEqual(round.winners, [0])
assert(round.done)
console.log(
  'Snowboarding: physics, jumps, collisions, deterministic bot replay, input validation, retries and winners passed.',
)

// Two human seats submit interleaved batches and survive a persisted-room reload.
const { room, move, view } = await import('../app/game.mjs')
const realNow = Date.now
try {
  let now = realNow(),
    g = room({ mode: 'snow' })
  Date.now = () => now
  move(g, 'snow-human-a', { type: 'join', name: 'Rider A', gender: 'Male' })
  move(g, 'snow-human-b', { type: 'join', name: 'Rider B', gender: 'Female' })
  move(g, 'snow-human-a', { type: 'night', op: 'start', seq: g.seq })
  now = g.round.go
  for (let batch = 0; batch < 120 && !g.round.done; batch++) {
    now += 1000
    for (let seat = 0; seat < 2 && !g.round.done; seat++) {
      const c = { ...g.round.cars[seat] },
        at = c.t
      let keys = ''
      while (
        c.t < Math.min(snowTicks, Math.floor((now - g.round.go) / 50)) &&
        c.d < snowLength
      ) {
        const key = snowBot(c, g.round.seed, seat ? 'Medium' : 'Hard')
        snowStep(c, key, g.round.seed)
        keys += key.toString(36)
      }
      if (keys)
        move(g, seat ? 'snow-human-b' : 'snow-human-a', {
          type: 'night',
          op: 'drive',
          seq: g.seq,
          round: g.round.id,
          value: { at, keys },
        })
    }
    if (batch === 20) g = JSON.parse(JSON.stringify(g))
  }
  assert(g.round.done, 'Both human seats finish with interleaved network input')
  assert(g.round.cars.every((c) => c.d === snowLength))
  assert(view(g, 'snow-human-a').round.winners.length > 0)
  console.log(
    'Snowboarding: two-player actions, persisted resume and result view passed.',
  )
} finally {
  Date.now = realNow
}

const airborne = { ...rider(), y: 1.5, vy: 2, v: 24, d: 20 },
  freeAir = { ...airborne },
  grabbedAir = { ...airborne }
snowStep(freeAir, 1, 42)
snowStep(grabbedAir, 5, 42)
assert.equal(
  grabbedAir.v,
  freeAir.v,
  'Airborne grab must not apply ground braking',
)
assert.equal(
  grabbedAir.score,
  freeAir.score,
  'Visual grabs must not change scoring',
)
for (const seats of [1, 6]) {
  const r = {
    kind: 'snow',
    names: Array.from({ length: seats }, (_, i) => 'Rider ' + i),
  }
  begin(r)
  r.go = Date.now() - 121000
  const expected = r.cars.map((c) => ({ ...c }))
  for (let i = 0; i < seats; i++) {
    let keys = ''
    while (expected[i].t < snowTicks && expected[i].d < snowLength) {
      const key = snowBot(expected[i], r.seed, 'Hard')
      snowStep(expected[i], key, r.seed)
      keys += key.toString(36)
    }
    for (let at = 0; at < keys.length; at += 20) {
      arcade(r, i, {
        op: 'drive',
        value: { at, keys: keys.slice(at, at + 20) },
      })
      if (at === 400) Object.assign(r, JSON.parse(JSON.stringify(r)))
    }
  }
  assert.deepEqual(r.cars, expected, seats + ' seat authoritative replay')
  arcadeTick(r)
  assert(r.done)
  assert(r.cars.every((c) => c.d === snowLength))
  assert(r.winners.length)
}
console.log(
  'Snowboarding: grabs preserve scoring; 1 and 6 seats survive persisted input replay.',
)

await import('./snow-camera.test.mjs')
