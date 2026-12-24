import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {errors} from './support.mjs'
import {student} from './student.mjs'
import {Q,S,M,PH,WORDS} from '../dist/game/ids.js'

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
  window.point=(x,y,z)=>{
    right.position.set(x,y,z)
  }
  window.trigger=v=>hands?right.setPinchValueImmediate(v):right.updateButtonValue('trigger',v)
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
