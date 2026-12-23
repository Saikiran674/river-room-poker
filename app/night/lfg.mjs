// Shared LFG races. Everyone drives the same road against the same clock.
// Driving is simulated in the browser, so progress is reported by players and only bounded here.
import { check, finish, random } from './core.mjs'
// Metres from the start line. These follow PLAN and GATES in public/lfg/index.html.
export const lfgRoad = 4264
export const lfgGates = [490, 959, 1407, 1876, 2367, 2836, 3305, 3774]
export const lfgStartClock = 45
export const lfgBonus = 10
export const lfgSeconds = lfgStartClock + lfgBonus * lfgGates.length
const grace = 7000,
  topSpeed = 66
// When the clock reaches zero for someone who has come this far, in hundredths of a second.
export const lfgLimit = (d) =>
  100 * (lfgStartClock + lfgBonus * lfgGates.filter((g) => d >= g).length)
// A clean lap in seconds at 60 even steps along the road. It gives Chintu's pace its corners.
// prettier-ignore
const lap = [0,2.93,4.38,5.65,7.08,8.63,10.1,11.5,12.73,14.2,15.75,17.07,19.15,21.27,22.75,24.65,27.03,28.65,29.98,31.87,33.48,35.02,36.65,38.17,39.57,40.8,41.97,43.13,44.63,46.03,48.25,50.32,51.77,53.15,55.57,57.68,59.13,61.05,62.78,64.17,65.48,66.7,68.08,69.47,70.9,72.45,74.23,75.7,77.95,80.03,81.48,83.4,85.67,87.23,88.7,90.07,91.28,92.45,93.58,94.7,95.8]
function plan(difficulty) {
  const pace = { Easy: 1.18, Medium: 1.08, Hard: 0.97 }[difficulty] || 1.08,
    day = 0.98 + random(41) / 1000
  let t = 0,
    mood = 0
  return lap.map((s, k) => {
    // Good and bad patches last a few corners, so a lead can change hands.
    mood = mood * 0.85 + (random(201) - 100) / 4000
    if (k) t += (s - lap[k - 1]) * pace * day * (1 + mood)
    return Math.round(t * 100)
  })
}
export function lfgStart(r, difficulty) {
  const go = Date.now() + 7000
  Object.assign(r, {
    turn: -1,
    racers: r.names.map(() => ({ d: 0, t: 0, done: false })),
    // Chintu's whole race is known at the start, so every browser can draw it smoothly.
    plans: r.players.map((id) =>
      String(id).startsWith('bot:') ? plan(difficulty) : null,
    ),
    go,
    seconds: lfgSeconds,
    deadline: go + lfgSeconds * 1000 + grace,
    message: 'Engines on',
  })
}
export const lfgTime = (t) =>
  Math.floor(t / 6000) + ':' + ((t % 6000) / 100).toFixed(1).padStart(4, '0')
export function lfgEnd(r) {
  const here = r.racers.flatMap((s, i) => (s.left ? [] : [i])),
    home = here.filter((i) => r.racers[i].d === lfgRoad),
    best = home.length
      ? Math.min(...home.map((i) => r.racers[i].t))
      : Math.max(0, ...here.map((i) => r.racers[i].d))
  if (home.length)
    finish(
      r,
      home.filter((i) => r.racers[i].t === best),
      'Home in ' + lfgTime(best),
    )
  else
    finish(
      r,
      best > 0 ? here.filter((i) => r.racers[i].d === best) : [],
      best > 0
        ? 'Nobody beat the clock · ' + (best / 1000).toFixed(1) + ' km was furthest'
        : 'Nobody left the line',
    )
}
function settled(r) {
  if (!r.racers.every((s, i) => s.done || s.left || r.plans[i])) return false
  // Chintu's finish is already known, so nobody has to wait for it.
  r.plans.forEach((p, i) => {
    if (p) Object.assign(r.racers[i], { d: lfgRoad, t: p.at(-1), done: true })
  })
  return true
}
export function lfg(r, i, { op, value: v }) {
  const s = r.racers[i],
    whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  check(
    op === 'ride' &&
      v &&
      whole(v.t, lfgSeconds * 100) &&
      whole(v.d, lfgRoad) &&
      typeof v.done === 'boolean',
  )
  // Late or repeated reports are harmless: a racer only ever moves forward.
  if (s.done || s.left || v.t < s.t) return
  check(
    v.t <= (Date.now() - r.go) / 10 + 150 &&
      v.d >= s.d &&
      v.d <= 20 + (v.t / 100) * topSpeed &&
      v.t <= lfgLimit(v.d) &&
      (!v.done || v.d === lfgRoad || v.t >= lfgLimit(v.d) - 50),
    'That run could not be confirmed.',
  )
  Object.assign(s, { d: v.d, t: v.t, done: v.done || v.d === lfgRoad })
  if (settled(r)) lfgEnd(r)
}
// Someone leaving should not end everyone else's race.
export function lfgLeave(r, i) {
  if (!r.racers[i]) return
  r.racers[i].left = true
  if (settled(r)) lfgEnd(r)
}
export function lfgBot(r, i) {
  const s = r.racers[i],
    p = r.plans[i],
    last = p.length - 1,
    t = Math.min(p[last], Math.max(0, Math.floor((Date.now() - r.go) / 10)))
  if (s.done || (t < s.t + 300 && t < p[last])) return
  const k = Math.max(1, p.findIndex((x) => x >= t)),
    d = ((k - 1 + (t - p[k - 1]) / (p[k] - p[k - 1])) / last) * lfgRoad
  return {
    op: 'ride',
    value: { t, d: t === p[last] ? lfgRoad : Math.floor(d), done: t === p[last] },
  }
}
