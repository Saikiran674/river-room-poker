import assert from 'node:assert/strict'
import {driver,step,gate,lengthM} from '../app/night/drive.mjs'
const left=driver();step(left,0,42)
assert(left.steer<0&&left.steer>-1,'Steering eases into a turn')
const previous=left.steer;step(left,1,42)
assert(Math.abs(left.steer)<Math.abs(previous),'Releasing steering eases it back')
const fast={...driver(),v:60};step(fast,5,42);assert(fast.v<60)
const off={...driver(),v:60,x:1.2};step(off,1,42);assert(off.v<60)
const boost=gate(0,42),turbo={...driver(),d:boost.d-.1,x:boost.x,v:60}
step(turbo,1,42);assert(turbo.boost>0)
const obstacle=gate(1,42),near={...driver(),d:obstacle.d-.1,x:obstacle.x+.35,v:60}
step(near,1,42);assert.equal(near.passes,1);assert(near.near>0)
for(let i=0;i<4;i++)step(near,1,42)
assert.equal(near.passes,1,'A single pass is counted once')
const hit={...driver(),d:obstacle.d-.1,x:obstacle.x,v:60}
step(hit,1,42);assert(hit.hit>0&&hit.v<25)
const a=driver(),b=driver(),keys=Array.from({length:1800},(_,i)=>[0,1,2,4,5,6][Math.floor(i/13)%6])
for(const k of keys)step(a,k,73)
for(let offset=0;offset<keys.length;offset+=19)for(const k of keys.slice(offset,offset+19))step(b,k,73)
assert.deepEqual(a,b,'Network batching does not change predicted physics')
assert(Number.isFinite(a.d)&&Math.abs(a.x)<=1.22)
const done={...driver(),d:lengthM};step(done,2,42);assert.equal(done.t,0)
console.log('Racing: steering inertia, release, braking, boost, collisions, close calls and deterministic network replay passed')
