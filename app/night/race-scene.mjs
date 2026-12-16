import { T, stage, material, box, label } from './sport-scene.mjs'
import { gate, lengthM } from './drive.mjs'
const center = (d) => 14 * Math.sin(d / 92) + 7 * Math.sin(d / 47)
function body(parent, x, y, z, w, h, d, mat) {
  const shape = new T.Shape(),
    r = Math.min(0.12, h / 3)
  shape.moveTo(-w / 2 + r, -h / 2)
  shape.lineTo(w / 2 - r, -h / 2)
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  shape.lineTo(w / 2, h / 2 - r)
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  shape.lineTo(-w / 2 + r, h / 2)
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  shape.lineTo(-w / 2, -h / 2 + r)
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  const geo = new T.ExtrudeGeometry(shape, {
    depth: d - 0.16,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.035,
    bevelSegments: 3,
    steps: 1,
  })
  geo.translate(0, 0, -d / 2 + 0.08)
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
function car(color, ghost = false) {
  const g = new T.Group(),
    paint = material(color, 0.24, 0.65),
    glass = material('#0c2130', 0.13, 0.65),
    tire = material('#101215', 0.9),
    trim = material('#20232b', 0.35, 0.6)
  if (ghost) {
    paint.transparent = true
    paint.opacity = 0.48
  }
  body(g, 0, 0.65, 0, 1.75, 0.48, 3.55, paint)
  body(g, 0, 0.94, -0.22, 1.52, 0.26, 2.8, paint)
  const profile = new T.Shape()
  profile.moveTo(-1, 0.94)
  profile.lineTo(-0.57, 1.44)
  profile.lineTo(0.45, 1.44)
  profile.lineTo(0.93, 0.94)
  profile.closePath()
  const cabinGeometry = new T.ExtrudeGeometry(profile, {
    depth: 1.3,
    bevelEnabled: false,
  })
  cabinGeometry.translate(0, 0, -0.65)
  const cabin = new T.Mesh(cabinGeometry, glass)
  cabin.rotation.y = Math.PI / 2
  g.add(cabin)
  body(g, 0, 1.46, 0.06, 1.32, 0.07, 1.04, paint)
  for (const x of [-0.67, 0.67]) {
    box(g, x, 1.17, 0.3, 0.05, 0.45, 0.09, paint)
    body(g, x * 1.3, 1.12, -0.5, 0.24, 0.12, 0.28, paint)
  }
  box(g, 0, 0.47, 1.8, 1.7, 0.13, 0.18, trim)
  box(g, 0, 1.18, 1.45, 1.9, 0.1, 0.3, trim)
  for (const x of [-0.6, 0.6]) {
    box(
      g,
      x,
      0.83,
      1.79,
      0.47,
      0.09,
      0.04,
      new T.MeshBasicMaterial({ color: '#ff374f' }),
    )
    box(
      g,
      x,
      0.8,
      -1.79,
      0.5,
      0.1,
      0.04,
      new T.MeshBasicMaterial({ color: '#e4f6ff' }),
    )
    box(g, x, 0.42, 1.85, 0.18, 0.13, 0.15, trim)
    for (const z of [-1.1, 1.12]) {
      const wheel = new T.Mesh(
        new T.CylinderGeometry(0.39, 0.39, 0.24, 20),
        tire,
      )
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(Math.sign(x) * 0.87, 0.43, z)
      g.add(wheel)
      const rim = new T.Mesh(
        new T.CylinderGeometry(0.23, 0.23, 0.255, 10),
        material('#b4bec6', 0.25, 0.8),
      )
      rim.rotation.z = Math.PI / 2
      rim.position.copy(wheel.position)
      g.add(rim)
    }
  }
  for (const x of [-0.18, 0.18])
    box(g, x, 0.91, -1.17, 0.13, 0.015, 1.05, material('#f9e9cb'))
  return g
}
export function raceScene(canvas, names, seat) {
  const s = stage(canvas, '#b7c9ce', 230),
    { scene, camera, renderer } = s
  const skyCanvas = document.createElement('canvas')
  skyCanvas.width = 512
  skyCanvas.height = 256
  const sky = skyCanvas.getContext('2d'),
    gradient = sky.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, '#244876')
  gradient.addColorStop(0.4, '#87b3ce')
  gradient.addColorStop(0.52, '#f5ddad')
  gradient.addColorStop(0.54, '#5c7155')
  gradient.addColorStop(1, '#293d34')
  sky.fillStyle = gradient
  sky.fillRect(0, 0, 512, 256)
  const environment = new T.CanvasTexture(skyCanvas)
  environment.mapping = T.EquirectangularReflectionMapping
  environment.colorSpace = T.SRGBColorSpace
  scene.environment = environment
  scene.environmentIntensity = 0.85
  scene.background = environment
  scene.fog.color.set('#bbced2')
  const roadCanvas = document.createElement('canvas')
  roadCanvas.width = roadCanvas.height = 128
  const rc = roadCanvas.getContext('2d')
  rc.fillStyle = '#454b50'
  rc.fillRect(0, 0, 128, 128)
  for (let j = 0; j < 3000; j++) {
    rc.fillStyle = j % 2 ? '#50565a' : '#393f44'
    rc.fillRect((j * 47) % 128, (j * 71 + Math.floor(j / 128) * 3) % 128, 1, 1)
  }
  const roadTexture = new T.CanvasTexture(roadCanvas)
  roadTexture.wrapS = roadTexture.wrapT = T.RepeatWrapping
  roadTexture.repeat.set(3, 2)
  roadTexture.colorSpace = T.SRGBColorSpace
  const asphalt = new T.MeshStandardMaterial({
      map: roadTexture,
      roughness: 0.9,
    }),
    shoulder = material('#d6c8a0'),
    white = material('#e9e6d7'),
    red = material('#b43734'),
    rail = material('#a1b7c0', 0.3, 0.65)
  box(scene, 0, -0.55, -90, 700, 0.3, 600, material('#627d69'))
  box(scene, -135, -0.31, -90, 200, 0.1, 600, material('#538e9b', 0.2, 0.4))
  const segments = []
  for (let i = 0; i < 72; i++) {
    const g = new T.Group()
    scene.add(g)
    box(g, 0, -0.14, 0, 12, 0.12, 4.15, shoulder)
    box(g, 0, -0.04, 0, 10, 0.13, 4.15, asphalt)
    for (const x of [-5.05, 5.05])
      box(g, x, 0.04, 0, 0.24, 0.05, 4.05, i % 2 ? red : white)
    for (const x of [-1.65, 1.65]) box(g, x, 0.04, 0, 0.09, 0.02, 2, white)
    for (const x of [-6, 6]) {
      box(g, x, 0.8, 0, 0.12, 0.3, 4.2, rail)
      if (i % 2 === 0) box(g, x, 0.4, 0, 0.1, 0.8, 0.1, rail)
    }
    segments.push(g)
  }
  // Batch repeated road pieces so a longer view does not cost hundreds of draw calls.
  const roadBatches = new Map()
  for (const group of segments) {
    group.visible = false
    for (const child of group.children) {
      child.updateMatrix()
      const key =
        JSON.stringify(child.geometry.parameters) + child.material.uuid
      if (!roadBatches.has(key))
        roadBatches.set(key, {
          geometry: child.geometry,
          material: child.material,
          entries: [],
        })
      roadBatches.get(key).entries.push({ group, child })
    }
  }
  for (const batch of roadBatches.values()) {
    batch.mesh = new T.InstancedMesh(
      batch.geometry,
      batch.material,
      batch.entries.length,
    )
    batch.mesh.receiveShadow = true
    batch.mesh.frustumCulled = false
    scene.add(batch.mesh)
  }
  const roadMatrix = new T.Matrix4()
  const trees = []
  for (let i = 0; i < 40; i++) {
    const g = new T.Group()
    scene.add(g)
    box(g, 0, 1.4, 0, 0.35, 2.8, 0.35, material('#59463a'))
    const crown = new T.Mesh(
      new T.ConeGeometry(1.7, 5, 7),
      material(i % 2 ? '#355d47' : '#476e50'),
    )
    crown.position.y = 4.2
    g.add(crown)
    trees.push(g)
  }
  for (let i = 0; i < 16; i++) {
    const mountain = new T.Mesh(
      new T.ConeGeometry(32 + (i % 4) * 11, 30 + (i % 3) * 15, 5),
      material(i % 2 ? '#6e8583' : '#81948c'),
    )
    mountain.position.set(85 + Math.sin(i * 8) * 25, 6, -i * 27)
    scene.add(mountain)
  }
  const traffic = Array.from({ length: 5 }, () => {
    const g = car('#e7903b')
    scene.add(g)
    return g
  })
  const boosts = Array.from({ length: 5 }, () => {
    const g = new T.Group()
    scene.add(g)
    for (let j = 0; j < 4; j++)
      for (const side of [-1, 1]) {
        const b = box(
          g,
          side * 0.38,
          0.08,
          j * 0.8,
          0.85,
          0.025,
          0.18,
          new T.MeshBasicMaterial({ color: '#63ffe0' }),
        )
        b.rotation.y = side * -0.6
      }
    return g
  })
  const me = car('#c6283e')
  scene.add(me)
  const rivals = names.map((name, i) => {
    const g = car(['#df5365', '#58d7e4', '#efc36e', '#b595ff'][i % 4], true)
    label(g, name, 0, 2.3, 0, 3)
    scene.add(g)
    return g
  })
  const finish = new T.Group()
  scene.add(finish)
  for (const x of [-5.7, 5.7]) box(finish, x, 3, 0, 0.3, 6, 0.3, rail)
  box(finish, 0, 5.8, 0, 12, 1, 0.3, material('#17232c'))
  label(finish, 'FINISH', 0, 5.8, 0.22, 6)
  let smoothX = 0,
    smoothD = 0,
    last = 0
  return {
    dispose: () => {
      environment.dispose()
      s.dispose()
    },
    draw(c, r, age) {
      const dt = Math.min(0.05, Math.max(0.001, (age - last) / 1000))
      last = age
      const a = 1 - Math.exp(-dt * 14)
      smoothX += (c.x * 4.3 - smoothX) * a
      smoothD += (c.d - smoothD) * a
      const origin = center(smoothD),
        first = Math.floor(smoothD / 4) - 4
      segments.forEach((g, i) => {
        const d = (first + i) * 4
        g.position.set(center(d) - origin, 0, -(d - smoothD))
        g.rotation.y = -Math.atan((center(d + 2) - center(d - 2)) / 4)
      })
      for (const batch of roadBatches.values()) {
        batch.entries.forEach(({ group, child }, i) => {
          group.updateMatrix()
          roadMatrix.multiplyMatrices(group.matrix, child.matrix)
          batch.mesh.setMatrixAt(i, roadMatrix)
        })
        batch.mesh.instanceMatrix.needsUpdate = true
      }
      trees.forEach((g, i) => {
        const d = (Math.floor(smoothD / 12) - 2 + i) * 12
        g.position.set(
          center(d) - origin + (i % 2 ? 9 : -10),
          0,
          -(d - smoothD),
        )
      })
      traffic.forEach((g) => (g.visible = false))
      boosts.forEach((g) => (g.visible = false))
      let ti = 0,
        bi = 0
      for (let k = Math.max(0, Math.floor((smoothD - 80) / 75)); k < 31; k++) {
        const o = gate(k, r.seed),
          ahead = o.d - smoothD
        if (ahead > 250) break
        if (ahead < -12) continue
        const g = o.turbo ? boosts[bi++] : traffic[ti++]
        if (!g) continue
        g.visible = true
        g.position.set(center(o.d) - origin + o.x * 4.3, 0, -ahead)
        g.rotation.y = -Math.atan((center(o.d + 1) - center(o.d - 1)) / 2)
      }
      me.position.set(smoothX, c.hit ? Math.sin(age * 0.08) * 0.04 : 0, 0)
      me.rotation.z = (c.x * 4.3 - smoothX) * -0.12
      me.rotation.y = (c.x * 4.3 - smoothX) * -0.15
      rivals.forEach((g, i) => {
        const p = r.cars[i]
        g.visible = i !== seat && Math.abs(p.d - smoothD) < 220
        g.position.set(center(p.d) - origin + p.x * 4.3, 0, -(p.d - smoothD))
      })
      finish.position.set(center(lengthM) - origin, 0, -(lengthM - smoothD))
      finish.visible = lengthM - smoothD < 260
      camera.position.set(smoothX * 0.72, 3.9, 8.5 + (c.boost ? 0.6 : 0))
      camera.lookAt(smoothX * 0.35, 1.1, -23)
      const fov = canvas.clientWidth < canvas.clientHeight ? 66 : 52
      camera.fov += (fov + (c.boost ? 7 : (c.v / 60) * 3) - camera.fov) * a
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    },
  }
}
