// Shared Big Wave heats. Every browser derives the same sea from the seed and the clock.
// Surfing is simulated in the browser, so scores are reported by players and only bounded here.
import { check, finish, random } from './core.mjs'
export const surfStops = [
  'Dawn Patrol',
  'Glass Reef',
  'Storm Head',
  'Sunset Bowl',
  'Black Tide',
]
export const surfSeconds = 90
const grace = 7000
export function surfStart(r, stop) {
  const go = Date.now() + 7000
  Object.assign(r, {
    turn: -1,
    seed: random(100000),
    stop: Number.isInteger(stop) && surfStops[stop] ? stop : random(3),
    surfers: r.names.map(() => ({
      score: 0,
      boards: 3,
      t: 0,
      done: false,
      best: '',
    })),
    go,
    seconds: surfSeconds,
    deadline: go + surfSeconds * 1000 + grace,
    message: 'Paddle out',
  })
}
export function surfEnd(r) {
  const top = Math.max(...r.surfers.map((s) => (s.left ? 0 : s.score)))
  finish(
    r,
    top > 0
      ? r.surfers.flatMap((s, i) => (!s.left && s.score === top ? [i] : []))
      : [],
    top > 0
      ? top.toLocaleString('en-US') + ' points'
      : 'Nobody caught the wave',
  )
}
const settled = (r) => r.surfers.every((s) => s.done || s.left)
export function surf(r, i, { op, value: v }) {
  const s = r.surfers[i],
    whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  check(
    op === 'ride' &&
      v &&
      whole(v.t, surfSeconds * 10) &&
      whole(v.score, 5_000_000) &&
      whole(v.boards, 3) &&
      typeof v.done === 'boolean' &&
      (v.best === undefined ||
        (typeof v.best === 'string' && v.best.length <= 40)),
  )
  // Late or repeated reports are harmless: a surfer only ever moves forward.
  if (s.done || s.left || v.t < s.t) return
  const elapsed = (Date.now() - r.go) / 100
  check(
    v.t <= elapsed + 15 &&
      v.score >= s.score &&
      v.score <= 20000 + v.t * 300 &&
      v.boards <= s.boards &&
      (!v.done || v.boards === 0 || v.t >= surfSeconds * 10 - 5),
    'That score could not be confirmed.',
  )
  Object.assign(s, {
    score: v.score,
    boards: v.boards,
    t: v.t,
    done: v.done || v.boards === 0,
    best: v.best || s.best,
  })
  if (settled(r)) surfEnd(r)
}
// Someone leaving should not end everyone else's heat.
export function surfLeave(r, i) {
  if (!r.surfers[i]) return
  r.surfers[i].left = true
  if (settled(r)) surfEnd(r)
}
export function surfBot(r, i, difficulty) {
  const t = Math.min(
      surfSeconds * 10,
      Math.max(0, Math.floor((Date.now() - r.go) / 100)),
    ),
    s = r.surfers[i]
  if (s.done || (t < s.t + 30 && t < surfSeconds * 10)) return
  const pace = { Easy: 14, Medium: 26, Hard: 42 }[difficulty] || 26
  return {
    op: 'ride',
    value: {
      t,
      score: s.score + Math.round((t - s.t) * pace * (0.6 + random(80) / 100)),
      boards: s.boards,
      done: t >= surfSeconds * 10,
    },
  }
}
