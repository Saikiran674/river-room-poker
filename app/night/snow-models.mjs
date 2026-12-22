import * as T from 'three'
// Convert quantized attributes before CPU transforms; integer writes would clip the mesh.
export function floatGeometry(source) {
  const geo = source.clone()
  for (const name of ['position', 'normal']) {
    const a = geo.getAttribute(name)
    if (!a) continue
    const values = new Float32Array(a.count * 3)
    for (let i = 0; i < a.count; i++) {
      values[i * 3] = a.getX(i)
      values[i * 3 + 1] = a.getY(i)
      values[i * 3 + 2] = a.getZ(i)
    }
    geo.setAttribute(name, new T.BufferAttribute(values, 3))
  }
  return geo
}
export function disposeModel(root) {
  const textures = new Set()
  root.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose()
      for (const m of [o.material].flat()) {
        for (const t of Object.values(m)) if (t?.isTexture) textures.add(t)
        m.dispose()
      }
    }
  })
  textures.forEach((t) => t.dispose())
}
