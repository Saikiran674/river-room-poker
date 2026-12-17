import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { handleRequest } from '../app/api/handler.ts'
import { accounts } from './accounts.mjs'
import { postgres } from './postgres.mjs'
const pg = new PGlite()
await pg.exec('CREATE ROLE anon; CREATE ROLE authenticated;')
for (const file of [
  'supabase-base',
  'accounts',
  'supabase-access',
  'experience',
])
  await pg.exec(readFileSync(new URL(file + '.sql', import.meta.url), 'utf8'))
await pg.exec('SET ROLE chai_app')
process.env.CHAI_MIGRATED = 'true'
const db = await postgres('', {
  query: async (s, p) => {
    const r = await pg.query(s, p)
    return { ...r, rowCount: r.affectedRows }
  },
})
const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]
const fake = {
  getUser: async (t) => ({
    data: { user: { id: ids[Number(t.split('.')[0])] } },
  }),
}
const club = accounts(db.pool, {}, ids[0], fake)
const auth = (i) =>
  club.identify(
    'Bearer ' +
      i +
      '.' +
      Buffer.from(JSON.stringify({ exp: Date.now() / 1000 + 300 })).toString(
        'base64url',
      ) +
      '.sig',
  )
const act = async (i, op, extra = {}) =>
  club.action(await auth(i), { op, ...extra })
const profile = { handle: 'sai', gender: 'Male', favorite: 'ludo' }
await act(0, 'save', profile)
await assert.rejects(act(1, 'save', profile), /taken/)
await act(1, 'save', { ...profile, handle: 'rani', gender: 'Female' })
await act(2, 'save', { ...profile, handle: 'guest3' })
await act(1, 'request', { target: 'sai' })
await assert.rejects(act(2, 'accept', { target: 'unknown' }))
assert.equal(
  (await act(0, 'accept', { target: 'rani' })).friends[0].accepted,
  true,
)
const group = (await act(0, 'club', { title: 'Weekend' })).clubs[0].id
await act(0, 'add', { club: group, target: 'rani' })
await act(1, 'post', { club: group, body: 'Hi!' })
assert.equal((await act(0, 'load')).posts[0].body, 'Hi!')
assert.equal((await act(2, 'load')).posts.length, 0)
await assert.rejects(act(1, 'suspend', { target: 'sai' }))
await act(0, 'suspend', { target: 'guest3' })
await assert.rejects(act(2, 'load'), /suspended/)
await act(0, 'restore', { target: 'guest3' })
const game = async (i, type, data = {}) => {
  const r = await handleRequest(
    new Request('http://localhost/api', {
      method: 'POST',
      body: JSON.stringify({
        type,
        id: 'member:' + ids[0],
        name: 'forged',
        ...data,
      }),
    }),
    db,
    undefined,
    i === -1 ? null : (await auth(i)).member,
  )
  const d = await r.json()
  if (i !== -1) assert(!d.error, d.error)
  return d
}
const { code } = await game(0, 'create', { mode: 'vote' })
assert((await game(-1, 'poll', { code })).error)
await act(0, 'invite', { target: 'rani', code })
assert.equal((await act(1, 'ping')).invites[0].room, code)
assert.equal((await act(1, 'ping')).invites[0].mode, 'vote')
const joined = await game(1, 'join', { code })
assert.equal(joined.ps[1].name, 'rani')
const { round } = await game(0, 'night', { code, seq: joined.seq, op: 'start' })
const pick = {
  code,
  round: round.id,
  op: 'pick',
  value: 1,
  phaseNo: round.phaseNo,
}
await game(0, 'night', pick)
const done = await game(1, 'night', pick)
assert(!JSON.stringify(done).includes(ids[1]))
await game(0, 'night', { code, op: 'start', seq: done.seq })
assert.equal((await act(1, 'load')).games[0].wins, 1)
assert.equal((await act(0, 'load')).history.length, 1)
assert.equal((await act(2, 'load')).history.length, 0)
const { progress } = await import('../app/xp.mjs')
assert.equal(progress((await act(1, 'progress')).games).xp, 25)
assert.equal(progress((await act(0, 'progress')).games).xp, 5)
assert.deepEqual(progress([{ played: 4, wins: 4 }]), {
  xp: 100,
  level: 2,
  left: 100,
  earned: 0,
  title: 'Rookie',
})

console.log(
  'Verified accounts, private seats, profiles, friends, groups, invites, admin and persisted results',
)

// A room with no remaining seats must not break sign-in or friends loading.
await pg.query('INSERT INTO rooms(code,data,updated) VALUES($1,$2,$3)', ['EMPTY01',JSON.stringify({ps:[],mode:'poker'}),Date.now()])
assert.equal((await act(0,'load')).me.handle,'sai')
assert((await act(0,'ping')).friends.length>0)
const cosmetics = await act(0, 'cosmetics', {
  value: { theme: 'plum', flair: 'crown', celebration: 'sparkle' },
})
assert.equal(cosmetics.cosmetics.theme, 'classic')
assert.equal(cosmetics.cosmetics.flair, 'none')
assert(cosmetics.rooms.some((r) => r.code === code))
const friendsRoom = await act(1, 'load')
assert.equal(friendsRoom.friends.find((f) => f.handle === 'sai').room, code)
await pg.query(
  "UPDATE rooms SET data=jsonb_set(data::jsonb,'{pinHash}','\"test\"'::jsonb)::text WHERE code=$1",
  [code],
)
assert.equal(
  (await act(1, 'load')).friends.find((f) => f.handle === 'sai').room,
  undefined,
)
assert.equal((await act(1, 'load')).reports, undefined)
await pg.exec('RESET ROLE')
await pg.exec('SET ROLE anon')
await assert.rejects(pg.query('SELECT * FROM public.feedback_reports'))
await pg.exec('RESET ROLE; SET ROLE chai_app')
console.log('Account room discovery, locked cosmetics and report access passed')

await pg.close()
