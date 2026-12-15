import { check, finish, random } from '../core.mjs'
export const field = [
  [-54, 46],
  [-28, 22],
  [0, 43],
  [35, 26],
  [64, 49],
  [-84, 26],
  [90, 24],
  [-116, 40],
  [120, 40],
]
export const radians = Math.PI / 180
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const range = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi
export const runup = 1390
// Metres from the contact plane. Slow the presentation clock during flight.
export function delivery(line, length, pace, spin) {
  const speed = pace / 3.6
  const bounce = (18 - length) / speed
  const impulse = 2.13 / bounce + 4.905 * bounce
  const after = speed * 0.82
  return {
    line,
    length,
    pace,
    spin,
    speed,
    bounce,
    after,
    impulse,
    contact: runup + 1800 * (bounce + length / after),
  }
}
export function position(d, elapsed) {
  const t = Math.max(0, (elapsed - runup) / 1800),
    u = t - d.bounce
  const z = u <= 0 ? 18 - d.speed * t : d.length - u * d.after
  const x =
    0.28 +
    ((d.line - 0.28) * (18 - z)) / 18 +
    d.spin * (u > 0 ? u * 1.4 : 0.08 * Math.sin((t / d.bounce) * Math.PI))
  const y =
    u <= 0
      ? 2.18 - (d.impulse - 9.81 * d.bounce) * t - 4.905 * t * t
      : 0.05 + 0.51 * d.impulse * u - 4.905 * u * u
  return [x, Math.max(0.045, y), z]
}
export function outcome(d, shot) {
  const [x, y] = position(d, d.contact)
  const [sx, sy] = position(d, d.contact + (1800 * 1.45) / d.after)
  const error = shot ? shot.time - d.contact : Infinity
  const timing = !shot
    ? 'Left'
    : Math.abs(error) < 60
      ? 'Middle'
      : error < 0
        ? 'Early'
        : 'Late'
  const miss =
    Math.abs(error) / (shot?.loft ? 220 : 285) +
    Math.max(0, Math.abs(x) - 0.29) * 0.85 +
    Math.max(0, y - 1) * 0.6
  const start = [x, y, 0]
  if (miss >= 1) {
    const out = Math.abs(sx) <= 0.15 && sy <= 0.75
    return {
      start,
      timing,
      wicket: out,
      runs: 0,
      label: out ? 'Bowled!' : 'Dot ball',
      end: [sx, sy, -1.45],
    }
  }
  const quality = 1 - miss
  const angle = clamp(shot.aim + error * 0.105, -99, 99)
  const theta = angle * radians
  const speed = (9 + quality * 22) * (shot.loft ? 1 : 0.93)
  const elevation = (shot.loft ? 38 : 6) * radians
  const vx = speed * Math.cos(elevation),
    vy = speed * Math.sin(elevation)
  const landing = (vx * (vy + Math.sqrt(vy * vy + 19.62 * y))) / 9.81
  const carry = landing + (vx * vx) / 16
  const rope = 63
  let stop = Math.min(rope, carry),
    caught = false,
    fielder = -1
  for (const [j, [az, dist]] of field.entries()) {
    const delta = (az - angle) * radians
    const along = dist * Math.cos(delta)
    const time = along / vx
    if (
      along <= 0 ||
      along > stop ||
      Math.abs(dist * Math.sin(delta)) > 1.15 + Math.max(0, time - 0.27) * 4
    )
      continue
    const height = y + vy * time - 4.905 * time * time
    if (height > 2.35) continue
    stop = along
    fielder = j
    caught = height > 0.04
  }
  const runs = caught
    ? 0
    : stop === rope
      ? landing >= rope
        ? 6
        : 4
      : stop > 44
        ? 3
        : stop > 25
          ? 2
          : stop > 9
            ? 1
            : 0
  return {
    start,
    timing,
    wicket: caught,
    runs,
    stop,
    fielder,
    theta,
    vx,
    vy,
    landing,
    label: caught
      ? 'Caught!'
      : ['Dot ball', 'Single', 'Two runs', 'Three runs', 'FOUR!', '', 'SIX!'][
          runs
        ],
  }
}
export function hitPath(result, f) {
  const [x, y] = result.start
  if (result.end)
    return result.end.map((v, j) => result.start[j] + (v - result.start[j]) * f)
  const { theta, stop, vx, vy, landing } = result
  const s = stop * f,
    t = s / vx
  const h =
    s < landing
      ? y + vy * t - 4.905 * t * t
      : 0.05 + Math.abs(Math.sin((s - landing) * 0.45)) * 0.42 * (1 - f)
  return [x + s * Math.sin(theta), Math.max(0.045, h), s * Math.cos(theta)]
}
export function cricketStart(r) {
  Object.assign(r, {
    turn: random(2),
    runs: [0, 0],
    wickets: [0, 0],
    balls: [0, 0],
    innings: 1,
    delivery: 0,
    history: [],
    phase: 'toss',
  })
  r.message = r.names[r.turn] + ' won the toss.'
}
function score(r, shot, now) {
  const b = r.bat,
    o = 1 - b,
    d = r.flight,
    result = outcome(d, shot)
  r.last = { ...result, shot, d, b, number: r.delivery, at: now }
  r.flight = null
  r.phase = 'bowl'
  r.turn = o
  r.runs[b] += result.runs
  r.balls[b]++
  if (result.wicket) r.wickets[b]++
  r.history.push({ b, symbol: result.wicket ? 'W' : result.runs })
  r.message = result.label + ' · ' + result.timing
  if (
    r.wickets[b] >= r.lives ||
    r.balls[b] >= 6 * r.overs ||
    (r.innings === 2 && r.runs[b] > r.runs[o])
  ) {
    if (r.innings === 1) {
      r.bat = o
      r.turn = b
      r.innings = 2
      r.message += ' · Change ends. Target ' + (r.runs[b] + 1)
    } else {
      const diff = r.runs[b] - r.runs[o]
      finish(
        r,
        diff === 0 ? [] : [diff > 0 ? b : o],
        r.message +
          (diff === 0
            ? ' · Match tied'
            : ' · ' +
              (diff > 0
                ? r.lives - r.wickets[b] + ' wicket(s) in hand'
                : -diff + ' run margin')),
      )
    }
  }
}
export function timeout(r, now = Date.now()) {
  if (r?.kind !== 'cricket' || !r.flight || now < r.flight.at + 7500)
    return false
  score(r, null, now)
  return true
}
export function cricket(r, i, a, now = Date.now()) {
  check(i === r.turn && a.ball === r.delivery)
  if (r.phase === 'toss') {
    check(['bat', 'bowl'].includes(a.op))
    r.bat = a.op === 'bat' ? i : 1 - i
    r.turn = 1 - r.bat
    r.phase = 'bowl'
    r.message = r.names[r.bat] + ' bats first.'
    return
  }
  if (r.phase === 'bowl') {
    check(
      a.op === 'deliver' &&
        (!r.last || now >= r.last.at + (r.last.stop ? 1500 : 560)),
      'Wait for the play to finish.',
    )
    const { line, length, pace, spin } = a.value || {}
    check(
      range(line, -0.46, 0.46) &&
        range(length, 0.65, 7.5) &&
        range(pace, 85, 150) &&
        [-1, 0, 1].includes(spin),
    )
    r.flight = { ...delivery(line, length, pace, spin), at: now }
    r.delivery++
    r.turn = r.bat
    r.phase = 'bat'
    r.message = 'Ball in play'
    return
  }
  check(r.flight)
  if (a.op === 'leaveBall') {
    check(now - r.flight.at >= r.flight.contact)
    score(r, null, now)
    return
  }
  check(a.op === 'swing')
  const { time, aim, loft } = a.value || {}
  check(
    range(time, 0, r.flight.contact + 450) &&
      time <= now - r.flight.at + 120 &&
      range(aim, -80, 80) &&
      typeof loft === 'boolean',
  )
  score(r, { time, aim, loft }, now)
}
