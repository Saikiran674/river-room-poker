import { ground, trail } from './snow.mjs'

// Camera state stays in course coordinates, independent of the renderer's floating origin.
export function snowCamera(state, rider, dt, heightAt, intro = false) {
  const { x, d, y, v, steer } = rider
  const riderX = x + trail(d),
    riderZ = -d
  const anchor = [riderX, ground(x, d), riderZ]
  const air = Math.max(0, y)
  const back =
    (intro ? 11 : 9.5) + Math.min(v * 0.025, 0.8) + Math.min(air * 0.3, 2)
  const want = [
    riderX + (intro ? 5 : -steer * 1.1),
    ground(x, d) + (intro ? 7 : 5.2) + air * 0.85,
    riderZ + back,
  ]
  const ahead = intro ? 0 : 6
  const aimX = x + trail(d + ahead) + (intro ? 0 : steer * 1.2)
  const aim = [
    aimX,
    heightAt(aimX, riderZ - ahead) + 1.2 + air * 0.7,
    riderZ - ahead,
  ]
  const clearance = (p) =>
    Math.max(
      ...[
        [0, 0],
        [-0.8, 0],
        [0.8, 0],
        [0, -0.8],
        [0, 0.8],
      ].map(([dx, dz]) => heightAt(p[0] + dx, p[2] + dz)),
    ) + 2.5
  want[1] = Math.max(want[1], clearance(want))
  const snap = !state.position || Math.abs(d - state.d) > 80
  if (snap) {
    state.position = [...want]
    state.look = [...aim]
  } else {
    // Follow course travel immediately; damp framing changes, not forward progress.
    for (let i = 0; i < 3; i++) {
      const travel = anchor[i] - state.anchor[i]
      state.position[i] += travel
      state.look[i] += travel
    }
    const k =
      1 - Math.exp(-Math.max(0, Math.min(0.1, dt)) * (air > 0.1 ? 4 : 6))
    const kLook = 1 - Math.exp(-Math.max(0, Math.min(0.1, dt)) * 8)
    for (let i = 0; i < 3; i++) {
      state.position[i] += (want[i] - state.position[i]) * k
      state.look[i] += (aim[i] - state.look[i]) * kLook
    }
  }
  state.anchor = anchor
  state.d = d
  // Safety is applied after damping too: smoothing must never pull the lens into the slope.
  state.position[1] = Math.max(state.position[1], clearance(state.position))
  state.look[1] = Math.max(
    state.look[1],
    heightAt(state.look[0], state.look[2]) + 1,
  )
  // Keep intervening ridges out of the view line, not just the camera's own location.
  for (const t of [0.2, 0.4, 0.6, 0.8, 0.9]) {
    const px = state.position[0] * (1 - t) + state.look[0] * t
    const pz = state.position[2] * (1 - t) + state.look[2] * t
    const floor = heightAt(px, pz) + 0.45
    state.position[1] = Math.max(
      state.position[1],
      (floor - state.look[1] * t) / (1 - t),
    )
  }
  return state
}
