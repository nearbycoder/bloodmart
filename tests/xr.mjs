import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {errors} from './support.mjs'
import {student} from './student.mjs'
import {Q,S,M,PH,WORDS,HIT} from '../dist/game/ids.js'

export const iwer=readFileSync(new URL('../node_modules/iwer/build/iwer.min.js',import.meta.url),'utf8')

// Approximate the platform surfaces. The emulator supplies poses to WebXR,
// never directly to the game. No debug hooks are shipped to players.
export function rig(hands){
  const hardware=hands?{
    name:'Android XR',supportedSessionModes:['inline','immersive-vr'],
    supportedFeatures:['viewer','local','local-floor','hand-tracking','unbounded'],
    supportedFrameRates:[],isSystemKeyboardSupported:true,
    internalNominalFrameRate:72,environmentBlendModes:{'immersive-vr':'opaque'},
    interactionMode:'world-space',userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36'
  }:IWER.metaQuest3
  const device=window.device=new IWER.XRDevice(hardware)
  device.installRuntime({forceInstall:true})
  device.position.set(0,1.6,0)
  if(hands){
    device.primaryInputMode='hand'
    for(const key of ['frameRate','supportedFrameRates','updateTargetFrameRate'])delete XRSession.prototype[key]
    for(const side of ['left','right'])device.hands[side].inputSource.profiles.splice(0,10,'generic-hand-select-grasp','generic-hand-select','generic-hand')
  }
  const request=navigator.xr.requestSession.bind(navigator.xr)
  navigator.xr.requestSession=async(...args)=>{
    const session=window.session=await request(...args)
    const floor=await session.requestReferenceSpace('local-floor')
    window.stereo=0
    session.requestAnimationFrame(function tick(time,frame){
      if(frame.getViewerPose(floor)?.views.length===2)window.stereo++
      session.requestAnimationFrame(tick)
    })
    return session
  }
  const right=hands?device.hands.right:device.controllers.right
  right.quaternion.set(0,0,0,1)
  window.hand=right
  window.other=hands?device.hands.left:device.controllers.left
  window.squeezeOther=v=>hands?other.setPinchValueImmediate(v):other.updateButtonValue('trigger',v)
  window.aim=(controller,p,target)=>{
    controller.position.set(...p)
    const d=p.map((x,i)=>target[i]-x)
    const [x,y,z]=d.map(k=>k/Math.hypot(...d)),w=1-z,l=Math.hypot(y,x,w)
    controller.quaternion.set(y/l,-x/l,0,w/l)
  }
  window.point=(x,y,z)=>{
    right.position.set(x,y,z)
  }
  window.trigger=v=>hands?right.setPinchValueImmediate(v):right.updateButtonValue('trigger',v)
  window.heldTarget=()=>{
    const {e,h}=game,q=e.blood_alloc(64,16)>>>0
    e.mart_aim(h,q,16)
    const held=new Float32Array(e.memory.buffer,q,16)[6]
    e.blood_free(q,64,16)
    return held
  }
  window.waitViews=count=>new Promise(resolve=>{
    function tick(){
      if(--count<=0)resolve()
      else session.requestAnimationFrame(tick)
    }
    session.requestAnimationFrame(tick)
  })
}
// Someone who has done the training puts the headset on: no lesson, no menu,
// just the store. They open it and ring up one item by hand.
export async function headset(env,hands){
  const page=await env.browser.newPage({viewport:{width:640,height:384}})
  const faults=errors(page)
  page.setDefaultTimeout(18000)
  try{
    await page.addInitScript(()=>localStorage.setItem('bloodmart/1/trained','1'))
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode=career')
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    assert.equal(await page.locator('#hud').isVisible(),false)
    if(!hands)assert.equal(await page.evaluate(()=>session.frameRate),90)
    const state=()=>page.evaluate(S=>{const {id,v}=look();return {id,mode:v[S.MODE],ui:v[S.UI],phase:v[S.PHASE]}},S)
    assert.deepEqual(await state(),{id:Q.sign,mode:M.career,ui:0,phase:PH.closed})
    await page.evaluate(()=>study())
    assert.equal((await state()).id,Q.scan)
    await page.evaluate(()=>study())
    assert.equal((await state()).ui,0)
    await page.evaluate(()=>session.end())
    await page.waitForSelector('#hud',{state:'visible'})
    await page.waitForSelector('#loading',{state:'hidden'})
    await page.locator('#tray').waitFor({state:'visible',timeout:3500})
    const task=await page.locator('#action').textContent()
    assert.match(task,/Scan Ruckus/)
    assert.deepEqual(faults,[])
    console.log('✓ WebXR',hands?'hands, pinch, scan and bag, no frame rate API':'Quest 3, controller scan and bag','→',task)
  }catch(error){
    console.error(faults,await page.locator('body').innerText().catch(()=>''))
    throw error
  }finally{await page.close()}
}

