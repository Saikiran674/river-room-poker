import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

export function riderAssets() {
  let template,
    disposed = false
  const ready = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('/summit/models/summit-rider.glb')
    .then((g) => {
      template = g.scene
      if (disposed) dispose()
      return template
    })
  function dispose() {
    disposed = true
    template?.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose()
        for (const m of [o.material].flat()) m.dispose()
      }
    })
  }
  return { ready, dispose }
}
const v = () => new T.Vector3(),
  q = () => new T.Quaternion()
function worldQ(b, world) {
  b.quaternion.copy(b.parent.getWorldQuaternion(q()).invert().multiply(world))
  b.updateMatrixWorld(true)
}
function aim(b, child, target) {
  const start = b.getWorldPosition(v()),
    a = child.getWorldPosition(v()).sub(start).normalize(),
    d = target.clone().sub(start).normalize()
  worldQ(b, q().setFromUnitVectors(a, d).multiply(b.getWorldQuaternion(q())))
}
function ik(root, a, b, end, localTarget, localPole) {
  const target = root.localToWorld(new T.Vector3(...localTarget)),
    pole = root.localToWorld(new T.Vector3(...localPole)),
    start = a.getWorldPosition(v()),
    mid = b.getWorldPosition(v()),
    finish = end.getWorldPosition(v())
  const l1 = start.distanceTo(mid),
    l2 = mid.distanceTo(finish),
    delta = target.clone().sub(start),
    distance = T.MathUtils.clamp(delta.length(), 0.025, l1 + l2 - 0.002),
    dir = delta.normalize()
  const along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * distance),
    height = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  const bend = pole.sub(start)
  bend.addScaledVector(dir, -bend.dot(dir)).normalize()
  const knee = start
    .clone()
    .addScaledVector(dir, along)
    .addScaledVector(bend, height)
  aim(a, b, knee)
  aim(b, end, start.clone().addScaledVector(dir, distance))
}
function snowboard() {
  const shape = new T.Shape()
  shape.moveTo(-0.8, -0.145)
  shape.quadraticCurveTo(-0.98, 0, -0.8, 0.145)
  shape.lineTo(0.8, 0.145)
  shape.quadraticCurveTo(0.98, 0, 0.8, -0.145)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.012,
      bevelSegments: 3,
      steps: 1,
    }),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    p.setZ(i, p.getZ(i) + Math.pow(Math.max(0, Math.abs(x) - 0.57), 2) * 0.9)
  }
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: '#204e54',
      metalness: 0.22,
      roughness: 0.35,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.045
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}
export function makeRider(asset, color) {
  const root = new T.Group(),
    tilt = new T.Group(),
    model = new T.Group()
  root.add(tilt)
  tilt.add(model)
  model.position.y = 0.05
  tilt.add(snowboard())
  let disposed = false,
    bones = {},
    rests = [],
    footRest = {},
    loaded = false,
    lastAir = false,
    compression = 0,
    spin = 0,
    grabBlend = 0
  const ready = asset.ready.then((template) => {
    if (disposed) return
    const character = clone(template)
    model.add(character)
    character.updateMatrixWorld(true)
    character.traverse((o) => {
      if (o.isBone) {
        bones[o.name] = o
        rests.push([o, o.quaternion.clone(), o.position.clone()])
      }
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
        o.frustumCulled = false
        if (o.material.name === 'Jacket') {
          o.material = o.material.clone()
          o.material.color.set(color)
          o.material.roughness = 0.75
          o.material.onBeforeCompile = (s) => {
            s.vertexShader = s.vertexShader
              .replace(
                '#include <common>',
                '#include <common>\nvarying vec3 fabricP;',
              )
              .replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nfabricP=position;',
              )
            s.fragmentShader = s.fragmentShader
              .replace(
                '#include <common>',
                '#include <common>\nvarying vec3 fabricP;',
              )
              .replace(
                '#include <color_fragment>',
                '#include <color_fragment>\nfloat weave=sin(fabricP.x*650.)*sin(fabricP.y*650.);diffuseColor.rgb*=.98+weave*.025;',
              )
          }
        }
      }
    })
    for (const side of ['l', 'r'])
      footRest[side] = model
        .getWorldQuaternion(q())
        .invert()
        .multiply(bones['foot_' + side].getWorldQuaternion(q()))
    loaded = true
  })
  return {
    root,
    ready,
    dispose() {
      disposed = true
    },
    draw(c, time, dt = 0.016) {
      if (!loaded) return
      const lean = c.steer || 0,
        air = c.y > 0.02,
        grab = air && !!(c.last & 4)
      if (lastAir && !air) compression = 0.12
      lastAir = air
      compression *= Math.exp(-dt * 9)
      grabBlend += (Number(grab) - grabBlend) * (1 - Math.exp(-dt * 12))
      const targetSpin = air ? c.spin : Math.round(spin / Math.PI) * Math.PI
      spin += (targetSpin - spin) * (1 - Math.exp(-dt * 18))
      root.rotation.y = Math.PI / 2 - lean * 0.45 + spin
      tilt.rotation.x = -lean * 0.27
      tilt.rotation.z = air ? Math.sin(c.air * 0.08) * 0.07 : -0.22
      for (const [bone, rot, pos] of rests) {
        bone.quaternion.copy(rot)
        bone.position.copy(pos)
      }
      root.updateMatrixWorld(true)
      const crouch =
        0.17 +
        Math.abs(lean) * 0.08 +
        (air ? 0.06 : 0) +
        compression +
        grabBlend * 0.12
      const lower = new T.Vector3(0, -crouch, -0.025)
        .applyQuaternion(model.getWorldQuaternion(q()))
        .applyQuaternion(bones.pelvis.parent.getWorldQuaternion(q()).invert())
      bones.pelvis.position.add(lower)
      root.updateMatrixWorld(true)
      // Chest leans into the edge while the head continues to look down the fall line.
      const modelQ = model.getWorldQuaternion(q()),
        axisX = new T.Vector3(1, 0, 0).applyQuaternion(modelQ),
        axisY = new T.Vector3(0, 1, 0).applyQuaternion(modelQ)
      worldQ(
        bones.spine_02,
        q()
          .setFromAxisAngle(
            axisX,
            0.22 + Math.abs(lean) * 0.12 + grabBlend * 0.15,
          )
          .multiply(bones.spine_02.getWorldQuaternion(q())),
      )
      worldQ(
        bones.Head,
        q()
          .setFromAxisAngle(axisY, 0.85 - lean * 0.15)
          .multiply(bones.Head.getWorldQuaternion(q())),
      )
      for (const [side, sign] of [
        ['l', 1],
        ['r', -1],
      ]) {
        const foot = [sign * 0.3, 0.095, 0]
        ik(
          model,
          bones['thigh_' + side],
          bones['calf_' + side],
          bones['foot_' + side],
          foot,
          [sign * 0.32, 0.5, 0.65],
        )
        worldQ(
          bones['foot_' + side],
          modelQ
            .clone()
            .multiply(footRest[side])
            .multiply(
              q().setFromAxisAngle(new T.Vector3(0, 1, 0), sign * 0.15),
            ),
        )
        const hand =
          sign > 0
            ? [
                0.43 - grabBlend * 0.22,
                0.92 - grabBlend * 0.68,
                0.1 + grabBlend * 0.07,
              ]
            : [-0.45, 0.94 + Math.abs(lean) * 0.1, 0.06]
        ik(
          model,
          bones['upperarm_' + side],
          bones['lowerarm_' + side],
          bones['hand_' + side],
          hand,
          [sign * 0.85, 0.98, -0.15],
        )
      }
    },
  }
}
