import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { hash } from './snow.mjs'

// Smooth non-periodic terrain noise; stable across frames and quality levels.
export function noise2(x, z) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz,
    u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz)
  const a = hash(ix + iz * 109),
    b = hash(ix + 1 + iz * 109),
    c = hash(ix + (iz + 1) * 109),
    d = hash(ix + 1 + (iz + 1) * 109)
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1
}
export function fbm(x, z) {
  let value = 0,
    amp = 0.55
  for (let i = 0; i < 5; i++) {
    value += noise2(x, z) * amp
    x = x * 2.03 + 17
    z = z * 2.03 - 11
    amp *= 0.5
  }
  return value
}
export function skyDome(scene, renderer) {
  let disposed = false,
    env,
    target
  const pmrem = new T.PMREMGenerator(renderer)
  const ready = new HDRLoader()
    .loadAsync('/summit/sky/golden-hour.hdr')
    .then((texture) => {
      if (disposed) {
        texture.dispose()
        return
      }
      env = texture
      env.mapping = T.EquirectangularReflectionMapping
      target = pmrem.fromEquirectangular(env)
      scene.background = env
      scene.environment = target.texture
      scene.backgroundRotation.y = 3.0
      scene.environmentRotation.y = 3.0
      scene.backgroundIntensity = 0.6
      scene.environmentIntensity = 0.3
    })
    .finally(() => pmrem.dispose())
  return {
    ready,
    update() {},
    dispose() {
      disposed = true
      env?.dispose()
      target?.dispose()
    },
  }
}
export function loadMaterials(renderer) {
  const loader = new T.TextureLoader(),
    owned = []
  let disposed = false
  const snow = new T.MeshStandardMaterial({
      color: '#ecf2f5',
      roughness: 0.82,
    }),
    rock = new T.MeshStandardMaterial({ color: '#c4cad0', roughness: 0.96 })
  function texture(name, color = false) {
    return loader.loadAsync('/summit/' + name + '.webp').then((t) => {
      if (disposed) {
        t.dispose()
        throw Error('disposed')
      }
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      if (color) t.colorSpace = T.SRGBColorSpace
      owned.push(t)
      return t
    })
  }
  const mountain = new T.MeshStandardMaterial({
    color: '#fff',
    roughness: 0.94,
  })
  const uniforms = { snowMap: { value: null }, rockMap: { value: null } }
  mountain.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 landP;varying vec3 landN;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlandP=position;landN=normal;',
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
  varying vec3 landP;varying vec3 landN;uniform sampler2D snowMap;uniform sampler2D rockMap;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  vec3 blend=pow(abs(normalize(landN)),vec3(4.));blend/=max(.001,blend.x+blend.y+blend.z);
  vec3 r=texture2D(rockMap,landP.yz*.025).rgb*blend.x+texture2D(rockMap,landP.xz*.025).rgb*blend.y+texture2D(rockMap,landP.xy*.025).rgb*blend.z;
  float grain=texture2D(snowMap,landP.xz*.011).r;
  float cover=smoothstep(.28,.65,normalize(landN).y+(grain-.5)*.3);
  diffuseColor.rgb=mix(r*.86,vec3(.84,.90,.96)*(grain*.18+.87),cover);`,
      )
  }
  const ready = Promise.all([
    texture('snow-color', true),
    texture('snow-normal'),
    texture('rock-color', true),
  ]).then(([s, n, r]) => {
    snow.map = s
    snow.normalMap = n
    snow.normalScale.set(0.26, 0.26)
    snow.needsUpdate = true
    rock.map = r
    rock.needsUpdate = true
    uniforms.snowMap.value = s
    uniforms.rockMap.value = r
    mountain.needsUpdate = true
  })
  return {
    snow,
    rock,
    mountain,
    ready,
    dispose() {
      disposed = true
      owned.forEach((t) => t.dispose())
      snow.dispose()
      rock.dispose()
      mountain.dispose()
    },
  }
}
export function mountainRange(mat) {
  const group = new T.Group()
  // Three real geometry ranges with distinct silhouettes and atmospheric separation.
  for (let layer = 2; layer >= 0; layer--) {
    const width = 4200 + layer * 1200,
      depth = 1600
    const g = new T.PlaneGeometry(width, depth, layer === 0 ? 280 : 180, 100)
    g.rotateX(-Math.PI / 2)
    const p = g.attributes.position
    const peaks = Array.from({ length: 13 }, (_, i) => ({
      x: -width * 0.47 + i * width * 0.079 + hash(i * 41 + layer) * 130,
      z: (hash(i * 17 + layer) - 0.5) * 420,
      h: 430 + hash(i * 53 + layer) * 570,
      w: 230 + hash(i * 61 + layer) * 220,
    }))
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      let h = 0
      for (const peak of peaks) {
        const dx = x - peak.x,
          dz = z - peak.z
        const angle = Math.atan2(dz, dx)
        const radius = Math.hypot(dx / peak.w, dz / (peak.w * 0.8))
        const ribs =
          1 + Math.sin(angle * 5 + peak.x) * 0.12 + Math.sin(angle * 9) * 0.05
        h = Math.max(
          h,
          peak.h * Math.pow(Math.max(0, 1 - radius * ribs * 0.65), 1.35),
        )
      }
      const erosion =
        (1 - Math.abs(fbm(x * 0.016 + layer * 17, z * 0.012))) * 0.3 + 0.7
      const detail = fbm(x * 0.045, z * 0.036) * 18
      p.setY(i, Math.max(-20, h * erosion + detail * Math.min(1, h / 100)))
    }
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, mat)
    mesh.position.set(
      layer % 2 ? 260 : -160,
      -230 - layer * 100,
      -1500 - layer * 1250,
    )
    group.add(mesh)
  }
  return group
}
export function powderMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {},
    vertexShader:
      'attribute float life;varying float a;void main(){a=life;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp((1.-life)*120.+15.,8.,150.)/max(1.,-p.z)*5.;}',
    fragmentShader:
      'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(.93,.96,1.,pow(1.-d,2.)*a*.45);}',
  })
}
