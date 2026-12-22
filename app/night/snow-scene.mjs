import { T, stage, material, box, label } from './sport-scene.mjs'
import { ground, trail, obstacle, hash, snowLength } from './snow.mjs'
import {
  fbm,
  skyDome,
  loadMaterials,
  mountainRange,
  powderMaterial,
} from './snow-art.mjs'
import { forest } from './snow-forest.mjs'
import { snowSurface } from './snow-surface.mjs'
import { riderAssets, makeRider } from './snow-rider.mjs'
import { snowEffects } from './snow-effects.mjs'
import { snowRocks } from './snow-rocks.mjs'
import { snowCamera } from './snow-camera.mjs'
const colors = [
  '#ed652d',
  '#2ca9b7',
  '#ba526d',
  '#daa935',
  '#685ab4',
  '#4f9866',
]
function body(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
export function snowScene(canvas, names, seat, seed = 42) {
  const s = stage(canvas, '#c4d6e3', 1900),
    { scene, camera, renderer, sun } = s
  renderer.setPixelRatio(
    Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.6),
  )
  renderer.toneMappingExposure = 0.98
  renderer.shadowMap.type = T.PCFShadowMap
  scene.fog = new T.Fog('#c6dcea', 280, 4600)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const windTime = { value: 0 },
    assets = loadMaterials(renderer)
  camera.far = 6200
  camera.fov = 58
  camera.updateProjectionMatrix()
  const hemi = scene.children.find((x) => x.isHemisphereLight)
  hemi.color.set('#b9d9ff')
  hemi.groundColor.set('#d1dce6')
  hemi.intensity = 0.7
  sun.color.set('#fff0d7')
  sun.intensity = 2.9
  sun.position.set(-48, 48, -58)
  sun.shadow.mapSize.set(
    innerWidth < 700 ? 1024 : 2048,
    innerWidth < 700 ? 1024 : 2048,
  )
  sun.shadow.normalBias = 0.035
  sun.shadow.camera.far = 220
  sun.shadow.camera.left = -60
  sun.shadow.camera.right = 60
  sun.shadow.camera.top = 50
  sun.shadow.camera.bottom = -85
  const target = new T.Object3D()
  target.position.set(0, -8, -20)
  scene.add(target)
  sun.target = target
  const sky = skyDome(scene, renderer),
    mountains = mountainRange(assets.mountain)
  scene.add(mountains)
  const { snow } = assets
  const surface = snowSurface(snow)
  const world = new T.Group()
  scene.add(world)
  const visualGround = (x, d) => ground(Math.max(-14, Math.min(14, x)), d)
  const ridgeHeight = (x, d) =>
    Math.max(0, Math.abs(x) - 13) *
      (0.16 + Math.max(0, fbm(x * 0.05, d * 0.03)) * 0.35) +
    fbm(x * 0.08, d * 0.05) *
      Math.min(1, Math.max(0, Math.abs(x) - 12) / 15) *
      5
  const chunks = []
  for (let at = -200; at < 4200; at += 200) {
    const geo = new T.PlaneGeometry(900, 200, 128, 64)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position,
      uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / 450,
        x = u * 25 + u * Math.abs(u) * 425,
        d = at + 100 - pos.getZ(i)
      pos.setXYZ(i, x + trail(d), visualGround(x, d) + ridgeHeight(x, d), -d)
      uv.setXY(i, (x + trail(d)) / 2, d / 2)
    }
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, snow)
    mesh.receiveShadow = true
    world.add(mesh)
    chunks.push({ at, mesh })
  }
  const trees = 280,
    woods = forest(scene, trees, windTime),
    stones = snowRocks(scene, 20),
    obs = stones.roots
  const ramps = []
  for (let i = 0; i < 3; i++) {
    const g = new T.Group()
    scene.add(g)
    const rampGeo = new T.PlaneGeometry(25, 5, 16, 16)
    rampGeo.rotateX(-Math.PI / 2)
    const rp = rampGeo.attributes.position
    for (let j = 0; j < rp.count; j++) {
      const z = rp.getZ(j)
      rp.setY(j, 0.04 + Math.pow((2.5 - z) / 5, 2) * 0.65)
    }
    rampGeo.computeVertexNormals()
    body(g, rampGeo, assets.snow.clone(), 0, 0, 2.5)
    for (const x of [-12, 12]) {
      const pole = box(g, x, 0.9, 0, 0.05, 1.8, 0.05, material('#df6734'))
      body(
        g,
        new T.PlaneGeometry(0.6, 0.35),
        material('#ec6c36'),
        x + 0.3,
        1.5,
        0,
      )
    }
    ramps.push(g)
  }
  const finish = new T.Group()
  scene.add(finish)
  for (const x of [-12, 12])
    box(finish, x, 3, 0, 0.18, 6, 0.18, material('#e66337'))
  box(finish, 0, 5.7, 0, 24, 0.85, 0.12, material('#183a4d'))
  label(finish, 'SUMMIT RUN  /  FINISH', 0, 5.7, 0.1, 20, '#fff')
  const riderAsset = riderAssets()
  const riders = names.map((n, i) => {
    const r = makeRider(riderAsset, colors[i % 6])
    scene.add(r.root)
    if (i !== seat) label(r.root, n, 0, 2.5, 0, 2.7)
    return r
  })
  if (!riders.length) {
    riders.push(makeRider(riderAsset, colors[0]))
    scene.add(riders[0].root)
  }
  const particleCount = 720,
    positions = new Float32Array(particleCount * 3),
    particles = Array.from({ length: particleCount }, () => ({ life: 0 })),
    life = new Float32Array(particleCount),
    pg = new T.BufferGeometry()
  pg.setAttribute('position', new T.BufferAttribute(positions, 3))
  pg.setAttribute('life', new T.BufferAttribute(life, 1))
  pg.setAttribute(
    'grain',
    new T.BufferAttribute(
      Float32Array.from({ length: particleCount }, (_, i) => hash(i * 19)),
      1,
    ),
  )
  const flakes = new T.Points(pg, powderMaterial())
  flakes.frustumCulled = false
  scene.add(flakes)
  const effects = snowEffects(renderer, scene, camera, reduceMotion)
  let preference = 'auto',
    quality = innerWidth < 700 ? 'balanced' : 'high',
    frameTotal = 0,
    frameSamples = 0,
    slowWindows = 0
  function applyQuality(next) {
    quality = next
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio || 1,
        next === 'high' ? 1.6 : next === 'balanced' ? 1.15 : 0.85,
      ),
    )
    renderer.shadowMap.enabled = next !== 'low'
    const shadowSize = next === 'high' ? 2048 : 1024
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.mapSize.set(shadowSize, shadowSize)
    }
    woods.setQuality(next)
    effects.setQuality(next)
    canvas.dataset.quality = next
  }
  function setQuality(next) {
    preference = ['auto', 'high', 'balanced', 'low'].includes(next)
      ? next
      : 'auto'
    frameTotal = frameSamples = slowWindows = 0
    applyQuality(
      preference === 'auto'
        ? innerWidth < 700
          ? 'balanced'
          : 'high'
        : preference,
    )
  }
  applyQuality(quality)
  let sprayCredit = 0
  let prevTime = 0,
    particleIndex = 0,
    cameraState = {},
    smoothRider = { x: 0, d: 0, y: 0, steer: 0, v: 0 },
    lastHit = 0,
    kick = 0,
    previousAir = false,
    landingKick = 0
  function draw(c, r, age, time = performance.now()) {
    const elapsed = time - prevTime
    if (
      preference === 'auto' &&
      prevTime &&
      elapsed < 1000 &&
      !document.hidden
    ) {
      frameTotal += elapsed
      frameSamples++
      if (frameTotal >= 2500 && frameSamples >= 20) {
        const target = innerWidth < 700 ? 33.3 : 16.7
        slowWindows =
          frameTotal / frameSamples > target * 1.35 ? slowWindows + 1 : 0
        if (slowWindows >= 2 && quality !== 'low') {
          applyQuality(quality === 'high' ? 'balanced' : 'low')
          slowWindows = 0
        }
        frameTotal = frameSamples = 0
      }
    }
    const dt = Math.max(0.001, Math.min(0.05, elapsed / 1000 || 0.016))
    prevTime = time
    surface.update([c, ...r.cars.filter((_, i) => i !== seat)], time)
    windTime.value = time / 1000
    sky.update(time / 1000)
    // Interpolate the fixed physics ticks so the rider and the scenery move at display refresh rate.
    const alpha = 1 - Math.exp(-dt * 22)
    if (!smoothRider.started || Math.abs(c.d - smoothRider.d) > 8) {
      for (const key of ['x', 'd', 'y', 'steer', 'v']) smoothRider[key] = c[key]
      smoothRider.started = true
    } else
      for (const key of ['x', 'd', 'y', 'steer', 'v'])
        smoothRider[key] += (c[key] - smoothRider[key]) * alpha
    c = { ...c, ...smoothRider, t: c.t, hit: c.hit, spin: c.spin }
    if (c.hit > lastHit) kick = 0.14
    lastHit = c.hit
    kick *= Math.exp(-dt * 8)
    if (previousAir && c.y < 0.03) {
      landingKick = 0.12
      sprayCredit += 95
    }
    previousAir = c.y > 0.03
    landingKick *= Math.exp(-dt * 10)
    const by = ground(0, c.d),
      tx = trail(c.d)
    world.position.set(-tx, -by, c.d)
    for (const chunk of chunks)
      chunk.mesh.visible = chunk.at < c.d + 3200 && chunk.at + 200 > c.d - 90
    const place = (x, d) => [
      x + trail(d) - tx,
      visualGround(x, d) - by,
      c.d - d,
    ]
    let count = 0
    function tree(x, d, scale) {
      if (count >= trees) return
      const [px, py, pz] = place(x, d),
        bank = ridgeHeight(x, d)
      woods.set(count, px, py + bank, pz, scale, hash(d) * 6.28)
      count++
    }
    const forestStart = Math.floor((c.d - 50) / 7)
    for (let i = 0; i < 250; i++) {
      const k = forestStart + Math.floor(i / 4),
        at = k * 7 + hash(k + (i % 4)) * 5,
        side = i % 2 ? 1 : -1,
        x =
          side *
          (14.8 + hash(k * 9 + (i % 4)) * (at > 550 && at < 1250 ? 24 : 55))
      tree(x, at, 0.75 + hash(k * 11 + (i % 4)) * 1.3)
    }
    const start = Math.max(0, Math.floor((c.d - 60) / 38))
    let rocks = 0
    for (let j = 0; j < 15; j++) {
      const o = obstacle(start + j, seed)
      if (o.d > snowLength) continue
      if (o.rock) {
        const ob = obs[rocks++]
        ob.root.position.set(...place(o.x, o.d))
        ob.root.rotation.y = hash(start + j) * 6.28
      } else tree(o.x, o.d, 1.1)
    }
    obs.forEach((o, i) => (o.root.visible = i < rocks))
    woods.update(count)
    for (let i = 0; i < ramps.length; i++) {
      const k = Math.max(0, Math.floor((c.d - 150) / 220)) + i,
        at = 150 + k * 220
      ramps[i].position.set(...place(0, at))
      ramps[i].visible = at < 1700
    }
    finish.position.set(...place(0, snowLength))
    riders.forEach((model, i) => {
      const p = i === seat || r.preview ? c : r.cars[i]
      if (!p) return
      model.root.visible =
        Math.abs(p.d - c.d) < 220 &&
        (i === seat || p.d > c.d - 1 || Math.abs(p.x - c.x) > 4)
      const targetPosition = new T.Vector3(...place(p.x, p.d))
      targetPosition.y += p.y
      if (i === seat || r.preview || !model.started)
        model.root.position.copy(targetPosition)
      else model.root.position.lerp(targetPosition, 1 - Math.exp(-dt * 8))
      model.started = true
      model.draw(p, time, dt)
    })
    if (c.v > 3 && (c.y < 0.15 || landingKick > 0.04)) {
      sprayCredit += dt * (Math.abs(c.steer) > 0.25 ? 340 : 85)
      for (let n = 0; n < Math.min(40, Math.floor(sprayCredit)); n++) {
        const p = particles[particleIndex++ % particleCount]
        Object.assign(p, {
          life: 0.7 + Math.random() * 0.6,
          x: c.x + tx + (Math.random() - 0.5) * 0.35,
          y: ground(c.x, c.d) + 0.15,
          d: c.d,
          vx:
            -c.steer * (3 + Math.random() * 5) +
            (Math.random() - 0.5) * (landingKick > 0.04 ? 9 : 1.5),
          vz: 1 + Math.random() * 3,
          vy: 1 + Math.random() * 2,
        })
      }
    }
    sprayCredit -= Math.floor(sprayCredit)
    particles.forEach((p, i) => {
      life[i] = Math.max(0, p.life)
      if (p.life > 0) {
        p.life -= dt
        p.x += p.vx * dt
        p.d -= p.vz * dt
        p.vx *= Math.exp(-dt * 1.6)
        p.y += p.vy * dt
        p.vy -= 4 * dt
        positions[i * 3] = p.x - tx
        positions[i * 3 + 1] = p.y - by
        positions[i * 3 + 2] = c.d - p.d
      } else positions[i * 3 + 1] = -1000
    })
    pg.attributes.position.needsUpdate = true
    pg.attributes.life.needsUpdate = true
    const intro = age < 0 || r.preview
    const heightAt = (wx, wz) => {
      const d = -wz,
        x = wx - trail(d)
      return visualGround(x, d) + ridgeHeight(x, d)
    }
    const pose = snowCamera(cameraState, c, dt, heightAt, intro)
    camera.position.set(
      pose.position[0] - tx,
      pose.position[1] - by,
      pose.position[2] + c.d,
    )
    camera.lookAt(pose.look[0] - tx, pose.look[1] - by, pose.look[2] + c.d)
    if (!reduceMotion)
      camera.rotation.z +=
        c.steer * 0.025 + (kick + landingKick * 0.25) * Math.sin(time * 0.04)
    camera.fov = (innerWidth < 650 ? 61 : 57) + c.v * 0.08
    camera.updateProjectionMatrix()
    effects.render(c, time)
  }
  return {
    draw,
    setQuality,
    ready: Promise.all([
      assets.ready,
      sky.ready,
      woods.ready,
      stones.ready,
      ...riders.map((r) => r.ready),
    ]),
    dispose() {
      riders.forEach((r) => r.dispose())
      effects.dispose()
      stones.dispose()
      woods.dispose()
      sky.dispose()
      surface.dispose()
      s.dispose()
      assets.dispose()
      riderAsset.dispose()
    },
    renderer,
  }
}
