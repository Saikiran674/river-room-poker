import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { floatGeometry, disposeModel } from './snow-models.mjs'
export function snowRocks(scene, count) {
  const roots = Array.from({ length: count }, () => {
    const root = new T.Group()
    scene.add(root)
    return { root }
  })
  let disposed = false
  const ready = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('/summit/models/alpine-boulder.glb')
    .then((g) => {
      if (disposed) {
        disposeModel(g.scene)
        return
      }
      g.scene.updateMatrixWorld(true)
      const bounds = new T.Box3().setFromObject(g.scene),
        size = bounds.getSize(new T.Vector3()),
        center = bounds.getCenter(new T.Vector3()),
        scale = 2.7 / Math.max(size.x, size.z)
      const norm = new T.Matrix4()
        .makeScale(scale, scale, scale)
        .multiply(
          new T.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z),
        )
      g.scene.traverse((o) => {
        if (!o.isMesh) return
        const geo = floatGeometry(o.geometry)
          .applyMatrix4(o.matrixWorld)
          .applyMatrix4(norm)
        o.geometry.dispose()
        o.material.roughness = 0.9
        o.material.onBeforeCompile = (s) => {
          s.vertexShader = s.vertexShader
            .replace(
              '#include <common>',
              '#include <common>\nvarying vec3 rockNormal;',
            )
            .replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nrockNormal=normal;',
            )
          s.fragmentShader = s.fragmentShader
            .replace(
              '#include <common>',
              '#include <common>\nvarying vec3 rockNormal;',
            )
            .replace(
              '#include <color_fragment>',
              '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.94,1.),smoothstep(.25,.65,normalize(rockNormal).y)*.96);',
            )
        }
        for (const { root } of roots) {
          const mesh = new T.Mesh(geo, o.material)
          mesh.castShadow = mesh.receiveShadow = true
          root.add(mesh)
        }
      })
    })
  return {
    roots,
    ready,
    dispose() {
      disposed = true
    },
  }
}
