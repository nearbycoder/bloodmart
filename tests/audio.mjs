import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {errors} from './support.mjs'
import {iwer,rig} from './xr.mjs'
import {lines} from '../dist/game/manager.js'

// Listen at the final output and log live source starts. The offline synth
// also uses AudioBufferSourceNode, but never routes it to the player's ears.
function listen(){
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  window.masters=0
  window.starts=[]
  AudioNode.prototype.connect=function(dest,...args){
    if(this.context instanceof AudioContext&&dest===this.context.destination){
      masters++
      const meter=this.context.createAnalyser()
      meter.fftSize=4096
      connect.call(this,meter)
      const data=new Float32Array(meter.fftSize)
      window.peak=()=>{
        meter.getFloatTimeDomainData(data)
        return data.reduce((a,b)=>Math.max(a,Math.abs(b)),0)
      }
    }
    return connect.call(this,dest,...args)
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.context instanceof AudioContext){
      const key=[...bank.clips].find(([,clip])=>clip===this.buffer)?.[0]
      starts.push(key||(this.buffer.duration>30?'radio':'customer'))
    }
    return start.apply(this,args)
  }
  window.count=key=>starts.filter(k=>k===key).length
}

async function observe(page){
  await page.locator('html[data-ready=yes]').waitFor({state:'attached',timeout:30000})
  await page.locator('#loading').waitFor({state:'hidden'})
  await page.evaluate(async()=>{
    const {AudioBank}=await import('./game/audio.js'),state=AudioBank.prototype.state
    AudioBank.prototype.state=function(...args){window.bank=this;return state.apply(this,args)}
  })
  await page.waitForFunction(()=>window.bank)
  assert.ok(await page.evaluate(()=>!bank.ctx&&!masters&&!starts.length))
}

const audible=page=>page.waitForFunction(()=>bank.ctx.state==='running'&&peak()>.001)
const silent=page=>page.waitForFunction(()=>peak()<.00001)
const button=(page,name)=>page.getByRole('button',{name,exact:true}).first()
const clickTask=(page,kind)=>page.locator('#tray[data-kind="'+kind+'"] #action:enabled').click()

async function counter(page){
  await page.click('#open')
  await page.waitForFunction(()=>count('manager-till')===1)
  assert.ok((await page.locator('#alert').innerText()).includes(lines['manager-till']))
  await page.waitForFunction(()=>bank.song&&bank.song.buffer===bank.clips.get('fluorescent-hours'))
  const files=readdirSync('dist/sound').filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4))
  const decoded=await page.evaluate(async files=>{
    await bank.ready
    return files.map(k=>bank.clips.get(k)?.duration)
  },files)
  assert.ok(decoded.every(x=>x>.05&&x<=61))
  await audible(page)
  assert.ok(await page.evaluate(()=>bank.dip.gain.value<.75&&bank.shop.gain.value<.75&&peak()<1))
  assert.ok(await page.evaluate(()=>document.querySelector('#speech').getBoundingClientRect().right<document.querySelector('#vr').getBoundingClientRect().left))
  await page.keyboard.press('q')
  await page.locator('#sheet #alert').waitFor()
  assert.ok(await page.evaluate(()=>document.querySelector('#pages').getBoundingClientRect().bottom<=document.querySelector('#alert').getBoundingClientRect().top))
  await page.locator('#sheet [aria-label="Close"]').click()
  for(const kind of ['scan','bag','scan','bag','card','paid'])await clickTask(page,kind)
  await page.waitForFunction(()=>count('tip-jar')&&count('receipt'))
  await page.locator('#action').filter({hasText:'Next shopper'}).click()
  assert.deepEqual(await page.evaluate(()=>['barcode','bag','beep','receipt','tip-jar','manager-till'].map(count)),[2,2,1,1,1,1])
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await silent(page)
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await audible(page)
  // End both sides of Night Drip's rotation without waiting two real minutes.
  await page.evaluate(()=>bank.song.stop())
  await page.waitForFunction(()=>count('radio')===1)
  await page.evaluate(()=>bank.song.stop())
  await page.waitForFunction(()=>count('fluorescent-hours')===2)
  console.log('✓',files.length,'decoded MP3s, gesture unlock, speech, ducking, checkout, focus and radio rotation')
}

async function headset(page){
  for(let i=0;i<2;i++){
    await page.evaluate(()=>window.stereo=0)
    await page.locator('#vr').click()
    await page.waitForFunction(()=>stereo>8,null,{polling:100})
    await audible(page)
    if(i===0){
      await page.evaluate(()=>{
        window.pose=XRFrame.prototype.getViewerPose
        XRFrame.prototype.getViewerPose=()=>null
      })
      await page.waitForFunction(()=>bank.away&&peak()<.00001,null,{polling:60})
      await page.evaluate(()=>waitViews(20))
      await page.evaluate(()=>XRFrame.prototype.getViewerPose=pose)
      await page.waitForFunction(()=>!bank.away&&bank.paused,null,{polling:60})
    }
    // Pause the instant the flat HUD reappears, before its first animation frame.
    await page.evaluate(pause=>{
      if(pause){
        const hud=document.querySelector('#hud')
        const returned=new MutationObserver(()=>{
          if(hud.hidden)return
          returned.disconnect()
          dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'}))
        })
        returned.observe(hud,{attributes:true,attributeFilter:['hidden']})
      }
      return session.end()
    },i===1)
    await page.locator('#hud').waitFor()
    await page.locator('#loading').waitFor({state:'hidden'})
    await button(page,'Resume shift').waitFor()
    await silent(page)
    if(i===0){
      await button(page,'Resume shift').click()
      await audible(page)
    }
  }
  assert.deepEqual(await page.evaluate(()=>[masters,...['rain','cooler','awning','manager-till','receipt','tip-jar','fluorescent-hours'].map(count)]),[1,1,1,1,1,1,1,2])
  console.log('✓ Two XR entries, viewer loss, one mixer and one weather layer per sound, no checkout replay')
}