async function nightShift(env,hands,save,play){
  const page=await env.browser.newPage({viewport:{width:800,height:480}}),faults=errors(page)
  try{
    await page.addInitScript(({key,save})=>{
      localStorage.setItem('bloodmart/1/trained','1')
      localStorage.setItem(key,save)
    },{key:'bloodmart/1/'+M.night,save})
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode=night')
    await page.getByRole('button',{name:/Resume shift/}).click()
    await page.evaluate(height=>device.position.set(0,height,0),hands?1.79:1.18)
    const enter=async()=>{
      await page.evaluate(()=>window.stereo=0)
      await page.locator('#vr').click()
      await page.waitForFunction(()=>window.stereo>18,null,{polling:100})
    }
    await enter()
    await play(page,enter)
    assert.deepEqual(faults,[])
  }finally{await page.close()}
}

// The source, buttons and stereo viewer stay live. Only this controller's
// spaces disappear. Real WebXR continues reporting its gamepad in this case.
export async function controllerTracking(env,save){
  await nightShift(env,false,save,async page=>{
    const result=await page.evaluate(async S=>{
      const abi=await import('./engine/abi.js')
      const source=other.inputSource,pose=XRFrame.prototype.getPose
      let hidden=false
      XRFrame.prototype.getPose=function(space,...args){
        if(hidden&&(space===source.gripSpace||space===source.targetRaySpace))return null
        return pose.call(this,space,...args)
      }
      const press=async(value,frames)=>{squeezeOther(value);await waitViews(frames)}
      const {from}=look()
      aim(other,[from[0]*.72,from[1]+.24,from[2]+.38],from)
      await waitViews(14)
      hidden=true;await waitViews(2);await press(1,2)
      hidden=false;await waitViews(10)
      const blind=look().v[S.VERIFIED]
      await press(0,5);await press(1,5);await press(0,10)
      const approved=look().v[S.VERIFIED]

      const item=look(),home=item.from
      const distance=()=>Math.hypot(...look().from.map((x,i)=>x-home[i]))
      aim(other,[home[0],item.to[1]+.33,item.to[2]+.35],home)
      await waitViews(12)
      const before=stereo
      hidden=true;await waitViews(25);await press(1,20)
      const f=new Float32Array(game.e.memory.buffer,input>>>0,abi.IN_WORDS)
      const unseen=Array.from(session.inputSources).includes(source)&&stereo>before&&
        f[abi.IN_HANDS+abi.HAND_KIND]===abi.HAND_CONTROLLER&&f[abi.IN_HANDS+abi.HAND_TRACKED]===0&&
        f[abi.IN_HANDS+abi.HAND_TRIGGER]===1
      const ghost=distance()
      hidden=false;await waitViews(16)
      const closed=distance()
      await press(0,6);await press(1,6)
      other.position.set(home[0],item.to[1]+.64,item.to[2]+.35)
      await waitViews(24)
      hidden=true;await waitViews(2)
      hidden=false;await waitViews(10)
      const held=distance()
      hidden=true;await waitViews(40)
      const cancelled=distance()
      hidden=false;await waitViews(10);await press(0,8)
      await study();await study()

      const card=look(),sales=[],grips=[]
      aim(other,[card.from[0],card.from[1]+.18,card.from[2]+.38],card.from)
      await waitViews(14)
      // A new invisible tap, a hidden release and a hidden second press.
      hidden=true;await waitViews(14);await press(1,4);await press(0,4)
      hidden=false;await waitViews(8);sales.push(look().v[S.SALES])
      await press(1,4);grips.push(heldTarget());hidden=true;await press(0,3)
      hidden=false;await waitViews(8);sales.push(look().v[S.SALES])
      await press(1,4);grips.push(heldTarget());hidden=true;await press(0,3);await press(1,2)
      hidden=false;await waitViews(4);grips.push(heldTarget());await press(0,6)
      sales.push(look().v[S.SALES])
      // A long outage ends with the trigger still down over the pad.
      await press(1,24);grips.push(heldTarget());hidden=true;await waitViews(40)
      grips.push(heldTarget())
      other.quaternion.set(0,0,0,1)
      other.position.set(card.to[0],card.to[1],card.to[2]-.04)
      hidden=false;await waitViews(16);await press(0,10)
      sales.push(look().v[S.SALES])
      XRFrame.prototype.getPose=pose
      for(let i=0;i<5&&look().v[S.SERVED]===0;i++)await study()
      await waitViews(43)
      const {v}=look()
      return {unseen,blind,approved,ghost,closed,held,cancelled,task:card.id,grips,sales,
        paid:[v[S.SALES],v[S.CARDS],v[S.SCANS],v[S.SERVED],v[S.PRINTED]]}
    },S)
    assert.ok(result.unseen,'the trigger and viewer remained live while both poses were lost')
    assert.deepEqual([result.blind,result.approved],[0,1])
    assert.ok(result.ghost<.005&&result.closed<.005&&result.held>.2&&result.cancelled<.005,JSON.stringify(result))
    assert.equal(result.task,Q.swipe)
    assert.deepEqual(result.grips,[HIT.cash,HIT.cash,-1,HIT.cash,-1])
    assert.deepEqual(result.sales,[0,0,0,0])
    assert.deepEqual(result.paid,[978,1,2,1,1])
  })
  console.log('✓ Connected controller without poses cannot approve an ID, grab or pay until tracked and rearmed')
}

