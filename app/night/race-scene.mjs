import { T, stage, material, box, label } from './sport-scene.mjs'
import { gate, lengthM } from './drive.mjs'
import { autoRickshaw, streetBlock, floweringTree, sign } from './street-art.mjs'
const slot = (first,index,count) => first+((index-first)%count+count)%count
const center = (d) => 14 * Math.sin(d / 92) + 7 * Math.sin(d / 47)
export function raceScene(canvas, names, seat) {
  const s = stage(canvas, '#dbd3b6', 235),
    { scene, camera, renderer } = s
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,canvas.clientWidth<650?1.2:1.6))
  renderer.toneMappingExposure=1
  scene.children.find(o=>o.isHemisphereLight).intensity=1.35
  s.sun.intensity=2.3
  const skyCanvas = document.createElement('canvas')
  skyCanvas.width = 512
  skyCanvas.height = 256
  const sky = skyCanvas.getContext('2d'),
    gradient = sky.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, '#398fa3')
  gradient.addColorStop(0.4, '#a8ced0')
  gradient.addColorStop(0.52, '#ffe3b2')
  gradient.addColorStop(0.54, '#c2b6a0')
  gradient.addColorStop(1, '#8d9d82')
  sky.fillStyle = gradient
  sky.fillRect(0, 0, 512, 256)
  const environment = new T.CanvasTexture(skyCanvas)
  environment.mapping = T.EquirectangularReflectionMapping
  environment.colorSpace = T.SRGBColorSpace
  scene.environment = environment
  scene.environmentIntensity = 0.85
  scene.background = environment
  scene.fog.color.set('#dbd3b6')
  const roadCanvas = document.createElement('canvas')
  roadCanvas.width = roadCanvas.height = 128
  const rc = roadCanvas.getContext('2d')
  rc.fillStyle = '#454b50'
  rc.fillRect(0, 0, 128, 128)
  for (let j = 0; j < 3000; j++) {
    rc.fillStyle = j % 2 ? '#50565a' : '#393f44'
    rc.fillRect((j * 47) % 128, (j * 71 + Math.floor(j / 128) * 3) % 128, 1, 1)
  }
  const roadTexture = new T.CanvasTexture(roadCanvas)
  roadTexture.wrapS = roadTexture.wrapT = T.RepeatWrapping
  roadTexture.repeat.set(3, 2)
  roadTexture.colorSpace = T.SRGBColorSpace
  const asphalt = new T.MeshStandardMaterial({
      map: roadTexture,
      roughness: 0.9,
    }),
    shoulder = material('#d6c8a0'),
    white = material('#e9e6d7'),
    red = material('#b43734'),
    rail = material('#a1b7c0', 0.3, 0.65),
    curbGold=material('#e5bc53'),curbDark=material('#263e3a'),paving=material('#c8b49b'),grout=material('#ad9780')
  box(scene, 0, -0.55, -90, 700, 0.3, 600, material('#c2b9a2'))
  const segments = []
  for (let i = 0; i < 72; i++) {
    const g = new T.Group()
    scene.add(g)
    box(g, 0, -0.14, 0, 12, 0.12, 4.15, shoulder)
    box(g, 0, -0.04, 0, 10, 0.13, 4.15, asphalt)
    for (const x of [-5.05, 5.05])
      box(g, x, 0.04, 0, 0.24, 0.05, 4.05, i % 2 ? curbGold : curbDark)
    for (const x of [-1.65, 1.65]) box(g, x, 0.04, 0, 0.09, 0.02, 2, white)
    for (const x of [-6.6, 6.6]) {
      box(g, x, 0.08, 0, 2.6, 0.2, 4.15, paving)
      box(g, x, 0.19, 0, 2.5, 0.015, .035, grout)
    }
    segments.push(g)
  }
  // Batch repeated road pieces so a longer view does not cost hundreds of draw calls.
  const roadBatches = new Map()
  for (const group of segments) {
    group.visible = false
    for (const child of group.children) {
      child.updateMatrix()
      const key =
        JSON.stringify(child.geometry.parameters) + child.material.uuid
      if (!roadBatches.has(key))
        roadBatches.set(key, {
          geometry: child.geometry,
          material: child.material,
          entries: [],
        })
      roadBatches.get(key).entries.push({ group, child })
    }
  }
  for (const batch of roadBatches.values()) {
    batch.mesh = new T.InstancedMesh(
      batch.geometry,
      batch.material,
      batch.entries.length,
    )
    batch.mesh.receiveShadow = true
    batch.mesh.frustumCulled = false
    scene.add(batch.mesh)
  }
  const roadMatrix = new T.Matrix4()
  const city = Array.from({length:24},(_,i)=>{
    const side=i%2?1:-1, g=streetBlock(i,side)
    scene.add(g);return {g,side,index:Math.floor(i/2)}
  })
  const trees=Array.from({length:24},(_,i)=>{const g=floweringTree(i);scene.add(g);return g})
  const lamps=Array.from({length:14},(_,i)=>{
    const g=new T.Group();scene.add(g)
    box(g,0,3,0,.1,6,.1,material('#32565a'))
    box(g,-.65,5.9,0,1.4,.09,.1,material('#32565a'))
    box(g,-1.25,5.84,0,.5,.1,.3,material('#fff3c2'))
    return g
  })
  const metro=Array.from({length:12},()=>{
    const g=new T.Group();scene.add(g)
    box(g,0,4.1,0,.85,8.2,.85,material('#b9b3a3'))
    box(g,0,8.2,0,5.4,.7,22.3,material('#d3caba'))
    for(const x of [-2.6,2.6])box(g,x,8.8,0,.2,.7,22.3,material('#b8b1a3'))
    return g
  })
  const welcome=new T.Group();scene.add(welcome)
  for(const x of [-5.7,5.7])box(welcome,x,3.1,0,.15,6.2,.15,rail)
  sign(welcome,'CHAI CHOWK • CITY SPRINT',0,5.9,0,10)
  const roadSign=new T.Group();scene.add(roadSign)
  box(roadSign,0,2.8,0,.13,5.6,.13,rail)
  sign(roadSign,'METRO ROAD →',0,5.4,.1,4)
  const traffic = Array.from({ length: 5 }, () => {
    const g = autoRickshaw('#cf753e')
    scene.add(g)
    return g
  })
  const boosts = Array.from({ length: 5 }, () => {
    const g = new T.Group()
    scene.add(g)
    for (let j = 0; j < 4; j++)
      for (const side of [-1, 1]) {
        const b = box(
          g,
          side * 0.38,
          0.08,
          j * 0.8,
          0.85,
          0.025,
          0.18,
          new T.MeshBasicMaterial({ color: '#63ffe0' }),
        )
        b.rotation.y = side * -0.6
      }
    return g
  })
  const me = autoRickshaw('#097b62')
  scene.add(me)
  const rivals = names.map((name, i) => {
    const g = autoRickshaw(['#b84649', '#287eaa', '#c59235', '#8071a3'][i % 4])
    label(g, name, 0, 2.8, 0, 3)
    scene.add(g)
    return g
  })
  const finish = new T.Group()
  scene.add(finish)
  for (const x of [-5.7, 5.7]) box(finish, x, 3, 0, 0.3, 6, 0.3, rail)
  box(finish, 0, 5.8, 0, 12, 1, 0.3, material('#17232c'))
  label(finish, 'FINISH', 0, 5.8, 0.22, 6)
  let smoothX = 0,
    smoothD = 0,
    initialized = false,
    last = 0
  return {
    dispose: () => {
      environment.dispose()
      s.dispose()
    },
    draw(c, r, age) {
      const dt = Math.min(0.05, Math.max(0.001, (age - last) / 1000))
      last = age
      if(!initialized){smoothD=c.d;initialized=true}
      const a = 1 - Math.exp(-dt * 14)
      smoothX += (c.x * 4.3 - smoothX) * a
      smoothD += (c.d - smoothD) * a
      const origin = center(smoothD),
        first = Math.floor(smoothD / 4) - 4
      segments.forEach((g, i) => {
        const d = slot(first,i,72) * 4
        g.position.set(center(d) - origin, 0, -(d - smoothD))
        g.rotation.y = -Math.atan((center(d + 2) - center(d - 2)) / 4)
      })
      for (const batch of roadBatches.values()) {
        batch.entries.forEach(({ group, child }, i) => {
          group.updateMatrix()
          roadMatrix.multiplyMatrices(group.matrix, child.matrix)
          batch.mesh.setMatrixAt(i, roadMatrix)
        })
        batch.mesh.instanceMatrix.needsUpdate = true
      }
      city.forEach(({g,side,index})=>{
        const d=slot(Math.floor(smoothD/18)-1,index,12)*18
        g.position.set(center(d)-origin+side*12.2,0,-(d-smoothD))
        g.visible=d-smoothD<190
      })
      trees.forEach((g,i)=>{
        const d=slot(Math.floor(smoothD/20)-1,Math.floor(i/2),12)*20+8
        g.position.set(center(d)-origin+(i%2?7.5:-7.5),0,-(d-smoothD))
      })
      lamps.forEach((g,i)=>{
        const d=slot(Math.floor(smoothD/25)-1,i,14)*25
        g.position.set(center(d)-origin+6.8,0,-(d-smoothD))
      })
      metro.forEach((g,i)=>{
        const d=slot(Math.floor(smoothD/22)-1,i,12)*22
        g.position.set(center(d)-origin-19,0,-(d-smoothD))
        g.rotation.y=-Math.atan((center(d+2)-center(d-2))/4)
      })
      welcome.position.set(center(0)-origin,0,smoothD)
      welcome.visible=smoothD<30
      roadSign.position.set(center(1050)-origin+6.8,0,-(1050-smoothD))
      roadSign.visible=Math.abs(1050-smoothD)<210
      traffic.forEach((g) => (g.visible = false))
      boosts.forEach((g) => (g.visible = false))
      let ti = 0,
        bi = 0
      for (let k = Math.max(0, Math.floor((smoothD - 80) / 75)); k < 31; k++) {
        const o = gate(k, r.seed),
          ahead = o.d - smoothD
        if (ahead > 250) break
        if (ahead < -12) continue
        const g = o.turbo ? boosts[bi++] : traffic[ti++]
        if (!g) continue
        g.visible = true
        g.position.set(center(o.d) - origin + o.x * 4.3, 0, -ahead)
        g.rotation.y = -Math.atan((center(o.d + 1) - center(o.d - 1)) / 2)
      }
      me.position.set(smoothX, c.hit ? Math.sin(age * 0.08) * 0.04 : 0, 0)
      me.rotation.z = (c.x * 4.3 - smoothX) * -0.16
      me.userData.rig.position.y=Math.sin(age*.026)*.009*(c.v/60)
      me.userData.wheels.forEach(w=>w.rotation.x=-c.d/.36)
      me.rotation.y = (c.x * 4.3 - smoothX) * -0.15
      rivals.forEach((g, i) => {
        const p = r.cars[i]
        g.visible = i !== seat && Math.abs(p.d - smoothD) < 220
        g.position.set(center(p.d) - origin + p.x * 4.3, 0, -(p.d - smoothD))
      })
      finish.position.set(center(lengthM) - origin, 0, -(lengthM - smoothD))
      finish.visible = lengthM - smoothD < 260
      if(r.preview){
        camera.position.set(6+Math.sin(age*.001)*.4,3.1,7)
        camera.lookAt(-2.5,1,0)
      }else if(age<0){
        const intro=T.MathUtils.smoothstep(age,-4500,0)
        camera.position.set(smoothX+7*(1-intro),2.5+intro*1.1,-3+intro*11.5)
        camera.lookAt(smoothX,.9,-intro*14)
      }else{
        const shake=c.hit?Math.sin(age*.07)*.055:0
        camera.position.set(smoothX*.85+shake,3.6,8.5+(c.boost?.65:0))
        camera.lookAt(smoothX*.6,1.15,-22)
      }
      const fov = canvas.clientWidth < canvas.clientHeight ? 66 : 52
      camera.fov += (fov + (c.boost ? 7 : (c.v / 60) * 3) - camera.fov) * a
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    },
  }
}
