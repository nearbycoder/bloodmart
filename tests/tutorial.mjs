// Play the whole training shift in an emulated headset by doing only what the
// coach says. It gets the hint's position in the room and nothing else, the
// way a new player sees an arrow. If a lesson points at the wrong place or a
// gesture stops working, this stalls and names the lesson.
import assert from 'node:assert/strict'
import {errors} from './support.mjs'
import {iwer,rig} from './xr.mjs'
import {student} from './student.mjs'
import {Q,M,S,PH,WORDS} from '../dist/game/ids.js'

export async function tutorial(env,hands,left=false){
  const page=await env.browser.newPage({viewport:process.env.CAPTURE?{width:1200,height:720}:{width:480,height:288}})
  const faults=errors(page),label=(left?'left-handed ':'')+(hands?'hands':'controllers')
  page.setDefaultTimeout(9000)
  const read=()=>page.evaluate(({S})=>{const c=look();return {id:c.id,lesson:c.v[S.LESSON],mode:c.v[S.MODE],phase:c.v[S.PHASE],ui:c.v[S.UI],served:c.v[S.SERVED],given:c.v[S.GIVEN],spill:c.v[S.SPILL],stocked:c.v[S.STOCKED],height:c.v[S.HEIGHT],arms:c.v[S.ARMS],zone:c.v[S.ZONE],from:c.from,to:c.to}},{S})
  const shot=name=>process.env.CAPTURE&&page.screenshot({path:'.work/learn-'+label+'-'+name+'.jpg',type:'jpeg',quality:88})
  const names=Object.fromEntries(Object.entries(Q).map(([k,n])=>[n,k]))
  const seen=[],began0=Date.now()
  try{
    if(left)await page.addInitScript(()=>localStorage.getItem('bloodmart/1/preferences')||localStorage.setItem('bloodmart/1/preferences','[1,2,0,0,1,1,75,0,0,0]'))
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode=career')
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    await page.evaluate(async down=>{if(down)device.quaternion.set(Math.sin(-.21),0,0,Math.cos(.21));await waitViews(20)},!!process.env.CAPTURE)
    assert.equal((await read()).mode,M.training,'the first visit in a headset starts training')
    const began=Date.now()
    let stuck=0,last=''
    for(let i=0;i<70;i++){
      const now=await read()
      assert.equal(now.ui,0,'no menu opens during '+names[now.id])
      if(now.mode!==M.training)break
      const key=names[now.id]
      if(!seen.includes(key)){seen.push(key);await shot(String(seen.length).padStart(2,'0')+'-'+key)}
      const state=JSON.stringify(now)
      stuck=state===last?stuck+1:0
      last=state
      assert.ok(stuck<4,'stuck on “'+key+'” '+state)
      if(process.env.TRACE)console.log(key,state)
      // A crash stops the headset's frames, and with them every wait.
      await Promise.race([page.evaluate(()=>study()),new Promise((_,no)=>setTimeout(no,20000,Error('no frames after “'+key+'”')).unref())])
    }
    const [half,most,worst]=await page.evaluate(()=>{const c=costs.slice(90).sort((a,b)=>a-b);return [.5,.99,.9999].map(p=>c[Math.floor(p*c.length)].toFixed(2))})
    const end=await read(),walked=await page.evaluate(()=>window.walked)
    assert.ok(walked>.35,'walked only '+walked+' m')
    assert.equal(end.mode,M.career,'graduates into career')
    assert.equal(end.phase,PH.closed)
    const taught=(await page.evaluate(()=>[...cues])).map(id=>names[id])
    for(const key of ['start','fit','fitted','reach','sign','scan','bag','swipe','cash','count','give','receipt','showId','judge','mop','unpack','stock','prepare','close','done'])assert.ok(taught.includes(key),'never taught '+key)
    await page.evaluate(()=>session.end())
    await page.waitForSelector('#hud',{state:'visible'})
    assert.deepEqual(faults,[])
    console.log('✓ Training,',label+', start to hired without a menu,',Math.round((Date.now()-began)/1000)+'s, simulation '+half+' ms, 99% '+most+', worst '+worst)
  }catch(error){
    console.error(label,faults,seen.join(' → '),await page.evaluate(()=>window.stereo).catch(()=>0),'frames in',(Date.now()-began0)/1000+'s')
    await shot('stuck').catch(()=>{})
    throw error
  }finally{await page.close()}
}
