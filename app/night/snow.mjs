// Shared deterministic simulation. Only controls cross the network; the server replays them.
export const snowLength = 1800
export const snowTicks = 2400
export const trail = (d) => Math.sin(d / 170) * 9 + Math.sin(d / 63) * 2
export const ground = (x, d) =>
  -d * 0.24 +
  Math.sin(d / 38) * 1.5 +
  Math.sin(d / 13) * 0.32 +
  (x * x) / 160 +
  Math.sin(x * 0.5 + d * 0.035) * 0.18
export const hash = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}
export const obstacle = (k, seed) => ({
  d: 70 + k * 38,
  x: (hash(seed + k * 3) - 0.5) * 21,
  rock: hash(seed + k * 3 + 1) > 0.54,
})
export const rider = () => ({
  x: 0,
  d: 0,
  v: 0,
  t: 0,
  steer: 0,
  y: 0,
  vy: 0,
  hit: 0,
  crashes: 0,
  score: 0,
  air: 0,
  spin: 0,
  last: 0,
  notice: '',
  noticeUntil: 0,
  jumpAt: -20,
})
export function snowStep(c, key, seed) {
  if (c.d >= snowLength || c.t >= snowTicks) return
  c.t++
  const turn = (key & 3) - 1,
    brake = !!(key & 4) && c.y === 0
  c.steer += (turn - c.steer) * 0.18
  c.hit = Math.max(0, c.hit - 1)
  const top = c.hit
    ? 8
    : brake
      ? 9
      : Math.abs(c.x) > 11
        ? 17
        : 31 - Math.abs(c.steer) * 5
  c.v += (top - c.v) * (brake || c.hit ? 0.1 : 0.025)
  const old = c.d
  c.d = Math.min(snowLength, c.d + c.v * 0.05)
  c.x = Math.max(
    -14,
    Math.min(
      14,
      c.x + c.steer * (0.07 + c.v * 0.009) - (trail(c.d) - trail(old)),
    ),
  )
  const ramp =
    Math.floor((old - 150) / 220) !== Math.floor((c.d - 150) / 220) &&
    old < 1700
  if (
    !c.hit &&
    c.y === 0 &&
    c.t - c.jumpAt > 12 &&
    ((key & 8 && !(c.last & 8)) || ramp)
  ) {
    c.vy = ramp ? 9.4 : 7.5
    c.y = 0.01
    c.air = 0
    c.spin = 0
    c.jumpAt = c.t
  }
  if (c.y > 0) {
    c.air++
    c.vy -= 0.49
    c.y = Math.max(0, c.y + c.vy * 0.05)
    if (key & 16) c.spin += 0.24
    if (!c.y) {
      const turns = Math.floor((c.spin + 0.25) / Math.PI)
      const clean =
        Math.abs(c.spin - Math.round(c.spin / Math.PI) * Math.PI) < 0.8
      if (c.spin > 0.35 && !clean) {
        c.hit = 18
        c.crashes++
        c.v *= 0.5
        c.notice = 'OFF BALANCE · Keep going'
      } else {
        const points = 50 + turns * 150 + Math.round(c.air * 2)
        c.score += points
        c.notice =
          (turns ? turns * 180 + '° · ' : 'CLEAN LANDING · ') + '+' + points
      }
      c.noticeUntil = c.t + 40
      c.spin = 0
    }
  }
  const k = Math.max(0, Math.ceil((old - 70 + 0.000001) / 38)),
    o = obstacle(k, seed)
  if (
    old < o.d &&
    c.d >= o.d &&
    Math.abs(c.x - o.x) < (o.rock ? 1.5 : 1.05) &&
    !(o.rock && c.y > 1.2)
  ) {
    c.hit = 25
    c.v *= 0.22
    c.crashes++
    c.notice = 'WIPEOUT · Back on your feet'
    c.noticeUntil = c.t + 36
    c.y = 0
    c.vy = 0
    c.spin = 0
  }
  c.last = key
}
export function snowBot(c, seed, difficulty) {
  const o = obstacle(Math.max(0, Math.ceil((c.d - 69.9999) / 38)), seed)
  const goal =
    difficulty === 'Easy' ? 0 : Math.abs(o.x) < 3 ? (o.x > 0 ? -4 : 4) : 0
  let key = Math.abs(c.x - goal) < 0.5 ? 1 : goal > c.x ? 2 : 0
  if (
    o.rock &&
    o.d - c.d < 10 &&
    Math.abs(c.x - o.x) < 2 &&
    difficulty !== 'Easy'
  )
    key |= 8
  if (difficulty === 'Hard' && c.y > 1 && c.spin < 2.9) key |= 16
  if (difficulty === 'Hard' && c.y > 1 && c.spin > 2.8) key |= 4
  return key
}
