import { T, stage, material, box, label } from './sport-scene.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ground, trail, obstacle, hash, snowLength } from './snow.mjs'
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
function capsule(parent, x, y, z, r, len, mat) {
  return body(parent, new T.CapsuleGeometry(r, len, 5, 10), mat, x, y, z)
}
function mergeStatic(group) {
  const byMaterial = new Map()
  for (const mesh of [...group.children].filter((x) => x.isMesh)) {
    mesh.updateMatrix()
    const geometry = (
      mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
    ).applyMatrix4(mesh.matrix)
    const list = byMaterial.get(mesh.material) || []
    list.push(geometry)
    byMaterial.set(mesh.material, list)
    mesh.geometry.dispose()
    group.remove(mesh)
  }
  for (const [mat, parts] of byMaterial) {
    const geo = mergeGeometries(parts)
    parts.forEach((g) => g.dispose())
    if (geo) body(group, geo, mat)
  }
}
function makeRider(color) {
  const root = new T.Group(),
    tilt = new T.Group(),
    pose = new T.Group()
  root.add(tilt)
  tilt.add(pose)
  const orange = material(color, 0.86),
    dark = material('#253346', 0.9),
    glove = material('#17222e'),
    white = material('#e4e9e9', 0.3),
    visor = material('#202c3d', 0.15, 0.65),
    boot = material('#151d28'),
    strap = material('#73796c'),
    boardMat = material('#db522d', 0.3)
  const shape = new T.Shape()
  shape.moveTo(-0.9, -0.16)
  shape.quadraticCurveTo(-1.14, 0, -0.9, 0.16)
  shape.lineTo(0.9, 0.16)
  shape.quadraticCurveTo(1.14, 0, 0.9, -0.16)
  shape.closePath()
  const board = body(
    pose,
    new T.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 2,
      steps: 1,
    }),
    boardMat,
    0,
    0.05,
    0,
  )
  board.rotation.x = -Math.PI / 2
  box(pose, 0, 0.1, 0, 1.1, 0.015, 0.12, dark)
  for (const x of [-0.4, 0.4]) {
    const b = box(pose, x, 0.21, 0, 0.25, 0.24, 0.33, boot)
    b.rotation.y = x > 0 ? 0.2 : -0.2
    box(pose, x, 0.22, -0.06, 0.28, 0.06, 0.35, strap)
  }
  const hips = new T.Group()
  hips.position.set(0, 0.78, 0.08)
  pose.add(hips)
  for (const side of [-1, 1]) {
    const thigh = capsule(hips, side * 0.24, -0.12, 0.03, 0.16, 0.31, dark)
    thigh.rotation.z = side * -0.42
    thigh.rotation.x = -0.6
    const calf = capsule(pose, side * 0.39, 0.45, 0.1, 0.13, 0.29, dark)
    calf.rotation.x = 0.48
  }
  capsule(hips, 0, 0.34, 0, 0.33, 0.35, orange)
  box(hips, 0, 0.4, -0.315, 0.025, 0.67, 0.02, glove)
  const backpack = body(
    hips,
    new RoundedBoxGeometry(0.46, 0.63, 0.22, 3, 0.075),
    dark,
    0,
    0.43,
    0.33,
  )
  for (const side of [-1, 1]) {
    box(hips, side * 0.19, 0.49, 0.46, 0.045, 0.5, 0.025, strap)
    box(hips, side * 0.22, 0.5, -0.29, 0.045, 0.5, 0.035, strap)
  }
  box(hips, 0, 0.34, 0.46, 0.35, 0.02, 0.04, strap)
  const head = new T.Group()
  head.position.set(0, 0.91, -0.04)
  hips.add(head)
  capsule(head, 0, 0, 0, 0.19, 0.07, white)
  body(
    head,
    new RoundedBoxGeometry(0.36, 0.12, 0.1, 3, 0.035),
    visor,
    0,
    0.02,
    -0.16,
  )
  box(head, 0, 0.03, 0.16, 0.35, 0.035, 0.025, glove)
  const arms = []
  for (const side of [-1, 1]) {
    const arm = new T.Group()
    arm.position.set(side * 0.33, 0.62, 0)
    hips.add(arm)
    arm.rotation.z = side * 0.7
    arm.rotation.x = side * 0.2
    capsule(arm, 0, -0.18, 0, 0.115, 0.29, orange)
    const fore = capsule(arm, 0, -0.42, -0.1, 0.1, 0.24, orange)
    fore.rotation.x = 0.6
    capsule(arm, 0, -0.58, -0.19, 0.095, 0.06, glove)
    arms.push(arm)
  }
  ;[pose, hips, head, ...arms].forEach(mergeStatic)
  return {
    root,
    draw(c, time) {
      const lean = c.steer || 0,
        air = c.y > 0
      root.rotation.y = -lean * 0.5 + (air ? c.spin : 0)
      tilt.rotation.z =
        -lean * 0.22 + (c.hit ? Math.sin(time * 0.025) * 0.16 : 0)
      tilt.rotation.x = c.hit ? -0.35 : air ? 0.12 : 0.04
      hips.rotation.x = air ? 0.38 : 0.14 + Math.abs(lean) * 0.15
      hips.position.y = 0.78 - (air ? 0.15 : Math.abs(lean) * 0.06)
      arms.forEach((a, i) => {
        a.rotation.z = (i ? 1 : -1) * (air ? 1.25 : 0.65) + lean * 0.3
        a.rotation.x = air ? -0.6 : (i ? 1 : -1) * 0.3
      })
      head.rotation.y = -lean * 0.3
    },
  }
}
function firCrown(radius, height) {
  const g = new T.ConeGeometry(radius, height, 24, 7),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      angle = Math.atan2(z, x)
    const irregular =
      0.88 +
      Math.sin(angle * 9) * 0.1 +
      Math.sin(angle * 17) * 0.06
    p.setXYZ(
      i,
      x * irregular,
      y + Math.sin(angle * 11) * 0.08 * (1 - y / height),
      z * irregular,
    )
  }
  g.computeVertexNormals()
  return g
}
function noise(x, z) {
  return (
    Math.sin(x * 0.12 + z * 0.07) * 0.5 +
    Math.sin(x * 0.29 - z * 0.11) * 0.25 +
    Math.sin(x * 0.67 + z * 0.33) * 0.15 +
    Math.sin(x * 1.3 - z * 0.7) * 0.1
  )
}
export function snowScene(canvas, names, seat, seed = 42) {
  const s = stage(canvas, '#c4d6e3', 420),
    { scene, camera, renderer, sun } = s
  renderer.setPixelRatio(
    Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.6),
  )
  renderer.toneMappingExposure = 1.05
  camera.far = 2200
  camera.fov = 58
  camera.updateProjectionMatrix()
  const hemi = scene.children.find((x) => x.isHemisphereLight)
  hemi.color.set('#d0e7ff')
  hemi.groundColor.set('#a3b2bd')
  hemi.intensity = 1.5
  sun.color.set('#ffe2b7')
  sun.intensity = 3
  sun.position.set(-50, 75, -90)
  sun.shadow.camera.far = 220
  sun.shadow.camera.top = 35
  sun.shadow.camera.bottom = -50
  const target = new T.Object3D()
  target.position.set(0, -8, -20)
  scene.add(target)
  sun.target = target
  // A distant sky dome and snowy ridge silhouette stay separate from the local slope fog.
  const sky = new T.Mesh(
    new T.SphereGeometry(1700, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {},
      vertexShader:
        'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 v; void main(){vec3 n=normalize(v);float h=smoothstep(-.08,.6,n.y);vec3 col=mix(vec3(.88,.88,.82),vec3(.32,.54,.72),h);float sun=max(0.,dot(n,normalize(vec3(-.65,.35,-1.))));col+=vec3(1.,.74,.4)*pow(sun,90.)*.7;col+=vec3(1.,.9,.7)*pow(sun,1500.);gl_FragColor=vec4(col,1.);}',
    }),
  )
  scene.add(sky)
  const mountainGeo = new T.PlaneGeometry(2400, 800, 240, 60)
  mountainGeo.rotateX(-Math.PI / 2)
  const mp = mountainGeo.attributes.position,
    mc = []
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i),
      z = mp.getZ(i),
      peak = Math.max(0, 1 - Math.abs(z) / 470)
    const ridge =
      Math.abs(Math.sin(x * 0.009)) +
      Math.abs(Math.sin(x * 0.021 + 1)) * 0.45 +
      Math.abs(Math.sin(x * 0.05)) * 0.13
    const y = peak * (100 + ridge * 210) + noise(x, z) * 30
    mp.setY(i, y)
    const snow =
      noise(x * 0.25, z * 0.25) + Math.sin(x * 0.08 + z * 0.12) * 0.3 > 0.15 ||
      y > 240
    const col = new T.Color(snow ? '#e5ebed' : '#728393')
    col.multiplyScalar(0.86 + hash(i) * 0.16)
    mc.push(col.r, col.g, col.b)
  }
  mountainGeo.setAttribute('color', new T.Float32BufferAttribute(mc, 3))
  mountainGeo.computeVertexNormals()
  const mountains = new T.Mesh(
    mountainGeo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      fog: false,
    }),
  )
  mountains.position.set(0, -90, -950)
  mountains.scale.y = 0.65
  scene.add(mountains)
  const snow = material('#e2ecf2', 0.93),
    rock = material('#657784', 0.96),
    bark = material('#4a5355'),
    pine = material('#2b4a53', 0.95)
  // Fine wind-ripple shading provides snow surface detail without a downloaded texture.
  snow.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 snowPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsnowPos=position;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 snowPos;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nfloat grain=sin(snowPos.x*19.+sin(snowPos.z*9.))*sin(snowPos.z*27.);float ripple=sin(snowPos.z*4.+snowPos.x*.8);diffuseColor.rgb*=.97+grain*.018+ripple*.025;',
      )
  }
  const world = new T.Group()
  scene.add(world)
  const terrainGeo = new T.PlaneGeometry(230, 680, 92, 170)
  terrainGeo.rotateX(-Math.PI / 2)
  const terrain = new T.Mesh(terrainGeo, snow)
  terrain.receiveShadow = true
  world.add(terrain)
  const tp = terrainGeo.attributes.position,
    originX = new Float32Array(tp.count),
    originZ = new Float32Array(tp.count)
  for (let i = 0; i < tp.count; i++) {
    originX[i] = tp.getX(i)
    originZ[i] = tp.getZ(i) - 280
  }
  let origin = -999
  const visualGround = (x, d) => ground(Math.max(-14, Math.min(14, x)), d)
  const ridgeHeight = (x, d) =>
    Math.max(0, Math.abs(x) - 13) * (0.1 + Math.max(0, noise(x, d)) * 0.1) +
    noise(x, d) * Math.min(1, Math.max(0, Math.abs(x) - 12) / 15) * 3
  function updateTerrain(d) {
    origin = Math.floor(d / 8) * 8
    for (let i = 0; i < tp.count; i++) {
      const x = originX[i],
        z = originZ[i],
        at = origin - z
      tp.setXYZ(
        i,
        x + trail(at) - trail(origin),
        visualGround(x, at) - ground(0, origin) + ridgeHeight(x, at),
        z,
      )
    }
    tp.needsUpdate = true
    terrainGeo.computeVertexNormals()
  }
  // Instanced fir trees: trunks, dark branches, and thick white crowns.
  const trees = 260,
    treeMeshes = []
  function instance(geo, mat) {
    const m = new T.InstancedMesh(geo, mat, trees)
    m.castShadow = true
    m.receiveShadow = true
    m.frustumCulled = false
    scene.add(m)
    treeMeshes.push(m)
    return m
  }
  instance(new T.CylinderGeometry(0.12, 0.24, 1.4, 5), bark)
  for (let layer = 0; layer < 3; layer++) {
    instance(firCrown(1.7 - layer * 0.36, 2.7 - layer * 0.4), pine)
    instance(firCrown(1.65 - layer * 0.36, 2.55 - layer * 0.4), snow)
  }
  const dummy = new T.Object3D(),
    obs = []
  for (let i = 0; i < 20; i++) {
    const root = new T.Group()
    scene.add(root)
    const stone = body(root, new T.DodecahedronGeometry(1.3, 1), rock)
    stone.scale.set(1.15, 0.7, 1)
    const cap = body(root, new T.DodecahedronGeometry(1.2, 1), snow, 0, 0.42, 0)
    cap.scale.set(1.1, 0.38, 0.96)
    obs.push({ root })
  }
  const ramps = []
  for (let i = 0; i < 3; i++) {
    const g = new T.Group()
    scene.add(g)
    const lip = body(g, new T.BoxGeometry(25, 0.25, 2), snow, 0, 0.1, 0)
    lip.rotation.x = -0.08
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
  const riders = names.map((n, i) => {
    const r = makeRider(colors[i % 6])
    scene.add(r.root)
    if (i !== seat) label(r.root, n, 0, 2.5, 0, 2.7)
    return r
  })
  if (!riders.length) {
    riders.push(makeRider(colors[0]))
    scene.add(riders[0].root)
  }
  const particleCount = 300,
    positions = new Float32Array(particleCount * 3),
    particles = Array.from({ length: particleCount }, () => ({ life: 0 })),
    pg = new T.BufferGeometry()
  pg.setAttribute('position', new T.BufferAttribute(positions, 3))
  const flakes = new T.Points(
    pg,
    new T.PointsMaterial({
      color: '#fff7e6',
      size: 0.075,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  )
  flakes.frustumCulled = false
  scene.add(flakes)
  const trackGeo = new T.BufferGeometry(),
    trackPos = new Float32Array(240 * 6 * 3)
  trackGeo.setAttribute('position', new T.BufferAttribute(trackPos, 3))
  const tracks = new T.Mesh(
    trackGeo,
    new T.MeshBasicMaterial({
      color: '#9eb5c5',
      transparent: true,
      opacity: 0.28,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  tracks.frustumCulled = false
  scene.add(tracks)
  const history = []
  let prevTime = 0,
    particleIndex = 0,
    lastTrack = -10,
    smoothed = new T.Vector3(0, 3.4, 8)
  function draw(c, r, age, time = performance.now()) {
    const dt = Math.min(0.05, (time - prevTime) / 1000 || 0.016)
    prevTime = time
    if (Math.abs(c.d - origin) >= 8) updateTerrain(c.d)
    const by = ground(0, c.d),
      tx = trail(c.d)
    world.position.set(trail(origin) - tx, ground(0, origin) - by, c.d - origin)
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
      const offsets = [0.5, 1.8, 1.96, 3.15, 3.31, 4.3, 4.46]
      treeMeshes.forEach((m, j) => {
        dummy.position.set(px, py + bank + offsets[j] * scale, pz)
        dummy.scale.setScalar(scale)
        dummy.rotation.set(0, hash(d) * 6.28, 0)
        dummy.updateMatrix()
        m.setMatrixAt(count, dummy.matrix)
      })
      count++
    }
    const forestStart = Math.floor((c.d - 50) / 7)
    for (let i = 0; i < 220; i++) {
      const k = forestStart + Math.floor(i / 4),
        at = k * 7 + hash(k + (i % 4)) * 5,
        side = i % 2 ? 1 : -1,
        x = side * (16 + hash(k * 9 + (i % 4)) * 58)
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
    treeMeshes.forEach((m) => {
      m.count = count
      m.instanceMatrix.needsUpdate = true
    })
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
      model.root.visible = Math.abs(p.d - c.d) < 220
      const targetPosition = new T.Vector3(...place(p.x, p.d))
      targetPosition.y += p.y
      if (i === seat || r.preview || !model.started)
        model.root.position.copy(targetPosition)
      else model.root.position.lerp(targetPosition, 1 - Math.exp(-dt * 8))
      model.started = true
      model.draw(p, time)
    })
    if (c.d - lastTrack > 0.35 && c.y < 0.1) {
      history.push({ x: c.x + tx, d: c.d, y: ground(c.x, c.d) + 0.04 })
      if (history.length > 241) history.shift()
      lastTrack = c.d
    }
    let at = 0
    for (let i = 1; i < history.length; i++) {
      const a = history[i - 1],
        b = history[i],
        w = 0.14
      for (const p of [
        [a, -w],
        [a, w],
        [b, w],
        [a, -w],
        [b, w],
        [b, -w],
      ]) {
        trackPos[at++] = p[0].x - tx + p[1]
        trackPos[at++] = p[0].y - by
        trackPos[at++] = c.d - p[0].d
      }
    }
    trackGeo.setDrawRange(0, at / 3)
    trackGeo.attributes.position.needsUpdate = true
    if (c.v > 3 && c.y < 0.15) {
      for (let n = 0; n < (Math.abs(c.steer) > 0.25 ? 7 : 2); n++) {
        const p = particles[particleIndex++ % particleCount]
        Object.assign(p, {
          life: 0.6 + Math.random() * 0.5,
          x: c.x + tx + (Math.random() - 0.5) * 0.35,
          y: ground(c.x, c.d) + 0.15,
          d: c.d,
          vx: -c.steer * (2 + Math.random() * 4),
          vy: 1 + Math.random() * 2,
        })
      }
    }
    particles.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy -= 4 * dt
        positions[i * 3] = p.x - tx
        positions[i * 3 + 1] = p.y - by
        positions[i * 3 + 2] = c.d - p.d
      } else positions[i * 3 + 1] = -1000
    })
    pg.attributes.position.needsUpdate = true
    const intro = age < 0 || r.preview,
      ideal = new T.Vector3(
        intro ? c.x + 5 : c.x - c.steer * 0.65,
        intro ? 2.5 : 3.4 + Math.min(c.y * 0.55, 1.7),
        intro ? 5 : 8.3 + c.v * 0.025,
      )
    smoothed.lerp(ideal, 1 - Math.exp(-dt * 5))
    camera.position.copy(smoothed)
    camera.lookAt(
      c.x + c.steer * 0.5,
      intro ? 1 : 0.4 + Math.min(c.y * 0.3, 1),
      intro ? 0 : -13,
    )
    camera.rotation.z += c.steer * 0.025
    camera.fov = 58 + c.v * 0.2
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  return { draw, dispose: s.dispose, renderer }
}
