import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { hash } from './snow.mjs'
export function snowEffects(renderer, scene, camera, reducedMotion) {
  const composer = new EffectComposer(renderer),
    render = new RenderPass(scene, camera)
  const bloom = new UnrealBloomPass(new T.Vector2(640, 360), 0.085, 0.2, 2.5)
  const grade = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      speed: { value: 0 },
      motion: { value: 1 },
    },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float speed;uniform float motion;varying vec2 vUv;
 void main(){vec2 radial=vUv-vec2(.5,.48);float edge=smoothstep(.16,.65,length(radial));vec2 blur=radial*speed*.007*edge*motion;
 vec3 col=texture2D(tDiffuse,vUv).rgb*.5;col+=(texture2D(tDiffuse,vUv+blur).rgb+texture2D(tDiffuse,vUv-blur).rgb)*.25;
 float lum=dot(col,vec3(.2126,.7152,.0722));col*=mix(vec3(.96,.99,1.035),vec3(1.015,1.01,.99),smoothstep(.1,1.2,lum));col=mix(vec3(lum),col,1.025);col*=1.-smoothstep(.34,.78,length(radial))*.055;gl_FragColor=vec4(col,1.);}`,
  })
  composer.addPass(render)
  composer.addPass(bloom)
  composer.addPass(grade)
  composer.addPass(new OutputPass())
  const size = new T.Vector2()
  let width = 0,
    height = 0,
    pixelRatio = 0
  const count = 220,
    positions = new Float32Array(count * 3),
    geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying float fade;void main(){vec4 p=modelViewMatrix*vec4(position,1.);fade=clamp((-p.z-1.)/5.,0.,1.)*clamp((75.+p.z)/25.,0.,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(14./max(1.,-p.z),1.,3.);}',
    fragmentShader:
      'varying float fade;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(.9,.95,1.,(1.-r)*fade*.36);}',
  })
  const snowfall = new T.Points(geo, mat)
  snowfall.frustumCulled = false
  scene.add(snowfall)
  return {
    setQuality(next) {
      // Canvas antialiasing does not cover post-processing render targets.
      const samples = Math.min(
        renderer.capabilities.maxSamples,
        next === 'high' ? 4 : next === 'balanced' ? 2 : 0,
      )
      for (const target of [composer.renderTarget1, composer.renderTarget2]) {
        if (target.samples !== samples) {
          target.samples = samples
          target.dispose()
        }
      }
      bloom.enabled = next === 'high'
      grade.uniforms.motion.value = reducedMotion || next === 'low' ? 0 : 1
      geo.setDrawRange(0, next === 'low' ? 50 : next === 'high' ? 220 : 120)
    },
    render(c, time) {
      renderer.getSize(size)
      const ratio = renderer.getPixelRatio()
      if (width !== size.x || height !== size.y || ratio !== pixelRatio) {
        width = size.x
        height = size.y
        pixelRatio = ratio
        composer.setPixelRatio(ratio)
        composer.setSize(width, height)
      }
      grade.uniforms.speed.value = Math.min(1, c.v / 31)
      for (let i = 0; i < count; i++) {
        positions[i * 3] =
          (hash(i * 17) - 0.5) * 46 +
          Math.sin(time * 0.0004 + i) * 1.2 +
          c.x * 0.3
        positions[i * 3 + 1] =
          ((((hash(i * 31) * 18 - time * 0.0009) % 18) + 18) % 18) - 2
        positions[i * 3 + 2] =
          ((((hash(i * 13) * 80 + c.d) % 80) + 80) % 80) - 70
      }
      geo.attributes.position.needsUpdate = true
      composer.render()
    },
    dispose() {
      composer.passes.forEach((p) => p.dispose?.())
      composer.dispose()
    },
  }
}
