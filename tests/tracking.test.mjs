import assert from 'node:assert/strict'
import test from 'node:test'
import * as abi from '../dist/engine/abi.js'
import {A,EV,HIT,M,Q,S} from '../dist/game/ids.js'
import {hitAction} from '../dist/game/bindings.js'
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

test('a glance at the shelves does not delay a bare-handed jog down the aisle',t=>{
  const {s,f}=checkout(t)
  s.command(A.teleport,1)
  const step=time=>{
    const glance=1.4*Math.sin(time*1.7)
    f.set([0,Math.sin(glance/2),0,Math.cos(glance/2)],abi.IN_HEAD+3)
    for(const h of [0,1]){
      const hand=abi.IN_HANDS+h*abi.HAND_STRIDE,side=h?1:-1
      const swing=side*.14*Math.sin(2*Math.PI*1.18*time)
      f[hand+abi.HAND_KIND]=abi.HAND_TRACKED_HAND
      f[hand+abi.HAND_TRACKED]=abi.TRACKED_JOINTS
      // Open fingers, with the thumb clear of the index tip.
      for(let j=0;j<abi.JOINT_COUNT;j++){
        const x=j===0?0:j<5?-.073:.026*(Math.floor(j/5)-2)
        const z=j<5?.045-.03*j:-.012-.034*(j%5)
        f.set([side*(.23+x),1.08-.44*swing,-.2+swing+z,0,0,0,1,.008],
          hand+abi.HAND_JOINTS+j*abi.JOINT_STRIDE)
      }
    }
    s.frames(1,1/90)
  }
  for(let i=0;i<54;i++)step(0)
  const [x,,z]=s.x.input.slice(abi.IN_HEAD,abi.IN_HEAD+3)
  for(let i=1;i<=90;i++)step(i/90)
  assert.ok(z-s.x.input[abi.IN_HEAD+2]>.45)
  assert.ok(Math.abs(s.x.input[abi.IN_HEAD]-x)<.1)
})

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

test('the kitchen sign leads to a leaking fountain before the next hot order',t=>{
  const {s}=checkout(t)
  const follow=()=>{
    s.frames(4,.01)
    assert.equal(s.aim[12],Q.travel)
    assert.equal(s.aim[14],4)
    s.command(...hitAction(s,HIT.pin,s.aim[14]+1))
    s.frames(4,.01)
    return s.aim[12]
  }
  // Chaos opens on a soda leak with a pot pie or a hot dog still to make.
  for(const [seed,machine,station] of [[375,HIT.oven,7],[422,HIT.roller,6]]){
    s.start(M.chaos,seed,3,20261226)
    s.command(A.settings,8,1) // Keep the coach visible.
    s.command(A.open)
    assert.equal(s.v[S.INCIDENT],EV.leak)
    assert.equal(follow(),Q.fix)
    s.command(...hitAction(s,HIT.valve))
    assert.equal(follow(),Q.prepare)
    s.command(...hitAction(s,machine))
    assert.equal(s.v[S.MACHINE],station)
  }
})