// Night two, rain, two groceries and a card. Disconnecting an input and
// leaving the entire immersive session exercise different cancellation paths.
export async function reentry(env,hands,save){
  await nightShift(env,hands,save,async(page,enter)=>{
    const grip=await page.evaluate(async S=>{
      const {from,to,v}=look(),p=[from[0],to[1]+.33,to[2]+.35]
      const distance=()=>Math.hypot(...look().from.map((k,i)=>k-from[i]))
      aim(other,p,from);await waitViews(10)
      squeezeOther(1);await waitViews(32)
      const picked=distance()
      other.connected=false;await waitViews(2)
      other.connected=true;squeezeOther(1);await waitViews(10)
      const brief=distance()
      other.connected=false;await waitViews(42)
      const lost=distance()
      other.connected=true;squeezeOther(1);await waitViews(24)
      const closed=distance()
      squeezeOther(0);await waitViews(10)
      squeezeOther(1);await waitViews(28)
      return {from,picked,brief,lost,closed,fresh:distance(),order:v[S.SERIAL],day:v[S.DAY]}
    },S)
    assert.equal(grip.day,2)
    assert.ok(grip.picked>.2 && grip.brief>.2 && grip.fresh>.2,JSON.stringify(grip))
    assert.ok(grip.lost<.005 && grip.closed<.005,JSON.stringify(grip))
    await page.evaluate(()=>session.end())
    await page.waitForSelector('#tray[data-kind=scan]')
    await page.evaluate(()=>squeezeOther(0))
    await enter()
    const back=await page.evaluate(S=>{
      const {id,v,from}=look()
      return [id,v[S.SERIAL],v[S.SCANS],v[S.SALES],...from]
    },S)
    assert.deepEqual(back,[Q.scan,grip.order,0,0,...grip.from])
    const interrupted=await page.evaluate(async S=>{
      await study();await study()
      const {from,to,id}=look()
      aim(other,[from[0],from[1]+.18,from[2]+.38],from)
      await waitViews(15);squeezeOther(1);await waitViews(25)
      const held=heldTarget()
      // A missing viewer pose stops the entire scene, including the
      // hand timeout. The first live pose has the card right on the pad.
      const pose=XRFrame.prototype.getViewerPose
      XRFrame.prototype.getViewerPose=()=>null
      other.quaternion.set(0,0,0,1)
      other.position.set(to[0],to[1],to[2]-.04)
      await waitViews(40)
      XRFrame.prototype.getViewerPose=pose
      await waitViews(18);squeezeOther(0);await waitViews(10)
      const {v}=look()
      return [id,held,v[S.PAUSE],v[S.SCANS],v[S.SALES],v[S.PRINTED]]
    },S)
    assert.deepEqual(interrupted,[Q.swipe,HIT.cash,1,2,0,0])
    const resumed=await page.evaluate(async()=>{
      const y=device.position.y
      aim(hand,[.09,y-.16,-.218],[0,y-.057,-.552])
      await waitViews(18);trigger(1);await waitViews(6);trigger(0);await waitViews(12)
      return look().id
    })
    assert.equal(resumed,Q.swipe)
    const paid=await page.evaluate(async S=>{
      const serial=look().v[S.SERIAL]
      for(let i=0;i<8&&look().v[S.SERIAL]===serial;i++)await study()
      const {v}=look()
      return [v[S.SERIAL],v[S.SCANS],v[S.SALES],v[S.CARDS],v[S.SERVED],v[S.PRINTED]]
    },S)
    assert.deepEqual(paid,[grip.order+1,2,801,1,1,1])
  })
  console.log('✓ Rainy second night, brief and sustained tracking loss, desktop and XR re-entry, one receipt with '+(hands?'standing hands':'seated controllers'))
}
