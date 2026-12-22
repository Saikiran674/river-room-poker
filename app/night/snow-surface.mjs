import * as T from 'three'
import { trail } from './snow.mjs'

export function snowSurface(material) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d'),
    texture = new T.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = texture.magFilter = T.LinearFilter
  const origin = { value: -64 },
    uniforms = { carveMap: { value: texture }, carveOrigin: origin }
  let base = -64,
    lastUpload = 0,
    previous = []
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 512, 512)
  material.roughness = 0.78
  material.envMapIntensity = 0.35
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 snowWorld;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsnowWorld=vec2(position.x,-position.z);',
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec2 snowWorld;uniform sampler2D carveMap;uniform float carveOrigin;
      float carve(vec2 p){vec2 u=vec2((p.x+40.)/80.,(p.y-carveOrigin)/256.);return texture2D(carveMap,u).r*step(0.,u.y)*step(u.y,1.);}
    `,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      float drift=.5;
      #ifdef USE_MAP
      drift=texture2D(map,snowWorld*.027+vec2(.31,.57)).r;
      #endif
      diffuseColor.rgb=vec3(.88,.92,.97)*(.78+l*.16+drift*.06);
      float trench=carve(snowWorld);
      float bank=max(carve(snowWorld+vec2(.22,0.)),carve(snowWorld-vec2(.22,0.)))-trench;
      diffuseColor.rgb*=1.-trench*.085+max(0.,bank)*.06;
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      vec2 slope=vec2(carve(snowWorld+vec2(.14,0.))-carve(snowWorld-vec2(.14,0.)),carve(snowWorld+vec2(0.,.5))-carve(snowWorld-vec2(0.,.5)));
      normal=normalize(normal+(viewMatrix*vec4(slope.x*.4,0.,-slope.y*.12,0.)).xyz);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `// Sub-pixel snow crystals fade with distance to avoid shimmer.
      float cell=fract(sin(dot(floor(snowWorld*155.),vec2(12.9898,78.233)))*43758.5453);
      float footprint=max(length(dFdx(snowWorld)),length(dFdy(snowWorld)));
      float sparkle=step(.997,cell)*max(0.,1.-footprint*25.)*pow(max(0.,normal.z),8.);
      outgoingLight+=vec3(1.,.91,.74)*sparkle*.35;
      #include <opaque_fragment>`,
      )
  }
  return {
    update(riders, time) {
      const lead = riders[0]?.d || 0,
        next = Math.floor(lead / 128) * 128 - 64
      if (next !== base) {
        if (next - base === 128) {
          ctx.drawImage(canvas, 0, 256)
          ctx.fillStyle = '#000'
          ctx.fillRect(0, 0, 512, 256)
        } else {
          ctx.fillStyle = '#000'
          ctx.fillRect(0, 0, 512, 512)
        }
        base = next
        origin.value = base
        previous = []
      }
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 1.9
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      riders.forEach((c, i) => {
        const point = [
          ((c.x + trail(c.d) + 40) / 80) * 512,
          (1 - (c.d - base) / 256) * 512,
        ]
        const old = previous[i]
        if (
          c.y < 0.08 &&
          old &&
          Math.hypot(point[0] - old[0], point[1] - old[1]) < 45
        ) {
          ctx.beginPath()
          ctx.moveTo(...old)
          ctx.lineTo(...point)
          ctx.stroke()
        }
        previous[i] = c.y < 0.08 ? point : null
      })
      if (time - lastUpload > 100) {
        texture.needsUpdate = true
        lastUpload = time
      }
    },
    dispose() {
      texture.dispose()
    },
  }
}
