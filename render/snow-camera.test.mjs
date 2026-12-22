import assert from 'node:assert/strict'
import { snowCamera } from '../app/night/snow-camera.mjs'
import { ground, trail } from '../app/night/snow.mjs'
import { fbm } from '../app/night/snow-art.mjs'
const heightAt = (wx, wz) => {
  const d = -wz,
    x = wx - trail(d)
  return (
    ground(Math.max(-14, Math.min(14, x)), d) +
    Math.max(0, Math.abs(x) - 13) *
      (0.16 + Math.max(0, fbm(x * 0.05, d * 0.03)) * 0.35) +
    fbm(x * 0.08, d * 0.05) *
      Math.min(1, Math.max(0, Math.abs(x) - 12) / 15) *
      5
  )
}
for (const x of [-14, -10, 0, 10, 14]) {
  const state = {}
  for (let d = 0; d <= 1800; d += 2) {
    const c = {
      x,
      d,
      y: Math.max(0, Math.sin(d * 0.035) * 4),
      v: 31,
      steer: Math.sin(d * 0.08),
    }
    const p = snowCamera(state, c, d % 50 === 0 ? 0.1 : 1 / 60, heightAt)
    assert(p.position.every(Number.isFinite))
    assert(
      Math.abs(p.position[2] + d) < 21,
      'Camera follows the rider even with sparse frames',
    )
    assert(
      p.position[1] >= heightAt(p.position[0], p.position[2]) + 2.49,
      'Lens stays above snow after smoothing',
    )
    for (const t of [0.2, 0.4, 0.6, 0.8, 0.9]) {
      const pt = p.position.map((v, i) => v * (1 - t) + p.look[i] * t)
      assert(
        pt[1] >= heightAt(pt[0], pt[2]) + 0.44,
        'Ridge must not obstruct the camera view',
      )
    }
  }
}
const flat = () => 0,
  state = {}
let p = snowCamera(state, { x: 0, d: 0, y: 0, v: 0, steer: 0 }, 1 / 60, flat)
assert(
  p.position[1] >= 5 && p.position[1] < 7,
  'Chase view stays close, not overhead',
)
assert(p.position[2] < 12, 'Rider remains prominent in the frame')
p = snowCamera(
  state,
  { x: 14, d: 900, y: 3, v: 30, steer: 1 },
  1 / 60,
  heightAt,
)
assert(
  Math.abs(p.position[2] + 900) < 20,
  'Reconnect snaps camera to the current section',
)
console.log(
  'Snow camera: full-course edge/jump sweeps, terrain clearance, ridge visibility and reconnect passed',
)
