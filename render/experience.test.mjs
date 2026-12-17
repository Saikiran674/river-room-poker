import assert from 'node:assert/strict'
import { room, move, view } from '../app/game.mjs'
import { handleRequest } from '../app/api/handler.ts'
import { openDatabase } from './database.mjs'
import { seatBots, playBot, prepareSolo } from '../app/live.mjs'
import { unlocks, stats } from '../app/achievements.mjs'
import { feedback } from './feedback.mjs'
const db = openDatabase(),
  id = crypto.randomUUID()
async function api(a, who = id) {
  const r = await handleRequest(
    new Request('http://test/api', {
      method: 'POST',
      body: JSON.stringify({ id: who, ...a }),
    }),
    db,
  )
  return r.json()
}
let g = await api({
  type: 'create',
  name: 'Sai',
  gender: 'Male',
  mode: 'chess',
  solo: true,
  difficulty: 'Hard',
})
assert.equal(g.difficulty, 'Hard')
const code = g.code
assert.equal(
  (await api({ type: 'poll', code }, crypto.randomUUID())).error,
  'This is a solo practice room.',
)
g = await api({ type: 'difficulty', code, value: 'Easy', seq: g.seq })
assert.equal(g.difficulty, 'Easy')
g = await api({
  type: 'night',
  op: 'propose',
  value: 'mafia',
  code,
  seq: g.seq,
})
assert.equal(g.mode, 'mafia')
assert.equal(g.ps.filter((p) => p.bot).length, 4)
g = await api({ type: 'openRoom', code, seq: g.seq })
assert(!g.solo)
assert.equal(g.ps.length, 1)
assert.equal(g.ps[0].stack, 1000)
g = await api(
  { type: 'join', name: 'Friend', gender: 'Female', code },
  crypto.randomUUID(),
)
assert.equal(g.ps.length, 2)
assert.deepEqual(unlocks([], { theme: 'plum', flair: 'crown' }), {
  theme: 'classic',
  flair: 'none',
  celebration: 'classic',
})
assert.equal(
  unlocks([{ played: 100, wins: 10 }], { flair: 'crown' }).flair,
  'crown',
)
assert.deepEqual(
  stats([{ won: true }, { won: true }, { won: false }, { won: true }]),
  { current: 2, best: 2 },
)
const report = await feedback(
  db,
  { uid: id },
  {
    text: 'The board is hard to tap on mobile.',
    code,
    mode: 'chess',
    details: { width: 390, password: 'secret', cards: ['As'] },
  },
  'test',
)
assert.equal(report.reference.length, 8)
const saved = db
  .prepare('SELECT details FROM feedback_reports WHERE actor=?')
  .bind(id)
  .first()
assert(!saved.details.includes('secret'))
assert(!saved.details.includes('As'))
await assert.rejects(
  () =>
    feedback(
      db,
      { uid: id },
      { text: 'Another report that is too soon.' },
      'test',
    ),
  /minute/,
)
for (const mode of [
  'chess',
  'ludo',
  'pool',
  'blackjack',
  'cricket',
  'rummy',
  'bowling',
  'racing',
])
  for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    const state = {
      ...room({ mode }),
      solo: true,
      difficulty,
      start: 1000,
      seconds: 60,
      blind: 5,
    }
    move(state, 'human', { type: 'join', name: 'Sai', gender: 'Male' })
    seatBots(state)
    move(state, 'human', { type: 'night', op: 'start', seq: state.seq })
    prepareSolo(state, { type: 'night', op: 'start' })
    for (let turn = 0; turn < 5; turn++) {
      delete state.think
      playBot(state)
    }
    assert.equal(view(state, 'human').mode, mode)
  }
console.log(
  'Room conversion, solo switching, difficulty, reward gating, streaks and private feedback passed',
)
