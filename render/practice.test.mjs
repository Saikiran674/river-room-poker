import assert from 'node:assert/strict'
import { room, move, view } from '../app/game.mjs'
import { catalog } from '../app/night/catalog.mjs'
import { seatBots, playBot, prepareSolo } from '../app/live.mjs'
import { advanceClock } from '../app/night/room.mjs'
import { handleRequest } from '../app/api/handler.ts'
import { openDatabase } from './database.mjs'
const user = 'member:test'
for (const mode of Object.keys(catalog)) {
  const g = {
    ...room({ mode }),
    solo: true,
    start: 1000,
    seconds: 60,
    blind: 5,
    first: 0,
  }
  move(g, user, { type: 'join', gender: 'Male', name: 'Test' })
  seatBots(g)
  assert.equal(g.ps.length, Math.max(2, catalog[mode][2]))
  assert.equal(view(g, user).ps[1].name, 'Chintu')
  if (mode === 'poker') {
    move(g, user, { type: 'deal', seq: g.seq })
    assert.deepEqual(view(g, user).ps[1].cards, ['?', '?'])
    for (let n = 0; g.turn >= 0 && n < 100; n++) {
      if (!playBot(g)) move(g, user, { type: 'call', seq: g.seq })
    }
    assert(g.award)
    prepareSolo(g, { type: 'poll' })
    assert(g.ps[1].ready)
    assert(!g.accountResult)
    continue
  }
  const start = { type: 'night', op: 'start', seq: g.seq }
  move(g, user, start)
  prepareSolo(g, start)
  if (g.think) g.think.until = 0
  const r = g.round
  if (mode === 'tambola') {
    for (let n = 0; n < 90 && !r.done; n++) {
      r.deadline = 1
      advanceClock(g)
    }
    assert(r.done)
  } else if (mode === 'act') {
    assert(r.rebus && !view(g, user).round.clue)
  } else if (['racing','snow'].includes(mode)) {
    r.go = Date.now() - 10000
    assert(playBot(g))
    assert(r.cars[1].d > 0)
  } else if (mode === 'surf') {
    r.go = Date.now() - 10000
    assert(playBot(g))
    assert(r.surfers[1].score > 0)
  } else if (mode === 'lfg') {
    r.go = Date.now() - 10000
    assert(playBot(g))
    assert(r.racers[1].d > 0 && !r.plans[0])
  } else if (mode === 'cricket') {
    r.turn = 1
    assert(playBot(g))
    if (r.turn === 1) assert(playBot(g))
    else {
      move(g, user, {
        type: 'night',
        op: 'deliver',
        round: r.id,
        ball: 0,
        seq: g.seq,
        value: { line: 0, length: 3, spin: 0, pace: 120 },
      })
      r.flight.at -= 3000
      assert(playBot(g))
    }
  } else {
    assert(playBot(g), mode)
    if (['rummy', 'lie', 'dare'].includes(mode))
      assert(playBot(g) || r.kind === 'lie')
    if (mode === 'rummy') assert.equal(r.hands[1].length, 13)
    if (mode === 'chess') assert.equal(r.moves.length, 1)
    if (mode === 'pool') assert(r.shot)
    if (mode === 'blackjack') assert(r.stake[1] > 0)
  }
  assert(!g.accountResult)
}
const db = openDatabase()
const id = crypto.randomUUID()
const api = async (data) =>
  (
    await handleRequest(
      { json: () => ({ name: 'User', gender: 'Male', id, ...data }) },
      db,
    )
  ).json()
const { code } = await api({
  type: 'create',
  mode: 'poker',
  solo: true,
  liveBanter: true,
})
assert(code)
assert((await api({ type: 'join', code, id: crypto.randomUUID() })).error)
let state = await api({ type: 'deal', code, seq: 0 })
assert(!state.liveBanter && !state.quip)
state = await api({ type: 'call', code, seq: state.seq })
assert.equal(state.turn, 1)
assert(state.thinking && !state.think)
const now = Date.now
try {
  let time = now()
  Date.now = () => time
  for (let j = 0; j < 4; j++) {
    const early = await api({ type: 'poll', code })
    assert.equal(early.seq, state.seq)
    assert(early.thinking)
    time += 550
  }
  time += 3500
  const poll = await api({ type: 'poll', code })
  assert(poll.seq > state.seq)
  assert.equal(poll.lastPlay.street, 'Pre-flop')
  assert.match(poll.lastPlay.action, /Checked|Raised to/)
  if (poll.thinking) {
    const same = await api({ type: 'poll', code })
    assert.deepEqual(same.lastPlay, poll.lastPlay)
    time += 5500
    const flop = await api({ type: 'poll', code })
    assert.equal(flop.lastPlay.street, 'Flop')
    assert(!flop.thinking)
  }
} finally {
  Date.now = now
}
console.log(
  'Practice seats and game actions passed across the catalog, including private access and polling.',
)
