import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {errors} from './support.mjs'

const iwer=readFileSync(new URL('../node_modules/iwer/build/iwer.min.js',import.meta.url),'utf8')

// Approximate the platform surfaces. The emulator supplies poses to WebXR,
// never directly to the game. No debug hooks are shipped to players.
function rig(hands){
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
  window.point=(x,y,z)=>{
    right.position.set(x,y,z)
    right.quaternion.set(0,0,0,1)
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
export async function headset(env,hands){
  const page=await env.browser.newPage({viewport:{width:1200,height:720}})
  const faults=errors(page)
  page.setDefaultTimeout(18000)
  try{
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');'})
    await page.goto(env.url+'/play.html?mode=career')
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    assert.equal(await page.locator('#hud').isVisible(),false)
    if(!hands)assert.equal(await page.evaluate(()=>session.frameRate),90)
    await page.evaluate(async()=>{
      // Aim at Open Store on the world-space clipboard.
      point(-.208,1.825,-.32)
      // Pinch inside the pointer stabilization window to catch stale targets.
      await waitViews(5)
      trigger(1)
      await waitViews(8)
      trigger(0)
      await waitViews(15)
    })
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(hands?'hand':'quest')+'-open.jpg'})
    if(hands)await page.evaluate(async()=>{
      // The emulated index tip moves toward the thumb on pinch. Place the
      // contact at the can's surface and keep the closed fingers in reach.
      point(-.309,1.154,-.669)
      await waitViews(5)
      trigger(1)
      await waitViews(8)
      for(const x of [-.226,-.135,-.064,.025,.137]){
        point(x,1.193,-.656)
        await waitViews(4)
      }
      point(.25,1.349,-.742)
      await waitViews(6)
      point(.342,1.285,-.825)
      await waitViews(6)
      trigger(0)
      await waitViews(19)
    })
    else await page.evaluate(async()=>{
      // Pick up the first can, sweep it through the reader and let go in
      // the bag, without clicking any contextual action.
      point(-.308,1.132,-.36)
      await waitViews(4)
      trigger(1)
      await waitViews(7)
      for(const x of [-.19,-.095,0,.095]){
        point(x,1.165,-.34)
        await waitViews(3)
      }
      point(.27,1.307,-.45)
      await waitViews(4)
      point(.342,1.255,-.51)
      await waitViews(6)
      trigger(0)
      await waitViews(14)
    })
    if(process.env.CAPTURE)await page.screenshot({path:'.work/'+(hands?'hand':'quest')+'-play.jpg'})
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