async function settings(page){
  await button(page,'Save shift').click()
  await button(page,'Restart mode').click()
  await button(page,'Start fresh').click()
  await page.click('#open')
  await page.waitForFunction(()=>count('manager-till')===2)
  assert.deepEqual(await page.evaluate(()=>[masters,...['rain','cooler','awning','manager-till','receipt','tip-jar','fluorescent-hours'].map(count)]),[1,1,1,1,2,1,1,2])
  await page.keyboard.press('p')
  await button(page,'Settings').click()
  await button(page,'Sound & play').click()
  await silent(page)
  const mix=(name,level)=>page.getByRole('group',{name,exact:true}).getByRole('button',{name:level,exact:true}).click()
  const test=()=>button(page,'Test scanner').click()
  const before=await page.evaluate(()=>count('barcode'))
  await button(page,'Mute').click()
  await page.waitForFunction(()=>bank.volume===0)
  await test()
  await mix('Music','Off')
  await mix('Voices','Off')
  await mix('Effects','Off')
  await button(page,'Unmute').click()
  await page.waitForFunction(()=>bank.volume>0)
  await test()
  assert.equal(await page.evaluate(()=>count('barcode')),before)
  await mix('Effects','50%')
  await test()
  await page.waitForFunction(n=>count('barcode')===n+1,before)
  await page.locator('#sheet [aria-label="Close"]').click()
  await page.waitForFunction(()=>bank.bus.effects.gain.value<.501&&!bank.song)
  await page.reload()
  await observe(page)
  assert.deepEqual(await page.evaluate(()=>bank.mix),{music:0,voice:0,effects:50})
  await button(page,'Resume shift').click()
  await page.evaluate(()=>bank.ready)
  await audible(page)
  assert.ok(await page.evaluate(()=>!bank.song&&!count('manager-till')&&!count('receipt')&&!count('tip-jar')&&bank.bus.voice.gain.value===0))
  console.log('✓ Fresh restart, silent pause, master mute, independent controls, scanner preview and saved preferences')
}

async function fallback(page){
  await page.tap('#open')
  await page.waitForFunction(()=>count('radio')===1)
  assert.ok((await page.locator('#alert').innerText()).includes(lines['manager-till']))
  await page.evaluate(()=>bank.ready)
  assert.ok(await page.evaluate(()=>!count('manager-till')&&!count('awning')&&count('rain')===1))
  await page.tap('#action')
  await page.waitForFunction(()=>count('beep')===1)
  await audible(page)
  assert.equal(await page.evaluate(()=>count('barcode')),0)
  assert.ok(await page.evaluate(()=>bank.song.loop))
  await page.addInitScript(()=>{window.AudioContext=undefined})
  await page.goto(new URL('play.html?mode=cashier',page.url()).href)
  await observe(page)
  await page.tap('#open')
  await page.locator('#alert').filter({hasText:lines['manager-till']}).waitFor()
  assert.ok(await page.evaluate(()=>!bank.ctx&&!masters&&!starts.length))
  console.log('✓ Touch with missing audio files, caption, synthesized radio, rain and original barcode fallback')
}

export async function sound(env){
  for(const phone of [false,true]){
    const page=await env.browser.newPage({viewport:phone?{width:390,height:844}:{width:800,height:520},hasTouch:phone,isMobile:phone})
    const faults=errors(page)
    page.setDefaultTimeout(12000)
    try{
      await page.addInitScript(listen)
      if(phone)await page.addInitScript(()=>{
        const load=window.fetch
        window.fetch=(url,...args)=>/\/(manager-till|fluorescent-hours|barcode|awning)\.mp3$/.test(url)?Promise.reject(Error('offline')):load(url,...args)
      })
      else await page.addInitScript({content:iwer+';('+rig.toString()+')(false);localStorage.setItem("bloodmart/1/trained","1")'})
      await page.goto(env.url+'/play.html?mode=career')
      await observe(page)
      if(phone)await fallback(page)
      else{
        await counter(page)
        await headset(page)
        await settings(page)
      }
      assert.deepEqual(faults,[])
    }catch(err){
      console.error(faults,await page.evaluate(()=>[window.starts?.slice(-16),window.peak?.(),document.body.innerText.slice(0,240)]))
      throw err
    }finally{await page.close()}
  }
}
