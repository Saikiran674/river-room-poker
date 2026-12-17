import { unlocks } from '../app/achievements.mjs'
import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'
import { profile } from '../app/social.mjs'
import { valid } from '../app/night/catalog.mjs'
export class AccountError extends Error {}
function requireThat(condition, message = 'Action unavailable.') {
  if (!condition) throw new AccountError(message)
}
function clean(x, n) {
  return typeof x === 'string' ? x.trim().slice(0, n) : ''
}
const handle = (x) => clean(x, 16).toLowerCase()
export function accountConfig(env) {
  const url = env.SUPABASE_URL,
    key = env.SUPABASE_PUBLISHABLE_KEY
  if (!url && !key) return null
  if (
    !env.DATABASE_URL ||
    !url?.startsWith('https://') ||
    !key?.startsWith('sb_publishable_')
  )
    throw Error(
      'Configure DATABASE_URL, SUPABASE_URL and a publishable key together.',
    )
  return {
    url,
    key,
    phone: env.AUTH_PHONE === 'true',
    google: env.AUTH_GOOGLE === 'true',
  }
}
export function accounts(
  pool,
  config,
  adminId,
  auth = createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }).auth,
) {
  const rows = async (s, ...p) => (await pool.query(s, p)).rows
  const first = async (...args) => (await rows(...args))[0]
  const cache = new Map()
  let roomCache = { until: 0, items: [] }
  async function identify(header) {
    if (!header) return null
    requireThat(/^Bearer [^ ]+$/.test(header), 'Sign in again.')
    const token = header.slice(7),
      key = createHash('sha256').update(token).digest('hex')
    let entry = cache.get(key)
    const now = Date.now()
    if (!entry || entry.until <= now) {
      const { data, error } = await auth.getUser(token)
      requireThat(!error && data.user?.id, 'Session expired. Sign in again.')
      const uid = data.user.id
      const member = await first('SELECT * FROM chai.members WHERE uid=$1', uid)
      if (member && !member.suspended && Number(member.seen) < now - 30000)
        await rows('UPDATE chai.members SET seen=$2 WHERE uid=$1', uid, now)
      const expires =
        Number(
          JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
            .exp,
        ) * 1000
      requireThat(expires > now, 'Session expired. Sign in again.')
      entry = { uid, member, until: Math.min(now + 20000, expires) }
      if (cache.size > 1024) cache.clear()
      if (member) cache.set(key, entry)
    }
    requireThat(!entry.member?.suspended, 'This account is suspended.')
    return entry
  }
  async function action(who, a) {
    requireThat(who, 'Sign in first.')
    const { uid } = who,
      admin = uid === adminId,
      now = Date.now(),
      op = a.op
    let me = who.member
    if (op === 'save') {
      const name = handle(a.handle)
      requireThat(
        /^[a-z0-9_]{3,16}$/.test(name) &&
          ['Male', 'Female'].includes(a.gender) &&
          valid(a.favorite),
        'Choose a username of 3–16 letters, digits or underscores and select your avatar.',
      )
      const { face, color } = profile(a)
      try {
        me = await first(
          `INSERT INTO chai.members(uid,handle,gender,avatar,color,bio,favorite,joined,seen) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$8)
 ON CONFLICT(uid) DO UPDATE SET gender=excluded.gender,avatar=excluded.avatar,color=excluded.color,bio=excluded.bio,favorite=excluded.favorite RETURNING *`,
          uid,
          name,
          a.gender,
          face,
          color,
          clean(a.bio, 120),
          a.favorite,
          now,
        )
      } catch (e) {
        if (e.code === '23505')
          throw new AccountError('That username is taken.')
        throw e
      }
      cache.clear()
    }
    if (!me) return { me: null }
    const target = async () => {
      const other = await first(
        'SELECT uid FROM chai.members WHERE handle=$1 AND uid<>$2 AND NOT suspended',
        handle(a.target),
        uid,
      )
      requireThat(other, 'No matching player. Check their username.')
      return other.uid
    }
    const friend = async () => {
      const id = await target()
      requireThat(
        await first(
          'SELECT 1 FROM chai.friends WHERE accepted AND ((sender=$1 AND recipient=$2) OR (recipient=$1 AND sender=$2))',
          uid,
          id,
        ),
        'Add this person as a friend first.',
      )
      return id
    }
    if (op === 'request') {
      await rows(
        'INSERT INTO chai.friends(sender,recipient) VALUES($1,$2) ON CONFLICT DO NOTHING',
        uid,
        await target(),
      )
    } else if (op === 'accept') {
      await rows(
        'UPDATE chai.friends SET accepted=true WHERE sender=$1 AND recipient=$2',
        await target(),
        uid,
      )
    } else if (op === 'remove') {
      await rows(
        'DELETE FROM chai.friends WHERE (sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1)',
        uid,
        await target(),
      )
    } else if (op === 'invite') {
      const id = await friend()
      const room = await first('SELECT data FROM rooms WHERE code=$1', a.code)
      requireThat(
        room &&
          JSON.parse(room.data).ps.some(
            (p) => !p.left && p.id === 'member:' + uid,
          ),
        'Join the room first.',
      )
      await rows(
        'INSERT INTO chai.invites(recipient,sender,room,created) VALUES($1,$2,$3,$4) ON CONFLICT(recipient,room) DO UPDATE SET sender=excluded.sender,created=excluded.created',
        id,
        uid,
        a.code,
        now,
      )
    } else if (op === 'dismiss') {
      await rows(
        'DELETE FROM chai.invites WHERE recipient=$1 AND room=$2',
        uid,
        a.code,
      )
    } else if (op === 'club') {
      const name = clean(a.title, 32)
      requireThat(name)
      await rows(
        'WITH new AS (INSERT INTO chai.clubs(id,owner,title) VALUES($1,$2,$3) RETURNING id,owner) INSERT INTO chai.roster SELECT id,owner FROM new',
        crypto.randomUUID(),
        uid,
        name,
      )
    } else if (op === 'add') {
      await rows(
        'INSERT INTO chai.roster SELECT id,$3 FROM chai.clubs WHERE id=$1 AND owner=$2 ON CONFLICT DO NOTHING',
        a.club,
        uid,
        await friend(),
      )
    } else if (op === 'leaveClub') {
      await rows(
        'DELETE FROM chai.roster WHERE club=$1 AND uid=$2 AND NOT EXISTS(SELECT 1 FROM chai.clubs WHERE id=$1 AND owner=$2)',
        a.club,
        uid,
      )
    } else if (op === 'post') {
      const body = clean(a.body, 280)
      requireThat(body)
      await rows(
        'INSERT INTO chai.posts(club,uid,body,created) SELECT club,uid,$3,$4 FROM chai.roster WHERE club=$1 AND uid=$2',
        a.club,
        uid,
        body,
        now,
      )
    } else if (op === 'suspend' || op === 'restore' || op === 'announce') {
      requireThat(admin)
      if (op === 'announce')
        await rows(
          'INSERT INTO chai.news VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET body=excluded.body',
          clean(a.body, 180),
        )
      else {
        await rows(
          'UPDATE chai.members SET suspended=$2 WHERE handle=$1 AND uid<>$3',
          handle(a.target),
          op === 'suspend',
          uid,
        )
        cache.clear()
      }
    }
    const gameTotals = () =>
      rows(
        'SELECT game,count(*)::int AS played,count(*) FILTER(WHERE won)::int AS wins FROM chai.results WHERE uid=$1 GROUP BY game ORDER BY played DESC',
        uid,
      )
    if (op === 'progress') return { games: await gameTotals() }
    if (op === 'cosmetics') {
      const choices = unlocks(await gameTotals(), a.value || {})
      me = await first(
        'UPDATE chai.members SET cosmetics=$2::jsonb WHERE uid=$1 RETURNING *',
        uid,
        JSON.stringify(choices),
      )
      cache.clear()
    }
    const { invites, friends, news } = await first(
      `SELECT
      COALESCE((SELECT json_agg(inv) FROM (SELECT m.handle,i.room,i.created,r.data::json->>'mode' AS mode FROM chai.invites i JOIN chai.members m ON m.uid=i.sender JOIN rooms r ON r.code=i.room WHERE recipient=$1 AND created>$2 AND NOT m.suspended ORDER BY created DESC LIMIT 20) inv),'[]') AS invites,
      COALESCE((SELECT json_agg(f) FROM (SELECT m.handle,m.avatar,m.bio,m.favorite,m.seen>$3 AS online,f.accepted,f.sender=$1 AS outgoing FROM chai.friends f JOIN chai.members m ON m.uid=CASE WHEN f.sender=$1 THEN f.recipient ELSE f.sender END WHERE $1 IN (f.sender,f.recipient) AND NOT m.suspended ORDER BY m.handle) f),'[]') AS friends,
      (SELECT body FROM chai.news WHERE id=1) AS news`,
      uid,
      now - 3600000,
      now - 70000,
    )
    // Only advertise open friends' rooms; password-protected and solo rooms stay private.
    if (roomCache.until < now || op !== 'ping') {
      const recentRooms = await rows(
        `SELECT code,jsonb_build_object('mode',data::jsonb->'mode','title',data::jsonb->'title','solo',data::jsonb->'solo','locked',COALESCE(data::jsonb->>'pinHash','')<>'','ps',(SELECT jsonb_agg(jsonb_build_object('id',p->'id','name',p->'name','left',p->'left','ping',p->'ping')) FROM jsonb_array_elements(data::jsonb->'ps') p)) AS g FROM rooms WHERE updated>$1 ORDER BY updated DESC LIMIT 100`,
        now - 86400000,
      )
      roomCache = { until: now + 10000, items: recentRooms }
    }
    const parsed = roomCache.items
    const ownRooms = parsed
      .filter((x) => (x.g.ps || []).some((p) => !p.left && p.id === 'member:' + uid))
      .slice(0, 4)
      .map((x) => ({ code: x.code, mode: x.g.mode, title: x.g.title }))
    for (const f of friends)
      if (f.accepted && f.online) {
        const active = parsed.find(
          (x) =>
            !x.g.solo &&
            !x.g.locked &&
            (x.g.ps || []).some(
              (p) =>
                !p.left &&
                p.id?.startsWith('member:') &&
                p.name === f.handle &&
                p.ping > now - 70000,
            ),
        )
        if (active) {
          f.room = active.code
          f.mode = active.g.mode
        }
      }
    if (op === 'ping') return { friends, invites, news, rooms: ownRooms }
    const clubs = await rows(
      `SELECT c.id,c.title,c.owner=$1 AS owner, array_agg(m.handle ORDER BY m.handle) AS roster FROM chai.clubs c JOIN chai.roster r ON r.club=c.id JOIN chai.members m ON r.uid=m.uid WHERE EXISTS(SELECT 1 FROM chai.roster WHERE uid=$1 AND club=c.id) GROUP BY c.id ORDER BY c.title`,
      uid,
    )
    const posts = await rows(
      `SELECT p.club,p.body,m.handle FROM chai.posts p JOIN chai.members m ON p.uid=m.uid JOIN chai.roster r ON r.club=p.club AND r.uid=$1 ORDER BY p.id DESC LIMIT 100`,
      uid,
    )
    const games = await gameTotals()
    const history = await rows(
      'SELECT game,label,played,won,room FROM chai.results WHERE uid=$1 ORDER BY played DESC LIMIT 30',
      uid,
    )
    const leaders = await rows(
      `SELECT m.handle,count(*)::int AS wins FROM chai.results r JOIN chai.members m USING(uid) WHERE won AND played>$2 AND (uid=$1 OR EXISTS(SELECT 1 FROM chai.friends WHERE accepted AND (sender=$1 AND recipient=m.uid OR recipient=$1 AND sender=m.uid))) GROUP BY m.handle ORDER BY wins DESC,m.handle LIMIT 20`,
      uid,
      now - 604800000,
    )
    const staff = admin
      ? await first(
          `SELECT count(*)::int AS total,count(*) FILTER(WHERE seen>$1)::int AS online,count(*) FILTER(WHERE seen>$2)::int AS daily,count(*) FILTER(WHERE seen>$3)::int AS monthly,(SELECT count(*) FROM rooms WHERE updated>$1) AS rooms,(SELECT game FROM chai.results GROUP BY game ORDER BY count(*) DESC LIMIT 1) AS popular FROM chai.members`,
          now - 70000,
          now - 86400000,
          now - 2592000000,
        )
      : null
    const { handle: name, gender, avatar, color, bio, favorite } = me
    return {
      me: { handle: name, gender, face: avatar, color, bio, favorite },
      cosmetics: unlocks(games, me.cosmetics),
      rooms: ownRooms,
      reports: admin
        ? await rows(
            'SELECT id,created,room,mode,body,details FROM feedback_reports ORDER BY created DESC LIMIT 40',
          )
        : undefined,
      friends,
      invites,
      games,
      history,
      leaders,
      staff,
      clubs,
      posts,
      news,
    }
  }
  return { identify, action }
}
