import { T, stage, material, box, label } from './sport-scene.mjs'
import { pinXY, pathX, bowlDuration, bowlRoll } from './sports.mjs'
export function bowlScene(canvas) {
  const s = stage(canvas, '#111321', 100),
    { scene, camera, renderer, sun } = s
  sun.intensity = 1.8
  const woodCanvas = document.createElement('canvas')
  woodCanvas.width = 512
  woodCanvas.height = 1024
  const ctx = woodCanvas.getContext('2d')
  for (let i = 0; i < 32; i++) {
    ctx.fillStyle = ['#bd955f', '#c29b64', '#c7a16d', '#b99460'][i % 4]
    ctx.fillRect(i * 16, 0, 16, 1024)
    ctx.fillStyle = '#634a2726'
    ctx.fillRect(i * 16, 0, 1, 1024)
    for (let j = 0; j < 8; j++) {
      ctx.fillStyle = '#76512620'
      ctx.fillRect(i * 16 + 3 + (j % 6), 70 * j + i * 13, 0.6, 210)
      ctx.fillRect(i * 16, (i * 173 + j * 290) % 1024, 16, 1)
    }
  }
  const texture = new T.CanvasTexture(woodCanvas)
  texture.colorSpace = T.SRGBColorSpace
  const wood = new T.MeshStandardMaterial({
    map: texture,
    roughness: 0.25,
    metalness: 0.12,
  })
  box(scene, 0, -0.35, -10, 45, 0.4, 50, material('#171b2b'))
  const pinMat = material('#f5f3eb', 0.2),
    red = material('#b62c43', 0.3)
  const profile = [
    [0, 0],
    [0.17, 0],
    [0.24, 0.12],
    [0.27, 0.3],
    [0.25, 0.46],
    [0.17, 0.64],
    [0.1, 0.86],
    [0.105, 0.99],
    [0.16, 1.08],
    [0.17, 1.19],
    [0.13, 1.29],
    [0, 1.33],
  ].map(([x, y]) => new T.Vector2(x, y))
  const geo = new T.LatheGeometry(profile, 24)
  function pin(parent, x, z) {
    const g = new T.Group()
    g.position.set(x, 0, z)
    parent.add(g)
    const body = new T.Mesh(geo, pinMat)
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)
    for (const y of [0.88, 0.98]) {
      const stripe = new T.Mesh(
        new T.CylinderGeometry(0.106, 0.106, 0.045, 24),
        red,
      )
      stripe.position.y = y
      g.add(stripe)
    }
    return g
  }
  for (let l = -2; l <= 2; l++) {
    const offset = l * 5
    box(scene, offset, -0.08, -10, 3.5, 0.16, 24, wood)
    for (const x of [-2, 2]) {
      box(
        scene,
        offset + x,
        -0.13,
        -10,
        0.44,
        0.12,
        24,
        material('#202632', 0.2, 0.7),
      )
      box(
        scene,
        offset + x * 1.16,
        0.08,
        -10,
        0.13,
        0.26,
        24,
        material('#554b40'),
      )
    }
    box(scene, offset, 0.015, 0.65, 3.5, 0.025, 0.08, material('#181c29'))
    label(
      scene,
      String(l + 3).padStart(2, '0'),
      offset,
      2.7,
      -22.5,
      1.3,
      '#9bddff',
    )
    if (l)
      for (let n = 0; n < 10; n++) {
        const [x, z] = pinXY(n)
        pin(scene, offset + x * 1.75, -z * 22)
      }
    for (let j = -3; j <= 3; j++) {
      const arrow = new T.Mesh(
        new T.ConeGeometry(0.07, 0.2, 3),
        material('#543e27'),
      )
      arrow.rotation.x = -Math.PI / 2
      arrow.position.set(offset + j * 0.38, 0.018, -6 + Math.abs(j) * 0.25)
      scene.add(arrow)
    }
  }
  box(scene, 0, 3, -23.5, 30, 6, 0.4, material('#1b2432'))
  for (const y of [1.8, 4.7])
    box(
      scene,
      0,
      y,
      -23.2,
      30,
      0.05,
      0.1,
      new T.MeshBasicMaterial({ color: y < 2 ? '#5cdbed' : '#c182ff' }),
    )
  label(scene, 'CHAI LANES', 0, 3.8, -23, 8)
  for (let j = 0; j < 6; j++) {
    box(
      scene,
      0,
      6,
      -j * 5,
      26,
      0.08,
      0.12,
      new T.MeshBasicMaterial({ color: '#c9e9ff' }),
    )
    const light = new T.PointLight(j % 2 ? '#9ecaff' : '#ffe5b7', 22, 12, 2)
    light.position.set(0, 4, -j * 4)
    scene.add(light)
  }
  const pins = Array.from({ length: 10 }, (_, n) => {
    const [x, z] = pinXY(n)
    return pin(scene, x * 1.75, -z * 22)
  })
  const ball = new T.Group()
  scene.add(ball)
  const sphere = new T.Mesh(
    new T.SphereGeometry(0.34, 32, 24),
    material('#4d43ba', 0.16, 0.55),
  )
  sphere.castShadow = true
  ball.add(sphere)
  for (const [x, y] of [
    [-0.09, 0.17],
    [0.09, 0.17],
    [0, -0.04],
  ]) {
    const hole = new T.Mesh(
      new T.SphereGeometry(0.045, 12, 8),
      material('#050814', 0.9),
    )
    hole.position.set(x, y, Math.sqrt(0.34 ** 2 - x * x - y * y) * 0.98)
    ball.add(hole)
  }
  const curveGeo = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 65 }, () => new T.Vector3()),
  )
  const curve = new T.Line(
    curveGeo,
    new T.LineDashedMaterial({
      color: '#74e6ff',
      dashSize: 0.18,
      gapSize: 0.19,
      transparent: true,
      opacity: 0.8,
    }),
  )
  scene.add(curve)
  let shotNo = -1,
    started = 0,
    lastReplay = 0,
    replayView = false
  return {
    dispose: s.dispose,
    draw(r, v, active, replay, now) {
      const shot = r.throw
      if (shot && (shot.no !== shotNo || replay !== lastReplay)) {
        replayView = shot.no === shotNo && replay !== lastReplay
        shotNo = shot.no
        lastReplay = replay
        started =
          now -
          (active ? Math.max(0, bowlDuration - r.wait) : replayView ? 0 : 5000)
      }
      const elapsed = now - started,
        flying = shot && elapsed < bowlDuration,
        z = flying ? Math.min(1.1, elapsed / bowlRoll) : 0,
        settings = flying ? shot : v
      let gutter = 0
      const positionAt = (t) => {
        const x = pathX(settings, t)
        if (Math.abs(x) > 1) gutter = Math.sign(x)
        return gutter ? gutter * 1.13 : x
      }
      const coords = curveGeo.attributes.position
      for (let j = 0; j < 65; j++) {
        const t = j / 64
        coords.setXYZ(j, positionAt(t) * 1.75, 0.04, -t * 22)
      }
      coords.needsUpdate = true
      curve.computeLineDistances()
      curve.visible = !flying && active === false && !r.done
      gutter = 0
      let bx = 0
      for (let j = 0; j <= Math.ceil(z * 100); j++)
        bx = positionAt(Math.min(z, j / 100))
      if (!flying) bx = pathX(settings, 0)
      ball.position.set(bx * 1.75, gutter ? 0.19 : 0.35, -z * 22)
      ball.rotation.set(-z * 58, settings.hook * z * 10, 0)
      ball.visible = !flying || z < 1.07
      pins.forEach((p, n) => {
        const [x, pz] = pinXY(n),
          hit = flying && shot.hit.includes(n),
          impact = pz * bowlRoll,
          t = hit ? Math.max(0, (elapsed - impact) / 750) : 0
        p.visible = (flying ? shot.pins : r.pins).includes(n)
        p.position.set(x * 1.75, 0, -pz * 22)
        p.rotation.set(0, 0, 0)
        if (t > 0) {
          const dir = Math.sign(x - pathX(shot, pz)) || (n % 2 ? 1 : -1)
          p.rotation.x = -Math.min(Math.PI * 0.5, t * 2)
          p.rotation.z = dir * Math.min(0.75, t)
          p.position.x += dir * Math.min(1, t * 0.7)
          p.position.z -= Math.min(2, t * 1.1)
          p.position.y = Math.sin(Math.min(1, t) * Math.PI) * 0.18
        }
      })
      const follow = flying ? Math.min(1, elapsed / 2000) : 0
      const desired = new T.Vector3(
        replayView && flying ? 3.4 : 0,
        5.7 - follow * 2.1,
        9 - follow * 17,
      )
      camera.position.lerp(desired, 0.055)
      camera.lookAt(0, 0.2, -12 - follow * 7)
      camera.fov = canvas.clientWidth < canvas.clientHeight ? 51 : 43
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      return flying
    },
  }
}
