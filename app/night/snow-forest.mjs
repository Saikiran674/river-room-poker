import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { floatGeometry, disposeModel } from './snow-models.mjs'
export function forest(scene, capacity, windTime) {
  const near = [],
    poses = [],
    dummy = new T.Object3D(),
    textures = new Set()
  let disposed = false,
    detail = 1
  const farGeo = new T.PlaneGeometry(3.5, 7)
  farGeo.translate(0, 3.5, 0)
  const farMat = new T.MeshBasicMaterial({
    alphaTest: 0.25,
    alphaToCoverage: true,
    side: T.DoubleSide,
    color: '#fff',
  })
  const far = new T.InstancedMesh(farGeo, farMat, capacity)
  far.castShadow = true
  far.count = 0
  far.frustumCulled = false
  scene.add(far)
  const imageReady = new T.TextureLoader()
    .loadAsync('/summit/fir-distance.webp')
    .then((t) => {
      if (disposed) {
        t.dispose()
        return
      }
      t.colorSpace = T.SRGBColorSpace
      farMat.map = t
      farMat.needsUpdate = true
      textures.add(t)
    })
  const modelReady = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('/summit/models/alpine-fir.glb')
    .then((g) => {
      if (disposed) {
        disposeModel(g.scene)
        return
      }
      g.scene.updateMatrixWorld(true)
      const bounds = new T.Box3().setFromObject(g.scene),
        center = bounds.getCenter(new T.Vector3()),
        height = bounds.max.y - bounds.min.y
      const norm = new T.Matrix4()
        .makeScale(7 / height, 7 / height, 7 / height)
        .multiply(
          new T.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z),
        )
      g.scene.traverse((o) => {
        if (!o.isMesh) return
        const geo = floatGeometry(o.geometry)
            .applyMatrix4(o.matrixWorld)
            .applyMatrix4(norm),
          mat = o.material.clone()
        for (const t of Object.values(mat)) if (t?.isTexture) textures.add(t)
        mat.transparent = false
        mat.alphaTest = 0.25
        mat.alphaToCoverage = true
        mat.depthWrite = true
        mat.side = T.DoubleSide
        mat.roughness = 0.9
        mat.envMapIntensity = 0.3
        mat.onBeforeCompile = (s) => {
          s.uniforms.windTime = windTime
          s.vertexShader = s.vertexShader
            .replace(
              '#include <common>',
              '#include <common>\nuniform float windTime;varying vec3 branchN;',
            )
            .replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nbranchN=normal;transformed.x+=sin(windTime*.7+instanceMatrix[3].x+position.y)*.012*position.y;',
            )
          s.fragmentShader = s.fragmentShader
            .replace(
              '#include <common>',
              '#include <common>\nvarying vec3 branchN;',
            )
            .replace(
              '#include <color_fragment>',
              '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.98,1.),smoothstep(-.05,.55,normalize(branchN).y)*.9);',
            )
        }
        const mesh = new T.InstancedMesh(geo, mat, capacity)
        mesh.count = 0
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        scene.add(mesh)
        near.push(mesh)
        o.geometry.dispose()
        o.material.dispose()
      })
    })
  return {
    ready: Promise.all([imageReady, modelReady]),
    set(i, x, y, z, size, angle) {
      poses[i] = [x, y, z, size, angle]
    },
    setQuality(level) {
      detail = level === 'low' ? 0 : level === 'high' ? 1 : 0.6
      const coverage = level !== 'low'
      if (farMat.alphaToCoverage !== coverage) {
        farMat.alphaToCoverage = coverage
        farMat.needsUpdate = true
      }
    },
    update(n) {
      let nc = 0,
        fc = 0
      // Spend geometry on the closest silhouettes, with a bounded per-frame budget.
      const nearest = new Set(
        poses
          .slice(0, n)
          .map(([x, , z], i) => ({ i, distance: Math.hypot(x, z - 5), z }))
          .filter((p) => detail > 0 && p.z <= 15 && p.distance < 65 * detail)
          .sort((a, b) => a.distance - b.distance)
          .slice(0, detail === 1 ? 8 : 4)
          .map((p) => p.i),
      )
      for (let i = 0; i < n; i++) {
        const [x, y, z, size, angle] = poses[i]
        if (z > 15 || z < -400 || Math.abs(x) > 180) continue
        const close = nearest.has(i)
        if (!close && detail === 0 && i % 3 === 0 && Math.abs(x) > 25) continue
        dummy.position.set(x, y, z)
        dummy.rotation.set(0, close ? angle : Math.atan2(-x, 5 - z), 0)
        dummy.scale.setScalar(size)
        dummy.updateMatrix()
        if (close) {
          near.forEach((m) => m.setMatrixAt(nc, dummy.matrix))
          nc++
        }
        // The full-model foliage bake fills the fine needles removed from the near LOD.
        dummy.rotation.y = Math.atan2(-x, 5 - z)
        dummy.updateMatrix()
        far.setMatrixAt(fc++, dummy.matrix)
      }
      for (const m of near) {
        m.count = nc
        m.instanceMatrix.needsUpdate = true
      }
      far.count = fc
      far.instanceMatrix.needsUpdate = true
    },
    dispose() {
      disposed = true
      textures.forEach((t) => t.dispose())
    },
  }
}
