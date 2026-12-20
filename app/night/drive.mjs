// Fixed 50 ms steps, identical on the server and in the local prediction.
export const lengthM = 2200
export const bend = (d) => Math.sin(d / 92) * 0.58 + Math.sin(d / 47) * 0.42
export const gate = (k, seed) => ({
  d: k * 75 + 80,
  x: ((Math.floor(Math.abs(Math.sin(seed + k * 47)) * 8737) % 3) - 1) * 0.59,
  turbo: k % 3 === 0,
})
export const driver = () => ({ x: 0, v: 0, d: 0, t: 0, boost: 0, hit: 0, steer: 0, near: 0, passes: 0 })
export function step(c, key, seed) {
  if (c.d >= lengthM) return
  c.t++
  c.near = Math.max(0, (c.near || 0) - 1)
  c.hit = Math.max(0, c.hit - 1)
  c.boost = Math.max(0, c.boost - 1)
  const steer = (key & 3) - 1
  c.steer = (c.steer || 0) + (steer - (c.steer || 0)) * .28
  const off = Math.abs(c.x) > 1
  const top = key & 4 ? 17 : off ? 24 : c.boost ? 88 : 60
  c.v +=
    Math.min(top - c.v, top < c.v ? 0 : c.boost ? 3 : 1.1) *
    (top < c.v ? 0.16 : 1)
  c.x = Math.max(
    -1.22,
    Math.min(1.22, c.x + c.steer * 0.079 - bend(c.d) * 0.034 * (c.v / 60) ** 2),
  )
  const k = Math.max(0, Math.ceil((c.d - 80 + 0.00001) / 75)),
    o = gate(k, seed)
  c.d += c.v * 0.05
  if (c.d >= o.d && !o.turbo && Math.abs(o.x-c.x)>=.26 && Math.abs(o.x-c.x)<.43) {
    c.near=24; c.passes=(c.passes||0)+1
  }
  if (c.d >= o.d && Math.abs(o.x - c.x) < 0.26) {
    if (o.turbo) c.boost = 38
    else {
      c.v *= 0.33
      c.near = Math.max(0, (c.near || 0) - 1)
  c.hit = 11
      c.boost = 0
    }
  }
}
