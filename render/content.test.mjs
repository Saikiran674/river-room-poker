import assert from 'node:assert/strict'
import { room, move, view } from '../app/game.mjs'
import { seatBots, prepareSolo } from '../app/live.mjs'
import {
  prepareContent,
  contentModes,
  fallbackDrawCount,
  itemKey,
} from '../app/night/content.mjs'
import { createCommentary } from './commentary.mjs'
import { openDatabase } from './database.mjs'
const id = crypto.randomUUID()
const game = (mode) => {
  const g = {
    ...room({ mode }),
    start: 1000,
    solo: true,
    seconds: 60,
    blind: 5,
  }
  move(g, id, { type: 'join', name: 'Host', gender: 'Male' })
  seatBots(g)
  return g
}
for (const mode of contentModes) {
  const g = game(mode),
    seen = new Set()
  for (let n = 0; n < (mode === 'draw' ? fallbackDrawCount : 20); n++) {
    g.round = {
      kind: mode,
      id: crypto.randomUUID(),
      players: [id, 'bot:0'],
      names: ['Host', 'Chintu'],
      turn: 1,
    }
    prepareContent(g)
    const key = g.contentRecent[mode].at(-1)
    assert(!seen.has(key), mode + ' repeated ' + key)
    seen.add(key)
    if (mode === 'draw') {
      assert(g.round.drawPlan.length >= 1)
      const v = view(g, id)
      assert(
        !v.contentQueue &&
          !v.contentRecent &&
          !v.round.drawPlan &&
          !v.round.clue,
      )
    }
  }
}
const db = openDatabase(),
  g = game('draw'),
  code = 'DRAWAI'
await db
  .prepare('INSERT INTO rooms(code,data,updated) VALUES(?,?,?)')
  .bind(code, JSON.stringify(g), Date.now())
  .run()
let calls = 0,
  resolve
const ai = createCommentary(
  { OPENAI_API_KEY: 'test', OPENAI_DAILY_LIMIT: '1' },
  async (_url, opts) => {
    calls++
    const body = JSON.parse(opts.body)
    assert.equal(body.store, false)
    assert(!body.input.includes(id) && !body.input.includes('Host'))
    return new Promise((r) => (resolve = r))
  },
)
const loading = ai.content(db, code, g)
await ai.content(db, code, g)
assert.equal(calls, 1)
g.round = {
  kind: 'draw',
  id: 'current',
  players: [id, 'bot:0'],
  names: ['Host', 'Chintu'],
  turn: 1,
}
prepareContent(g)
const word = g.round.secret
await db
  .prepare('UPDATE rooms SET data=?,rev=rev+1 WHERE code=?')
  .bind(JSON.stringify(g), code)
  .run()
const strokes = [
  [100, 100, 200, 100],
  [200, 100, 200, 200],
  [200, 200, 100, 100],
]
resolve(
  Response.json({
    status: 'completed',
    output: [
      {
        type: 'message',
        content: [
          {
            type: 'output_text',
            text: JSON.stringify({
              items: [
                {
                  answer: 'spaceship',
                  prompt: 'vehicle',
                  options: [],
                  strokes,
                },
                {
                  answer: 'spaceships',
                  prompt: 'vehicle',
                  options: [],
                  strokes,
                },
                { answer: word, prompt: 'repeat', options: [], strokes },
                {
                  answer: 'invalid',
                  prompt: 'outside',
                  options: [],
                  strokes: [[999, 999, 200, 200]],
                },
              ],
            }),
          },
        ],
      },
    ],
  }),
)
await loading
const current = JSON.parse(
  (await db.prepare('SELECT data FROM rooms WHERE code=?').bind(code).first())
    .data,
)
assert.equal(current.round.secret, word, 'AI cannot replace an active word')
assert.equal(current.contentQueue.draw.length, 1)
prepareContent(current)
assert.equal(current.round.secret, 'spaceship')
assert.equal(current.round.contentSource, 'AI')
assert.equal(ai.usage(), 1)
const another = game('quiz')
await ai.content(db, 'OTHER', another)
assert.equal(calls, 1, 'Shared limit respected')
// Two people can draw and guess with color, undo, clear and no secret exposure.
const group = game('draw')
group.solo = false
move(group, id, { type: 'night', op: 'start', seq: group.seq })
const r = group.round
const artist = r.players[r.turn],
  other = r.players.find((x) => x !== artist)
const act = (op, value, extra = {}) =>
  move(group, artist, {
    type: 'night',
    op,
    round: r.id,
    seq: group.seq,
    value,
    ...extra,
  })
act('stroke', [1, 1, 50, 50], { color: '#ec644b', width: 11, epoch: 0 })
assert.equal(view(group, other).round.inks[0].color, '#ec644b')
assert(!view(group, other).round.clue)
act('undo')
assert.equal(r.strokes.length, 0)
assert.throws(() => act('stroke', [1, 1, 50, 50], { epoch: 0 }))
act('stroke', [1, 1, 50, 50], { epoch: 1 })
act('clear')
assert.equal(r.strokes.length, 0)
assert.throws(() => act('stroke', [1, 1, 50, 301]))
console.log(
  'Fresh content, 31 solo sketches, no early repeats, privacy, races, quotas and drawing controls passed.',
)
