import assert from 'node:assert/strict'
import { openDatabase } from './database.mjs'
import { createCommentary } from './commentary.mjs'
import { handleRequest } from '../app/api/handler.ts'

const db = openDatabase()
const messages = [],
  jobs = [],
  release = []
const ask = async (url, opts) => {
  assert.equal(url, 'https://api.openai.com/v1/responses')
  const body = JSON.parse(opts.body)
  assert.match(body.instructions, /Romanized Telugu/)
  assert(!body.instructions.includes('English only'))
  assert.equal(body.store, false)
  assert.equal(body.text.format.strict, true)
  assert.equal(body.text.format.schema.required.length, 1)
  messages.push(JSON.parse(body.input))
  return new Promise((resolve) => release.push(resolve))
}
const comment = createCommentary(
  { OPENAI_API_KEY: 'mock', OPENAI_DAILY_LIMIT: '3' },
  ask,
)
assert.equal(createCommentary({}), undefined)
const dispatch = (...args) => {
  const job = comment(...args)
  jobs.push(job)
  return job
}
const ids = [crypto.randomUUID(), crypto.randomUUID()]
let code
async function act(i, type, seq = 0, extra = {}) {
  const data = {
    id: ids[i],
    name: 'Nickname' + i,
    gender: 'Female',
    code,
    type,
    seq,
    ...extra,
  }
  const res = await handleRequest({ json: () => data }, db, dispatch)
  return res.json()
}
function complete(praise, roast) {
  release.shift()(
    Response.json({
      status: 'completed',
      output: [
        {
          type: 'message',
          content: [
            { type: 'output_text', text: JSON.stringify({ praise, roast }) },
          ],
        },
      ],
    }),
  )
}
code = (await act(0, 'create', 0, { banter: 'Savage' })).code
assert.equal((await act(1, 'join', 0, { banter: 'No Mercy' })).banter, 'Savage')
const start = await act(0, 'deal')
await act(0, 'chat', start.seq, { text: 'private-chat' })
await Promise.all([
  act(start.turn, 'fold', start.seq),
  act(start.turn, 'fold', start.seq),
])
const first = await act(0, 'poll')
assert(first.award.pendingAI)
assert.equal(messages.length, 1)
assert.equal(messages[0].style, 'Savage')
assert.equal(messages[0].target.moves.at(-1).action, 'Fold')
for (const key of [
  ...ids,
  'Nickname',
  'private-chat',
  ...start.ps[start.me].cards,
])
  assert(!JSON.stringify(messages[0]).includes(key))
assert(!first.movesThisHand && !first.recentHands)
await act(0, 'deal', first.seq)
complete(
  'Bhale aadaru!',
  'nee chips ki {winner} ante antha ishtama?',
)
await jobs[0]
const updated = await act(0, 'poll')
assert(updated.ps[0].ready)
assert(updated.award.ai)
assert.equal(updated.award.at, first.award.at)
assert(updated.award.roast.line.includes(updated.award.winners[0].name))
assert.deepEqual(updated.award, (await act(1, 'poll')).award)
const next = await act(1, 'deal', first.seq)
let end = await act(next.turn, 'fold', next.seq)
assert.equal(messages[1].history.length, 1)
assert.equal(messages[1].previous.length, 1)
await act(0, 'deal', end.seq)
let live = await act(1, 'deal', end.seq)
complete('Late output', 'late roast')
await jobs[1]
assert.equal((await act(1, 'poll')).award, null)
while (live.turn >= 0) live = await act(live.turn, 'call', live.seq)
assert.equal(messages[2].board.length, 5)
assert.equal(messages[2].payouts[0].bestFive.length, 5)
release.shift()(new Response('Unavailable', { status: 503 }))
await jobs[2]
const fallback = await act(0, 'poll')
assert(!fallback.award.pendingAI && !fallback.award.ai && fallback.award.praise)
await act(0, 'deal', live.seq)
live = await act(1, 'deal', live.seq)
await act(live.turn, 'fold', live.seq)
await jobs[3]
assert.equal(messages.length, 3)
assert(!(await act(0, 'poll')).award.pendingAI)
console.log(
  'Verified shared AI request, privacy, fallback, limits, hand history, and late responses',
)
assert.equal(comment.live, undefined)
