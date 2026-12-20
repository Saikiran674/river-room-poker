import { T } from './sport-scene.mjs'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const materials = new Map()
export function paint(color, metalness = 0) {
  const key = color + metalness
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({color, roughness: metalness ? .38 : .8, metalness}))
  return materials.get(key)
}
export function block(g, x,y,z,w,h,d,color) {
  const m = new T.Mesh(new T.BoxGeometry(w,h,d), typeof color === 'string' ? paint(color) : color)
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m
}
function rounded(g,x,y,z,w,h,d,color,r=.08) {
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),paint(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m
}
function cylinder(g,x,y,z,r,h,color,rotation=0) {
  const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),paint(color));m.position.set(x,y,z);m.rotation.z=rotation;m.castShadow=true;g.add(m);return m
}
export function bake(g) {
  const batches=new Map()
  g.updateMatrixWorld(true)
  for(const m of [...g.children]) {
    if(!m.isMesh)continue
    const copy=m.geometry.clone().applyMatrix4(m.matrix)
    const geometry=copy.index?copy.toNonIndexed():copy
    if(geometry!==copy)copy.dispose()
    const key=m.material.uuid
    if(!batches.has(key))batches.set(key,{mat:m.material,geos:[]})
    batches.get(key).geos.push(geometry);g.remove(m);m.geometry.dispose()
  }
  for(const {mat,geos} of batches.values()) {
    const m=new T.Mesh(mergeGeometries(geos,false),mat);m.castShadow=true;m.receiveShadow=true;g.add(m);geos.forEach(x=>x.dispose())
  }
  return g
}
export function sign(g,text,x,y,z,w=5,bg='#134a44',color='#fff1ca') {
  const c=document.createElement('canvas');c.width=512;c.height=128
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.strokeRect(7,7,498,114)
  ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold 42px sans-serif';ctx.fillText(text,256,78,470)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:t}));m.position.set(x,y,z);g.add(m);return m
}
export function autoRickshaw(color='#087e62',number=1) {
  const g=new T.Group(),rig=new T.Group();g.add(rig)
  const yellow='#f6bf35',dark='#172d2c',chrome=paint('#bfc7ba',.65)
  rounded(rig,0,.55,.15,1.7,.3,2.8,color)
  rounded(rig,0,1.05,1.24,1.72,1.1,.3,color)
  rounded(rig,0,1.69,1.23,1.72,.6,.2,yellow)
  block(rig,0,1.76,1.35,1.03,.33,.035,dark)
  block(rig,0,1.76,1.375,.88,.23,.02,'#617c80')
  rounded(rig,0,2.09,.25,1.88,.28,2.75,yellow,.13)
  for(const x of [-.84,.84]) {
    block(rig,x,1.47,1.08,.13,1.25,.14,yellow)
    const pillar=block(rig,x,1.5,-1.02,.1,1.15,.12,yellow);pillar.rotation.x=-.17
    block(rig,x,.9,.45,.12,.55,1.45,color)
    block(rig,x*1.08,.44,.25,.16,.13,2.5,chrome)
    block(rig,x*1.15,1.55,-1.04,.24,.2,.08,dark)
    block(rig,x*.8,.99,1.415,.2,.27,.035,'#e14b39')
    block(rig,x*.8,.8,1.415,.2,.1,.035,'#ffb93d')
  }
  rounded(rig,0,.91,-1.14,1.62,.7,.28,color,.13)
  block(rig,0,1.5,-1.145,1.5,.54,.04,'#8ab6b3')
  block(rig,0,1.2,-1.21,1.64,.12,.09,yellow)
  block(rig,0,.55,-1.45,1.5,.12,.14,chrome)
  // Round headlamp, rear vents, yellow plate and a visible seated driver.
  const lamp=new T.Mesh(new T.CylinderGeometry(.19,.19,.07,20),paint('#fff4d4'));lamp.rotation.x=Math.PI/2;lamp.position.set(0,.96,-1.33);rig.add(lamp)
  for(let j=0;j<4;j++)block(rig,0,1.08-j*.07,1.411,.65,.025,.025,dark)
  block(rig,0,.62,1.42,.5,.18,.035,yellow)
  block(rig,0,.89,.6,1.2,.22,.5,dark);block(rig,0,1.1,.85,1.2,.5,.15,dark)
  block(rig,0,1,-.4,.48,.17,.45,dark)
  block(rig,0,1.35,-.35,.47,.6,.28,'#bd8649')
  const head=new T.Mesh(new T.SphereGeometry(.19,12,8),paint('#ad7048'));head.position.set(0,1.83,-.38);rig.add(head)
  const hair=new T.Mesh(new T.SphereGeometry(.195,12,8,0,Math.PI*2,0,Math.PI/2),paint('#242324'));hair.position.copy(head.position);rig.add(hair)
  for(const x of [-.25,.25]) { const arm=block(rig,x,1.42,-.6,.14,.14,.49,'#bd8649');arm.rotation.x=-.25 }
  block(rig,0,1.4,-.87,.58,.055,.055,dark)
  for(const x of [-.67,.67]) {
    for(let k=0;k<5;k++){
      const petal=new T.Mesh(new T.CircleGeometry(.042,8),paint('#fff4cd'))
      petal.position.set(x+Math.sin(k*Math.PI*2/5)*.06,.62+Math.cos(k*Math.PI*2/5)*.06,1.42);rig.add(petal)
    }
    const dot=new T.Mesh(new T.CircleGeometry(.03,8),paint('#edac34'));dot.position.set(x,.62,1.43);rig.add(dot)
  }
  bake(rig)
  sign(rig,'CHAI EXPRESS',0,1.48,1.365,1.15,'#f6bf35','#1b4d43')
  sign(rig,'CH 01 2026',0,.62,1.445,.47,'#f6bf35','#1b4d43')
  const wheels=[]
  for(const [x,z] of [[-.82,.85],[.82,.85],[0,-1.11]]) {
    const wheel=new T.Group();wheel.position.set(x,.38,z)
    cylinder(wheel,0,0,0,.36,.23,'#192627',Math.PI/2)
    cylinder(wheel,0,0,0,.19,.25,'#bfbd9f',Math.PI/2)
    for(let k=0;k<6;k++){const spoke=block(wheel,0,0,0,.27,.035,.045,dark);spoke.rotation.x=k*Math.PI/3;spoke.rotation.z=Math.PI/2}
    bake(wheel);g.add(wheel);wheels.push(wheel)
  }
  g.userData={rig,wheels}
  return g
}
const shops=['CHAI ADDA','DOSAI CORNER','CITY CYCLES','FRESH FRUIT','IRANI CAFE','FLOWER MARKET','RAJU STORES','CHAI GARAGE']
export function streetBlock(i,side) {
  const g=new T.Group(),facade=new T.Group();g.add(facade)
  const palette=['#d3946b','#6b9e96','#e1b36e','#bd7d79','#d9c9a0','#79a3a5']
  const h=6+(i%4)*1.5,w=9+(i%3),color=palette[i%palette.length]
  block(facade,0,h/2,0,w,h,7,color)
  block(facade,0,.08,4,w+1,.18,3,'#c5b29a')
  block(facade,0,3.1,3.6,w+.3,.23,.55,'#e8d7b5')
  block(facade,0,h,0,w+.35,.23,7.3,'#e8d7b5')
  block(facade,0,1.35,3.54,w-.8,2.4,.1,'#43504d')
  for(let j=0;j<10;j++)block(facade,0,.35+j*.2,3.61,w-.9,.025,.025,'#7b8880')
  for(let y=4.4;y<h-.3;y+=2.1)for(let x=-w/2+1.3;x<w/2-.5;x+=2.2) {
    block(facade,x,y,3.55,1.3,1.45,.12,'#e7d6b7')
    block(facade,x,y,3.64,1.07,1.22,.08,'#284c50')
    block(facade,x,y,3.7,.045,1.22,.03,'#b7c8b7')
    block(facade,x,y,3.7,1.07,.045,.03,'#b7c8b7')
    block(facade,x,y-.7,3.8,1.5,.12,.5,'#e7d6b7')
  }
  for(let k=0;k<8;k++) {
    const a=block(facade,-w/2+(k+.5)*w/8,2.82,4.2,w/8,.09,1.5,k%2?'#edce8d':i%2?'#b24b49':'#287367');a.rotation.x=.15
    block(facade,-w/2+(k+.5)*w/8,2.6,4.95,w/8,.25,.08,k%2?'#edce8d':i%2?'#b24b49':'#287367')
  }
  if(i%3===0){
    block(facade,0,1.5,3.67,w-.9,1.65,.07,'#213e38')
    block(facade,0,.74,3.85,w-.8,.35,.5,'#b18957')
    for(let k=0;k<5;k++){
      cylinder(facade,-3+k*1.2,1.14,3.9,.14,.3,k%2?'#e3cf9e':'#b96a3f')
      block(facade,-3+k*1.2,2.05,3.8,.5,.08,.3,'#caad73')
    }
  }
  for(let x=-w/2+.3;x<w/2;x+=.6)block(facade,x,3.8,4,.045,.9,.045,'#3b5e58')
  block(facade,0,4.2,4,w,.055,.07,'#3b5e58')
  // Rooftop water tank, shop crates and produce cart.
  cylinder(facade,w*.25,h+.7,-1,.8,1.3,'#384b4b')
  block(facade,-2,.6,4.8,1.5,1,1,'#956747')
  block(facade,1,.8,5.2,2.4,.16,1.1,'#c18f54')
  for(const x of [.1,1.9])cylinder(facade,x,.35,5.2,.3,.12,'#283c39',Math.PI/2)
  for(let k=0;k<9;k++) {
    const fruit=new T.Mesh(new T.IcosahedronGeometry(.19,0),paint(k%2?'#d69b38':'#869e40'));fruit.position.set(.15+k%3*.52,1.03,4.85+Math.floor(k/3)*.3);facade.add(fruit)
  }
  bake(facade)
  sign(g,shops[i%shops.length],0,3.5,3.85,w-.7,i%2?'#803f39':'#174f4a')
  g.rotation.y=side<0?Math.PI/2:-Math.PI/2
  return g
}
export function floweringTree(i) {
  const g=new T.Group()
  cylinder(g,0,2.2,0,.23,4.4,'#685442')
  for(let k=0;k<5;k++) {
    const m=new T.Mesh(new T.IcosahedronGeometry(1.6+(k%2)*.5,1),paint(i%3?'#7d9561':k%2?'#d48c98':'#e2a0a4'))
    m.position.set(Math.sin(k*2.4)*1.2,4.4+(k%2)*.6,Math.cos(k*2.4)*1.2);m.castShadow=true;g.add(m)
  }
  return bake(g)
}
