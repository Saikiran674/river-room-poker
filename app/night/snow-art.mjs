import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Sky } from 'three/addons/objects/Sky.js'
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
export function skyDome(scene) {
  const sky = new Sky()
  sky.scale.setScalar(1800)
  scene.add(sky)
  const u = sky.material.uniforms
  u.turbidity.value = 3.5
  u.rayleigh.value = 1.8
  u.mieCoefficient.value = 0.006
  u.mieDirectionalG.value = 0.82
  u.sunPosition.value.set(-0.64, 0.28, -0.72).normalize()
  // Thin high cloud layer. World-space noise avoids clouds sliding with the camera.
  const clouds = new T.Mesh(
    new T.PlaneGeometry(2800, 2800),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: { value: 0 } },
      vertexShader:
        'varying vec2 p;void main(){p=uv*12.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){vec2 q=p+vec2(time*.0004,0.);float a=n(q)*.55+n(q*2.1)*.25+n(q*4.2)*.13+n(q*8.4)*.07;float edge=smoothstep(.5,.68,a);gl_FragColor=vec4(mix(vec3(.66,.75,.83),vec3(1.,.93,.8),a),edge*.6);}`,
    }),
  )
  clouds.rotation.x = -Math.PI / 2
  clouds.position.y = 720
  scene.add(clouds)
  return { update: (t) => (clouds.material.uniforms.time.value = t) }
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
  const g = new T.PlaneGeometry(2600, 1150, 300, 150)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    // Separate broad peaks taper to the base on every side, avoiding a sheer rectangular horizon.
    let peak = 0
    for (const [px, pz, height, width] of [
      [-790, -50, 440, 320],
      [-290, -160, 510, 350],
      [330, -90, 590, 400],
      [920, 40, 410, 310],
    ]) {
      const radius = Math.hypot((x - px) / width, (z - pz) / (width * 0.8))
      peak = Math.max(peak, height * Math.exp(-radius * radius * 1.3))
    }
    const edge =
      Math.max(0, 1 - Math.pow(Math.abs(z) / 575, 4)) *
      Math.max(0, 1 - Math.pow(Math.abs(x) / 1300, 8))
    const ridges =
      fbm(x * 0.009, z * 0.009) * 45 + fbm(x * 0.025, z * 0.025) * 12
    const y = (peak + ridges * Math.min(1, peak / 100)) * edge
    p.setY(i, y)
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, mat)
  m.position.set(0, -145, -1050)
  return m
}
function needleTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const c = canvas.getContext('2d')
  // An original branch atlas with individually drawn needles and powder along its upper edge.
  c.lineCap = 'round'
  c.strokeStyle = '#665c48'
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(20, 145)
  c.quadraticCurveTo(260, 120, 490, 132)
  c.stroke()
  for (let j = 0; j < 48; j++) {
    const x = 25 + j * 9.4,
      y = 132 + Math.sin(j * 0.4) * 8,
      length = (1 - j / 59) * 66
    for (const side of [-1, 1]) {
      const ex = x + 25,
        ey = y + side * length
      c.strokeStyle = '#495a4f'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(ex, ey)
      c.stroke()
      for (let k = 0; k < 18; k++) {
        const f = k / 18,
          px = x + (ex - x) * f,
          py = y + (ey - y) * f
        for (const s of [-1, 1]) {
          c.strokeStyle = ['#314b43', '#52675b', '#77877b', '#a2afa3'][
            Math.floor(hash(j * 100 + k * 2 + s) * 4)
          ]
          c.lineWidth = 1 + hash(j + k)
          c.beginPath()
          c.moveTo(px, py)
          c.lineTo(
            px + s * (8 + hash(j * 31 + k) * 10),
            py + side * (4 + hash(j * 7 + k) * 7),
          )
          c.stroke()
        }
      }
    }
  }
  for (let j = 0; j < 100; j++) {
    const x = 25 + hash(j * 13) * 450,
      y = 115 + (hash(j * 29) - 0.5) * 36
    c.fillStyle = ['#dce7ed', '#c9d7df', '#f5f5ee'][j % 3]
    c.beginPath()
    c.ellipse(
      x,
      y,
      5 + hash(j * 5) * 15,
      2 + hash(j * 9) * 5,
      -0.15,
      0,
      Math.PI * 2,
    )
    c.fill()
  }
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function forest(scene, count, timeUniform) {
  const texture = needleTexture(),
    mat = new T.MeshStandardMaterial({
      map: texture,
      alphaTest: 0.3,
      side: T.DoubleSide,
      roughness: 0.95,
      color: '#fff',
    })
  mat.onBeforeCompile = (s) => {
    s.uniforms.windTime = timeUniform
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float windTime;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=sin(windTime*.8+position.y*1.3+instanceMatrix[3].x)*.035*position.y/6.;',
      )
  }
  const pieces = []
  for (let level = 0; level < 17; level++) {
    const y = 0.55 + level * 0.31,
      reach = (1 - level / 18) * 2.1
    for (let j = 0; j < 7; j++) {
      const angle = (j * Math.PI * 2) / 7 + level * 2.4,
        random = hash(level * 7 + j)
      for (let cross = 0; cross < 2; cross++) {
        const g = new T.PlaneGeometry(reach * 1.7, 1.4 * (1 - level / 24), 1, 1)
        g.translate(reach * 0.65, 0, 0)
        g.rotateX(cross ? -0.55 : Math.PI / 2 - 0.35)
        g.rotateZ(-0.16 + random * 0.12)
        g.rotateY(angle)
        g.translate(0, y, 0)
        pieces.push(g)
      }
    }
  }
  const geo = mergeGeometries(pieces)
  pieces.forEach((g) => g.dispose())
  const leaves = new T.InstancedMesh(geo, mat, count),
    trunks = new T.InstancedMesh(
      new T.CylinderGeometry(0.055, 0.17, 5.6, 7),
      new T.MeshStandardMaterial({ color: '#645d50', roughness: 1 }),
      count,
    )
  leaves.castShadow = true
  leaves.receiveShadow = true
  leaves.frustumCulled = false
  trunks.castShadow = true
  trunks.frustumCulled = false
  // Match cutout shadows, rather than casting opaque rectangular branch shadows.
  leaves.customDepthMaterial = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map: texture,
    alphaTest: 0.3,
    side: T.DoubleSide,
  })
  scene.add(leaves, trunks)
  const dummy = new T.Object3D()
  return {
    set(i, x, y, z, size, angle) {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, angle, 0)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      leaves.setMatrixAt(i, dummy.matrix)
      dummy.position.y += 2.8 * size
      dummy.updateMatrix()
      trunks.setMatrixAt(i, dummy.matrix)
    },
    update(n) {
      leaves.count = trunks.count = n
      leaves.instanceMatrix.needsUpdate =
        trunks.instanceMatrix.needsUpdate = true
    },
    dispose() {
      leaves.customDepthMaterial.dispose()
    },
    draws: 2,
  }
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
