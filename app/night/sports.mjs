export const bowlDuration = 4200
export const bowlRoll = 2700
export const links = {
  3: 22,
  8: 30,
  20: 41,
  28: 55,
  39: 58,
  50: 67,
  63: 81,
  72: 91,
  85: 97,
  17: 5,
  34: 13,
  47: 26,
  56: 38,
  62: 42,
  76: 54,
  89: 68,
  95: 74,
  99: 12,
}
export function scorecard(frames) {
  let sum = 0
  for (const [i, f] of frames.entries()) {
    const bonus = i === 9 ? 0 : f[0] === 10 ? 2 : f[0] + f[1] === 10 ? 1 : 0
    sum += [
      ...f,
      ...frames
        .slice(i + 1)
        .flat()
        .slice(0, bonus),
    ].reduce((a, b) => a + b, 0)
  }
  return sum
}
export const pinXY = (n) => {
  const row = Math.floor((Math.sqrt(1 + 8 * n) - 1) / 2)
  return [(n - (row * (row + 2)) / 2) * 0.47, 0.81 + row * 0.055]
}
export const pathX = (v, z) =>
  v.x * 0.84 +
  v.aim * z * 1.35 +
  v.hook * z * z * z * 0.85 * (1.4 - v.power / 180)
export function throwBall(pins, v) {
  const hit = [],
    impacts = []
  let gutter = false,
    energy = v.power / 100
  for (let step = 0; step <= 100; step++) {
    const z = step / 100,
      x = pathX(v, z)
    if (Math.abs(x) > 1) gutter = true
    for (const n of pins) {
      if (hit.includes(n)) continue
      const [a, b] = pinXY(n)
      if (Math.abs(b - z) > 0.009) continue
      const direct = !gutter && Math.abs(a - x) < 0.31 && energy > 0.13
      const p = impacts.find(
        (o) =>
          o.power > 0.24 &&
          b > o.b &&
          b - o.b < 0.06 &&
          Math.abs(a - o.x - o.dx) < 0.13,
      )
      if (direct || p) {
        const dx = direct
          ? (a - x) * 1.05 + v.hook * 0.12
          : p.dx * 0.54 + (a - p.x) * 0.48
        impacts.push({ b, x: a, dx, power: direct ? energy : p.power * 0.7 })
        hit.push(n)
        if (direct) energy *= 0.68
      }
    }
  }
  return hit
}
