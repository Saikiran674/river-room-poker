import * as T from 'three'
export { T }
export function stage(canvas, color, fog = 140) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.25
  const scene = new T.Scene()
  scene.background = new T.Color(color)
  scene.fog = new T.Fog(color, fog * 0.35, fog)
  const camera = new T.PerspectiveCamera(52, 1, 0.1, 500)
  scene.add(new T.HemisphereLight('#c2dfff', '#293128', 2))
  const sun = new T.DirectionalLight('#ffe2ae', 3)
  sun.position.set(-18, 35, 12)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    top: 35,
    bottom: -35,
    far: 100,
  })
  sun.shadow.bias = -0.001
  scene.add(sun)
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  })
  resize.observe(canvas)
  return {
    scene,
    camera,
    renderer,
    sun,
    dispose() {
      resize.disconnect()
      const geometries = new Set(),
        materials = new Set(),
        textures = new Set()
      scene.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry)
        for (const m of [o.material].flat().filter(Boolean)) {
          materials.add(m)
          for (const v of Object.values(m)) if (v?.isTexture) textures.add(v)
        }
      })
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
      renderer.dispose()
    },
  }
}
export const material = (color, roughness = 0.5, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
export function box(parent, x, y, z, w, h, d, mat) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
export function label(parent, text, x, y, z, width = 8, color = '#fff0cc') {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.font = 'bold 66px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(text, 512, 86)
  const texture = new T.CanvasTexture(c)
  const s = new T.Sprite(
    new T.SpriteMaterial({ map: texture, depthWrite: false }),
  )
  s.position.set(x, y, z)
  s.scale.set(width, width / 8, 1)
  parent.add(s)
  return s
}
