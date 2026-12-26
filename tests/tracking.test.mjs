import assert from 'node:assert/strict'
import test from 'node:test'
import * as abi from '../dist/engine/abi.js'
import {A,HIT} from '../dist/game/ids.js'
import {usingStore} from './cartridge.mjs'

// Feed the same hand records the WebXR host writes, including the last
// known poses and live gamepad values when neither space can be located.
function checkout(t) {
  const s=usingStore(t)
  s.command(A.open)
  s.vr=true
  const f=s.input,left=f.subarray(abi.IN_HANDS,abi.IN_HANDS+abi.HAND_STRIDE)
  f[abi.IN_MODE]=abi.MODE_VR
  f[abi.IN_DEVICE]=abi.DEVICE_QUEST
  f[abi.IN_VIEW_COUNT]=2
  f.set([0,1.6,0,0,0,0,1],abi.IN_HEAD)
  left[abi.HAND_KIND]=abi.HAND_CONTROLLER
  left[abi.HAND_TRACKED]=abi.TRACKED_AIM|abi.TRACKED_GRIP
  const belt=[-.308,1.055,-.614,0,0,0,1]
  left.set(belt,abi.HAND_GRIP)
  left.set(belt,abi.HAND_AIM)
  s.frames(5,.01)
  return {s,f,left,belt}
}

test('a deflected stick stops with both poses missing and works with either pose',t=>{
  const {s,f,left}=checkout(t)
  // Look along the counter so the counter itself cannot arrest the walk.
  f.set([0,-Math.SQRT1_2,0,Math.SQRT1_2],abi.IN_HEAD+3)
  const x=n=>{s.frames(n,.01);return s.x.input[abi.IN_HEAD]}
  left[abi.HAND_STICK_Y]=-1
  assert.ok(x(12)>.1)
  left[abi.HAND_TRACKED]=0
  const settled=x(35)
  assert.equal(x(55),settled)
  left[abi.HAND_TRACKED]=abi.TRACKED_AIM
  const aimed=x(15)
  assert.ok(aimed>settled+.1)
  left[abi.HAND_TRACKED]=abi.TRACKED_GRIP
  assert.ok(x(15)>aimed+.1)
})

test('a controller must be tracked and rearmed to press a shortcut or grab a product',t=>{
  const {s,left}=checkout(t)
  const step=buttons=>{
    left[abi.HAND_BUTTONS]=buttons
    s.frames(1,.01)
    return [s.aim[1],s.aim[6]]
  }
  assert.equal(s.aim[0],100)
  left[abi.HAND_TRACKED]=0
  assert.deepEqual(step(abi.BTN_PRIMARY),[0,-1])
  assert.deepEqual(step(abi.BTN_SECONDARY),[0,-1])
  assert.deepEqual(step(abi.BTN_SQUEEZE),[0,-1])
  left[abi.HAND_TRACKED]=abi.TRACKED_GRIP
  assert.deepEqual(step(abi.BTN_SQUEEZE),[0,-1])
  step(0)
  assert.deepEqual(step(abi.BTN_PRIMARY),[HIT.terminal,-1])
  assert.deepEqual(step(abi.BTN_SECONDARY),[HIT.menu,-1])
  assert.deepEqual(step(abi.BTN_SQUEEZE),[0,100])
})

test('a short gap keeps a continuous grip but a second press cannot continue the old one',t=>{
  for(const digital of [false,true]){
    const {s,left}=checkout(t)
    const grip=(tracked,value)=>{
      left[abi.HAND_TRACKED]=tracked
      if(digital)left[abi.HAND_BUTTONS]=value?abi.BTN_SQUEEZE:0
      else left[abi.HAND_TRIGGER]=value
      s.frames(2,.01)
      return s.aim[6]
    }
    assert.equal(grip(abi.TRACKED_GRIP,1),100)
    grip(0,.4) // Partially relaxing the trigger still counts as holding.
    assert.equal(grip(abi.TRACKED_AIM,1),100)
    grip(0,0)
    grip(0,1)
    assert.equal(grip(abi.TRACKED_GRIP,1),-1)
    grip(abi.TRACKED_GRIP,0)
    assert.equal(grip(abi.TRACKED_GRIP,1),100)
  }
})

test('a transient pointer can pick up an item without inheriting a lost controller’s stick or buttons',t=>{
  const {s,f,left,belt}=checkout(t)
  left[abi.HAND_TRACKED]=0
  left[abi.HAND_BUTTONS]=abi.BTN_PRIMARY|abi.BTN_TRIGGER
  left[abi.HAND_STICK_X]=1
  s.frames(40,.01)
  f.set([abi.POINTER_LEFT,...belt],abi.IN_POINTERS)
  s.frames(1,.01)
  assert.deepEqual([s.aim[1],s.aim[6]],[0,100])
  s.frames(12,.01)
  assert.equal(s.x.input[abi.IN_HEAD],0)
  f[abi.IN_POINTERS]=abi.POINTER_NONE
  s.frames(1,.01)
  assert.equal(s.aim[6],-1)
  // Lifting the pointer did not release the controller's trigger or X.
  left[abi.HAND_TRACKED]=abi.TRACKED_AIM
  s.frames(1,.01)
  assert.deepEqual([s.aim[1],s.aim[6]],[0,-1])
})
