import * as T from 'three'
import { position, hitPath, field, radians, runup, clamp } from './match.mjs'
const V = (x, y, z) => new T.Vector3(x, y, -z)
const up = V(0, 1, 0),
  kits = [0x1495fc, 0xff6445],
  navy = 0x102142,
  white = 0xfff8e9
export function stadium(el) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio))
  el.appendChild(renderer.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.07, 280)
  scene.background = new T.Color(0x4c86c3)
  scene.fog = new T.FogExp2(0xbad5e4, 0.005)
  scene.add(new T.HemisphereLight(0xfffaff, 0xa6b890, 1.85))
  const sun = new T.DirectionalLight(0xffedca, 2.1)
  sun.position.set(-8, 10, 4)
  scene.add(sun)
  const sizes = new ResizeObserver(() => {
    const w = el.clientWidth,
      h = el.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  })
  sizes.observe(el)
  const cube = new T.BoxGeometry(),
    round = new T.SphereGeometry(0.5, 14, 10),
    tube = new T.CylinderGeometry(0.5, 0.5, 1, 12)
  const materials = new Map()
  function mesh(geo, color, w, h, d, x = 0, y = 0, z = 0, parent = scene) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.78 }),
      )
    const obj = new T.Mesh(geo, materials.get(color))
    obj.scale.set(w, h, d)
    obj.position.copy(V(x, y, z))
    parent.add(obj)
    return obj
  }
  const box = (...args) => mesh(cube, ...args)
  const orb = (...args) => mesh(round, ...args)
  function link(obj, a, b, width) {
    obj.position.lerpVectors(a, b, 0.5)
    obj.scale.set(width, a.distanceTo(b), width)
    obj.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
  }
  const rod = (color, w) => {
    const m = mesh(tube, color, w, 1, w)
    return Object.assign((a, b) => link(m, a, b, w), { mesh: m })
  }
  // Circular outfield, painted pitch, popping creases and boundary rope.
  for (let i = 0; i < 21; i++)
    box(i % 2 ? 0x459653 : 0x39884a, 145, 0.1, 7, 0, -0.055, 7 * i - 61)
  box(0xcfa974, 3.22, 0.02, 22, 0, 0.005, 8.6)
  for (const z of [-1.45, -0.23, 17.48, 18.7])
    box(white, 4.12, 0.007, 0.045, 0, 0.02, z)
  for (const side of [-1, 1])
    for (const z of [-1.28, 18.53])
      box(white, 0.042, 0.008, 2.15, 1.32 * side, 0.02, z)
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? 1 : -1) * (0.54 + (i % 7) * 0.12)
    box(
      i % 3 ? 0xcba370 : 0xd7b585,
      0.052,
      0.002,
      2.4 + (i % 3),
      x,
      0.016,
      1 + ((i * 13) % 16),
    )
  }
  const crease = box(0xffce47, 2.54, 0.009, 0.056, 0, 0.025, 0)
  const rope = mesh(new T.TorusGeometry(63, 0.105, 5, 100), white, 1, 1, 1)
  rope.rotation.x = Math.PI / 2
  const stadium = new T.Group()
  scene.add(stadium)
  for (let i = 0; i < 48; i++) {
    const section = new T.Group()
    section.rotation.y = (i * Math.PI) / 24
    stadium.add(section)
    for (let tier = 0; tier < 3; tier++) {
      const z = 68 + tier * 4,
        y = 2 + tier * 4
      box(0x182e50, 10, 4.2, 4, 0, y, z, section)
      box(
        tier === 1 ? 0x2b6d94 : 0x113b5c,
        10,
        0.73,
        4.3,
        0,
        y + 1.8,
        z,
        section,
      )
      box(i % 2 ? 0xffba44 : 0xefe6bc, 10, 0.13, 4.4, 0, y + 1.39, z, section)
    }
    box(0x143055, 11, 0.36, 9, 0, 12.4, 73, section)
    box(i % 2 ? 0xe25154 : 0x18619a, 9.1, 1.05, 0.45, 0, 0.54, 65.5, section)
    if (i % 6 === 2) {
      box(0x333e54, 0.4, 23, 0.45, 0, 11, 73, section)
      box(0x354867, 10, 5, 0.7, 0, 23, 73, section)
      for (let j = -4; j <= 4; j++)
        for (let k = -2; k <= 2; k++)
          box(0xffffff, 0.79, 0.75, 0.3, j, 23 + k * 0.92, 72.5, section)
    }
  }
  // Bake repeating architecture into instanced meshes.
  stadium.updateMatrixWorld(true)
  for (const mat of materials.values()) {
    const parts = []
    stadium.traverse((o) => {
      if (o.material === mat) parts.push(o)
    })
    if (!parts.length) continue
    const batch = new T.InstancedMesh(cube, mat, parts.length)
    parts.forEach((o, i) => batch.setMatrixAt(i, o.matrixWorld))
    scene.add(batch)
  }
  scene.remove(stadium)
  const fans = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 9600)
  const dummy = new T.Object3D()
  for (let i = 0; i < fans.count; i++) {
    const a = i * 2.39996,
      t = i % 3,
      z = 65.4 + 4 * t
    dummy.position.set(
      Math.sin(a) * z,
      1.05 + (Math.sin(i * 132.34) + 1) * 1.08 + t * 4,
      Math.cos(a) * z,
    )
    dummy.scale.set(0.49, 0.58, 0.48)
    dummy.updateMatrix()
    fans.setMatrixAt(i, dummy.matrix)
    fans.setColorAt(
      i,
      new T.Color([0x61bafa, 0xffbd40, 0xfffcea, 0xf36149, 0x352851][i % 5]),
    )
  }
  scene.add(fans)
  const wickets = []
  for (const z of [-1.45, 18.7]) {
    for (let i = -1; i <= 1; i++) {
      const pole = mesh(tube, 0xffc965, 0.041, 0.72, 0.041, i * 0.105, 0.38, z)
      if (z < 0) wickets.push(pole)
    }
    for (let i of [-1, 1]) {
      const bail = box(white, 0.111, 0.026, 0.03, i * 0.054, 0.76, z)
      if (z < 0) wickets.push(bail)
    }
  }
  function player(batting) {
    const skin = 0x995831,
      shirt = rod(kits[+batting], 0.355)
    const head = orb(skin, 0.258, 0.31, 0.27)
    const cap = orb(navy, 0.31, 0.255, 0.33),
      brim = box(navy, 0.29, 0.035, 0.24)
    const guard = box(0x344158, 0.28, 0.076, 0.035)
    const shadow = orb(0x71592e, 1.1, 0.012, 0.55)
    const arms = [-1, 1].map(() => [
      rod(kits[+batting], 0.128),
      rod(skin, 0.088),
      orb(batting ? white : skin, 0.125, 0.145, 0.138),
    ])
    const legs = [-1, 1].map(() => [
      rod(navy, 0.165),
      rod(navy, 0.126),
      rod(batting ? white : navy, 0.145),
      box(white, 0.148, 0.108, 0.302),
    ])
    const collar = orb(navy, 0.27, 0.105, 0.265)
    const belt = orb(navy, 0.36, 0.16, 0.32)
    const patch = box(white, 0.17, 0.18, 0.012)
    const digits = [
      box(navy, 0.032, 0.136, 0.012),
      box(navy, 0.032, 0.136, 0.012),
    ]
    const stripes = [-1, 1].map(() => rod(0xffc948, 0.042))
    const blade = box(0xffdc95, 0.153, 0.77, 0.076),
      handle = rod(0x543229, 0.045),
      sticker = box(0xe64d39, 0.16, 0.18, 0.084)
    blade.visible = sticker.visible = batting
    handle.mesh.visible = batting
    return (x, z, phase, action, side, contact) => {
      const walk = Math.sin(phase * 11),
        running = !batting && phase > 0
      const bob = running ? 0.085 * Math.abs(walk) : 0
      const hip = V(x, batting ? 0.82 : 0.89 + bob, z),
        neck = V(
          x + (batting ? 0.14 : 0),
          batting ? 1.39 : 1.46 + bob,
          z + (batting ? 0.19 : -0.1),
        )
      collar.position.copy(neck)
      belt.position.copy(hip)
      const back = batting ? -1 : 1
      patch.position.lerpVectors(hip, neck, 0.61).add(V(0, 0, back * 0.182))
      patch.rotation.x = batting ? -0.32 : 0.18
      digits.forEach((digit, i) => {
        digit.position
          .copy(patch.position)
          .add(V((i - 0.5) * 0.069, 0, back * 0.009))
        digit.rotation.x = patch.rotation.x
      })

      shirt(hip, neck)
      for (const m of [shirt, arms[0][0], arms[1][0]])
        m.mesh.material = materials.get(kits[side])
      shadow.position.copy(V(x, 0.03, z))
      head.position.copy(neck).add(V(0, 0.18, 0))
      cap.position.copy(head.position).add(V(0, 0.093, 0))
      brim.position
        .copy(cap.position)
        .add(V(0, -0.032, batting ? 0.122 : -0.122))
      guard.visible = batting
      guard.position.copy(head.position).add(V(0, -0.055, 0.14))
      const hands = V(
        x + 0.31,
        0.94 + 0.52 * Math.max(action, 0) + 0.28 * Math.abs(action),
        z - 0.07 + 0.2 * Math.cos(action),
      )
      const end = contact.clone()
      if (batting) {
        const a = action * 1.92
        const dir = V(
          0.31 + 0.42 * Math.max(0, action),
          -Math.cos(a),
          Math.sin(a) - 0.13,
        ).normalize()
        const match = 1 - Math.min(1, Math.abs(action) * 3)
        const guide = hands.clone().sub(contact).normalize()
        hands.lerp(contact.clone().addScaledVector(guide, 0.77), match)
        dir.lerp(guide.negate(), match).normalize()
        end.copy(hands).addScaledVector(dir, 0.97)
        const top = hands.clone().addScaledVector(dir, 0.23)
        handle(hands.clone().addScaledVector(dir, -0.09), top)
        blade.position.lerpVectors(top, end, 0.5)
        blade.quaternion.setFromUnitVectors(up, dir)
        sticker.quaternion.copy(blade.quaternion)
        sticker.position.lerpVectors(top, end, 0.25)
      }
      let release
      for (let k = 0; k < 2; k++) {
        const s = k ? 1 : -1
        const foot = V(
          x + s * (batting ? 0.21 : 0.125),
          0.087 + (running ? Math.max(0, s * walk) * 0.29 : 0),
          z + (batting ? s * 0.245 : s * walk * 0.39),
        )
        const knee = V(
          x + s * 0.14 + (batting ? 0.105 : 0),
          0.48 + bob,
          z + (batting ? s * 0.2 + 0.11 : s * walk * 0.19 - 0.17),
        )
        const [thigh, shin, pad, shoe] = legs[k]
        thigh(hip.clone().add(V(s * 0.087, 0, 0)), knee)
        shin(knee, foot)
        pad(
          knee.clone().add(V(0, 0, 0.052)),
          foot.clone().add(V(0, 0.066, 0.052)),
        )
        shoe.position.copy(foot)
        const shoulder = neck.clone().add(V(s * 0.18, -0.1, 0))
        stripes[k](hip.clone().add(V(s * 0.172, 0.03, 0)), shoulder)
        const [upper, lower, hand] = arms[k]
        const angle = action + (s === 1 ? 0 : Math.PI)
        const wrist = batting
          ? hands.clone().add(V(0, s * 0.052, 0))
          : shoulder
              .clone()
              .add(
                action
                  ? V(0, 0.755 * Math.cos(angle), -0.755 * Math.sin(angle))
                  : V(0, -0.5, s * walk * 0.34),
              )
        const elbow = shoulder
          .clone()
          .lerp(wrist, 0.5)
          .add(V(0.045 * s, batting ? -0.1 : 0, action ? 0 : 0.1))
        upper(shoulder, elbow)
        lower(elbow, wrist)
        hand.position.copy(wrist)
        if (k) release = wrist
      }
      return release
    }
  }

  const striker = player(true),
    bowler = player(false)
  const fielders = field.map(([az, dist]) => {
    const g = new T.Group()
    scene.add(g)
    const body = mesh(tube, kits[1], 0.405, 0.68, 0.32, 0, 1.15, 0, g)
    orb(navy, 0.34, 0.18, 0.34, 0, 1.765, 0, g)
    orb(0x2a6036, 1.03, 0.015, 0.46, 0, 0.012, 0, g)
    const sleeves = []
    for (const sign of [-1, 1]) {
      const arm = mesh(
        tube,
        kits[1],
        0.123,
        0.49,
        0.123,
        sign * 0.245,
        1.21,
        0,
        g,
      )
      arm.rotation.z = sign * 0.35
      sleeves.push(arm)
      orb(0x93563d, 0.115, 0.28, 0.12, sign * 0.34, 0.87, 0, g)
      box(white, 0.16, 0.104, 0.245, sign * 0.135, 0.07, 0, g)
    }

    orb(0x834329, 0.3, 0.34, 0.31, 0, 1.65, 0, g)
    for (const s of [-1, 1]) box(navy, 0.165, 0.85, 0.18, s * 0.12, 0.425, 0, g)
    return {
      body,
      g,
      sleeves,
      start: V(dist * Math.sin(az * radians), 0, dist * Math.cos(az * radians)),
    }
  })
  const ball = orb(0xff3723, 0.145, 0.145, 0.145),
    halo = orb(0xffd55f, 0.19, 0.19, 0.19)
  halo.material = new T.MeshBasicMaterial({
    color: 0xffed92,
    transparent: true,
    opacity: 0.36,
  })
  const dot = orb(0x604629, 0.18, 0.01, 0.2),
    target = mesh(new T.TorusGeometry(0.29, 0.047, 6, 26), 0x35f3eb, 1, 1, 1)
  target.rotation.x = Math.PI / 2
  const marker = box(0x55ffcf, 0.055, 0.01, 6)
  marker.visible = false
  const look = V(0, 1, 7)
  function draw(d, ms, result, f, side, settings, swing) {
    const progress = clamp(ms / runup, 0, 1),
      wind = clamp((ms - runup + 340) / 340, 0, 1)
    const active = !!d
    const through = clamp((ms - runup) / 850, 0, 1)
    const release = bowler(
      0.1 + 0.8 * through,
      18 + 6 * (1 - progress) - 2.45 * through,
      active ? Math.min(ms, runup + 830) / 1000 : 0,
      wind ? Math.min(3.6, (ms - runup) / 145) || 0.001 : 0,
      1 - side,
      V(0, 0, 0),
    )
    let xyz = active ? position(d, ms) : [0, 0, 18]
    if (result && f > 0) xyz = hitPath(result, f)
    const contact = active ? position(d, d.contact) : [0, 0.4, 0]
    const motion =
      swing === undefined ? -0.65 : clamp((ms - swing) / 235, -0.65, 1)
    striker(
      -0.46 + clamp(contact[0], -0.38, 0.38) * progress,
      0,
      0,
      motion,
      side,
      V(...contact),
    )
    const point = V(...xyz)
    if (!active || ms < runup) point.copy(release)
    ball.position.copy(point)
    halo.position.copy(point)
    dot.position.copy(point)
    dot.position.y = 0.032
    target.visible = !active && settings.bowling
    target.position.copy(V(settings.line, 0.04, settings.length))

    marker.visible = !active && !settings.bowling
    marker.rotation.y = -settings.aim * radians
    marker.position.copy(
      V(
        Math.sin(settings.aim * radians) * 3,
        0.03,
        Math.cos(settings.aim * radians) * 3,
      ),
    )
    for (const [j, p] of fielders.entries()) {
      p.body.material = materials.get(kits[1 - side])
      p.sleeves.forEach((o) => (o.material = p.body.material))
      p.g.position.copy(p.start)
      if (result?.fielder === j) {
        const dest = V(...hitPath(result, 1))
        dest.y = 0
        p.g.position.lerp(dest, f)
      }
    }
    for (const [i, w] of wickets.entries()) {
      const tilt = result?.label === 'Bowled!' ? clamp((f - 0.73) * 4, 0, 1) : 0
      w.rotation.x = tilt * 1.21
      w.position.z = 1.45 + tilt * (i < 3 ? 0.34 : 1.7)
      w.position.y =
        i < 3 ? 0.38 - 0.23 * tilt : 0.76 + Math.sin(tilt * Math.PI) * 0.78
    }
    const follow = result?.stop ? Math.min(1, f * 2) : 0
    const zoom = camera.aspect < 1.3 ? 2 : 0
    camera.position.copy(V(0.27, 3 + zoom * 0.45, -6.4 - zoom))
    look.copy(V(0, 0.83, 6))
    if (settings.seat === 1 - side && !follow) {
      const push = active ? clamp(ms / (d.contact || 2500), 0, 1) : 0
      camera.position.copy(
        V(-1.8 + push, 3.25 + zoom * 0.4, 30 + zoom - push * 8),
      )
      look.copy(V(0, 0.55, 10 - push * 7))
    }
    if (follow) {
      camera.position.lerp(
        V(point.x * 0.59, 5 + point.y * 0.65, -xyz[2] * 0.73 - 10),
        follow,
      )
      look.lerp(point, follow)
    }
    camera.lookAt(look)
    renderer.render(scene, camera)
  }
  return {
    draw,
    dispose() {
      sizes.disconnect()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
