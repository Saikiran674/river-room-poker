import { check, finish, shuffle } from './core.mjs'

export const W = 900,
  H = 450,
  R = 14,
  FPS = 60,
  STROKE = 135
export const pockets = [
  [0, 0],
  [W / 2, -5],
  [W, 0],
  [0, H],
  [W / 2, H + 5],
  [W, H],
]
export const group = (n) => (n === 8 || !n ? '' : n < 8 ? 'Solids' : 'Stripes')
export const cleared = (balls, side) =>
  !!side && !balls.some((b) => b && group(b.n) === side)
export function poolStart(r) {
  const low = shuffle([1, 2, 3, 4, 5, 6, 7]),
    high = shuffle([9, 10, 11, 12, 13, 14, 15])
  const left = low.pop(),
    right = high.pop(),
    rest = shuffle([...low, ...high])
  const balls = [{ n: 0, x: 225, y: 225 }]
  for (let row = 0; row < 5; row++)
    for (let j = 0; j <= row; j++) {
      const n =
        row === 2 && j === 1
          ? 8
          : row === 4 && j === 0
            ? left
            : row === 4 && j === 4
              ? right
              : rest.pop()
      balls[n] = { n, x: 675 + row * 24.3, y: 225 + (j - row / 2) * 28.04 }
    }
  Object.assign(r, {
    balls,
    sides: ['', ''],
    message: 'Break the rack',
    seconds: r.seconds || 60,
    deadline: Date.now() + (r.seconds || 60) * 1000,
    count: 0,
  })
}
export function free(balls, x, y) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= R &&
    x <= W - R &&
    y >= R &&
    y <= H - R &&
    pockets.every(([a, b]) => Math.hypot(x - a, y - b) > 32) &&
    balls.every((b) => !b || !b.n || Math.hypot(b.x - x, b.y - y) >= 2 * R)
  )
}
function spot(balls, n) {
  const origin = n ? 675 : 225
  for (let dy = 0; dy < 210; dy += 29)
    for (let dx = 0; dx < 900; dx += 4)
      for (const sign of [1, -1]) {
        const x = origin + dx * sign,
          y = 225 + dy
        if (free(balls, x, y)) return { n, x, y }
      }
  throw Error('No free spot')
}
// Four fixed physics steps per frame. Only the small input snapshot crosses the network.
export function simulate(start, angle, power, frames, spin = { x: 0, y: 0 }) {
  let english = spin.x
  const balls = start.map((b) => b && { ...b, vx: 0, vy: 0 })
  const speed = 120 + power * 17
  balls[0].vx = Math.cos(angle) * speed
  balls[0].vy = Math.sin(angle) * speed
  const sunk = [],
    rails = new Set(),
    events = []
  let first = 0,
    ticks = 0,
    lastClick = -20
  const snapshot = () => balls.map((b) => b && { x: b.x, y: b.y, n: b.n })
  frames?.push(snapshot())
  for (; ticks < 1680; ticks++) {
    let moving = false
    for (const b of balls) {
      if (!b) continue
      const v = Math.hypot(b.vx, b.vy)
      if (!v) continue
      moving = true
      b.x += b.vx / 240
      b.y += b.vy / 240
      const drag = Math.max(0, 1 - (185 + v * 0.32) / (240 * v))
      b.vx *= drag
      b.vy *= drag
      const hole = pockets.findIndex(
        ([x, y]) =>
          (b.x - x) ** 2 + (b.y - y) ** 2 < (x === 450 ? 26 : 31) ** 2,
      )
      if (hole >= 0) {
        sunk.push({ n: b.n, hole })
        balls[b.n] = null
        events.push([ticks / 4, 'pot'])
        continue
      }
      for (const [key, vel, size] of axes) {
        if (b[key] < R || b[key] > size - R) {
          const sign = b[key] < R ? 1 : -1
          b[key] = sign === 1 ? R : size - R
          if (sign * b[vel] < 0) {
            if (!b.n && english) {
              const tangent = key === 'x' ? 'vy' : 'vx'
              b[tangent] +=
                (key === 'x' ? 1 : -1) *
                sign *
                english *
                Math.abs(b[vel]) *
                0.33 *
                Math.exp(-ticks / 550)
              english *= 0.45
            }
            b[vel] *= -0.81
            if (first) rails.add(b.n)
          }
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = balls[i]
      if (!a) continue
      for (let j = i + 1; j < 16; j++) {
        const b = balls[j]
        if (!b) continue
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d2 = dx * dx + dy * dy
        if (d2 >= 4 * R * R) continue
        const dist = Math.sqrt(d2) || 0.0001,
          nx = dx / dist,
          ny = dy / dist
        const overlap = (2 * R - dist) / 2 + 0.00001
        a.x -= nx * overlap
        a.y -= ny * overlap
        b.x += nx * overlap
        b.y += ny * overlap
        const impulse = 0.985 * ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny)
        if (impulse <= 0) continue
        if (!i && !first) {
          first = j
          // Apply retained follow/draw along the contact normal. Spin decays on the felt.
          const follow = spin.y * impulse * 0.43 * Math.exp(-ticks / 430)
          a.vx += nx * follow
          a.vy += ny * follow
        }
        if (impulse > 65 && ticks - lastClick > 12) {
          events.push([ticks / 4, 'clack'])
          lastClick = ticks
        }
        a.vx -= nx * impulse
        a.vy -= ny * impulse
        b.vx += nx * impulse
        b.vy += ny * impulse
      }
    }
    if (!moving) break
    if (ticks % 4 === 3) frames?.push(snapshot())
  }
  frames?.push(snapshot())
  return {
    balls: snapshot(),
    first,
    sunk,
    rails,
    events,
    duration: (Math.ceil(ticks / 4) * 1000) / FPS,
  }
}
const axes = [
  ['x', 'vx', W],
  ['y', 'vy', H],
]
export function score(r, i, { balls, first, sunk, rails }, call) {
  const side = r.sides[i],
    onEight = cleared(r.balls, side),
    opening = !r.count
  const eight = sunk.find((b) => b.n === 8),
    pots = sunk.filter((b) => group(b.n))
  const foul = sunk.some((b) => !b.n)
    ? 'Scratch'
    : !first
      ? 'No contact'
      : (onEight ? first !== 8 : side ? group(first) !== side : first === 8)
        ? 'Wrong ball first'
        : !sunk.length &&
            (opening ? [...rails].filter(Boolean).length < 4 : !rails.size)
          ? opening
            ? 'Soft break'
            : 'No rail after contact'
          : ''
  r.count++
  r.balls = balls
  if (eight && !opening) {
    const reason =
      foul || (!onEight ? 'Early 8' : call !== eight.hole ? 'Wrong pocket' : '')
    return finish(r, [reason ? 1 - i : i], reason || '8 in the called pocket')
  }
  if (eight) balls[8] = spot(balls, 8)
  r.hand = !!foul
  if (foul) {
    balls[0] = spot(balls, 0)
    r.turn = 1 - i
    r.message = foul + ' · Ball in hand'
    return
  }
  if (!side && !opening && pots.length) {
    r.sides[i] = group(pots[0].n)
    r.sides[1 - i] = r.sides[i] === 'Solids' ? 'Stripes' : 'Solids'
  }
  const keep = opening
    ? sunk.length > 0
    : pots.some((b) => group(b.n) === r.sides[i])
  r.turn = keep ? i : 1 - i
  r.message = eight
    ? '8 re-spotted'
    : pots.length
      ? 'Potted ' +
        pots.map((b) => b.n).join(', ') +
        (keep ? ' · Shoot again' : '')
      : 'Turn passed'
}
export function pool(r, i, a, now = Date.now()) {
  check(
    !r.done && i === r.turn && a.op === 'shoot' && a.value,
    'Wait for your turn.',
  )
  check(
    !r.shot || now >= r.shot.at + r.shot.duration,
    'Balls are still moving.',
  )
  check(!r.deadline || now < r.deadline, 'Shot clock expired.')
  const { angle, power, x, y, call, spin = { x: 0, y: 0 } } = a.value
  check(
    spin &&
      Number.isFinite(spin.x) &&
      Number.isFinite(spin.y) &&
      Math.hypot(spin.x, spin.y) <= 1.000001,
    'Invalid spin.',
  )
  check(
    Number.isFinite(angle) &&
      Math.abs(angle) <= Math.PI * 2 &&
      Number.isFinite(power) &&
      power >= 1 &&
      power <= 100,
  )
  if (cleared(r.balls, r.sides[i]))
    check(
      Number.isInteger(call) && call >= 0 && call < 6,
      'Call a pocket first.',
    )
  if (r.hand) {
    check(free(r.balls, x, y), 'Choose a clear spot for the cue ball.')
    r.balls[0] = { n: 0, x, y }
  }
  const result = simulate(r.balls, angle, power, undefined, spin)
  r.shot = {
    at: now,
    spin: { x: spin.x, y: spin.y },
    angle,
    power,
    start: r.balls,
    duration: result.duration + STROKE,
    by: i,
    sides: [...r.sides],
  }
  score(r, i, result, call)
  r.seconds ??= 60
  if (!r.done) r.deadline = now + r.shot.duration + r.seconds * 1000
}
