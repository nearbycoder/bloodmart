// A whole ordinary shift by hand in the emulated headset, following the hints.
import assert from 'node:assert/strict'
import {errors} from './support.mjs'
import {iwer,rig} from './xr.mjs'
import {student} from './student.mjs'
import {Q,S,O,I,HEAD,SPAN,PH,EV,WORDS} from '../dist/game/ids.js'

export async function shift(env,hands,{mode='career',shots}={}){
  const page=await env.browser.newPage({viewport:shots?{width:1200,height:720}:{width:480,height:288}}),faults=errors(page)
  const names=Object.fromEntries(Object.entries(Q).map(([k,n])=>[n,k]))
  const read=()=>page.evaluate(S=>{const {id,v}=look();return {id,phase:v[S.PHASE],served:v[S.SERVED],lost:v[S.FAILURES],arrivals:v[S.ARRIVALS],ui:v[S.UI],scans:v[S.SCANS],tips:v[S.TIPS],patience:v[S.PATIENCE],incident:v[S.INCIDENT],given:v[S.GIVEN]+v[S.PENNIES],cooking:v[S.PROGRESS]}},S)
  let last=''
  try{
    await page.addInitScript(()=>localStorage.setItem('bloodmart/1/trained','1'))
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode='+mode)
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    if(shots)await page.evaluate(async()=>{device.quaternion.set(Math.sin(-.15),0,0,Math.cos(.15));await waitViews(20)})
    const began=Date.now()
    let stuck=0,n=0,strayed=0
    const seated=new Set([Q.scan,Q.bag,Q.swipe,Q.cash,Q.count,Q.give,Q.coins,Q.receipt])
    for(let i=0;i<240;i++){
      const now=await read()
      if(now.phase===PH.report)break
      const state=JSON.stringify({...now,patience:0})
      stuck=state===last?stuck+1:0
      last=state
      if(process.env.TRACE)console.log(names[now.id],state)
      if(shots)await page.screenshot({path:'.work/shift-'+shots+'-'+String(n++).padStart(3,'0')+'-'+names[now.id]+'.jpg',type:'jpeg',quality:82})
      assert.ok(stuck<5,'stuck on “'+names[now.id]+'” '+state)
      const before=seated.has(now.id)?await page.evaluate(()=>where()):null
      await Promise.race([page.evaluate(()=>study()),new Promise((_,no)=>setTimeout(no,20000,Error('no frames after '+names[now.id])).unref())])
      if(before){const after=await page.evaluate(()=>where());strayed=Math.max(strayed,Math.hypot(after[0]-before[0],after[2]-before[2]))}
    }
    const end=await read()
    assert.equal(end.phase,PH.report,'finishes the shift')
    // Reaching, scooping and handing things over must never count as walking.
    assert.ok(strayed<.02,'walked '+strayed.toFixed(3)+' m while working the till')
    assert.deepEqual(faults,[])
    console.log('✓ A whole '+mode+' shift with '+(hands?'bare hands':'controllers')+', '+end.served+' of '+end.arrivals+' served, '+Math.round((Date.now()-began)/1000)+'s')
  }catch(error){console.error(faults,last);throw error}
  finally{await page.close()}
}
// Hold a can clear of the glass, point the reader in the other hand at it
// twice, bag it without letting go, then pay for the two-item order.
export async function twoHands(env,hands){
  const page=await env.browser.newPage({viewport:{width:640,height:384}}),faults=errors(page)
  try{
    await page.addInitScript(()=>localStorage.setItem('bloodmart/1/trained','1'))
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode=career')
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    const result=await page.evaluate(async({S,O})=>{
      const aim=(controller,p,target)=>{
        controller.position.set(...p)
        const d=p.map((x,i)=>target[i]-x)
        const [x,y,z]=d.map(k=>k/Math.hypot(...d)),w=1-z,l=Math.hypot(y,x,w)
        controller.quaternion.set(y/l,-x/l,0,w/l)
      }
      await study()
      const can=look(),reader=[-.197,can.to[1]+.003,can.to[2]-.386]
      aim(other,[-.3,1.37,-.24],can.from)
      squeezeOther(1);await waitViews(30)
      other.position.set(-.43,1.36,-.41)
      other.quaternion.set(0,0,0,1)
      aim(hand,[-.095,1.42,-.595],reader);await waitViews(23)
      trigger(1);await waitViews(21)
      const p=[.011,1.37,-.155]
      aim(hand,p,look().from);await waitViews(32)
      aim(hand,p,[.4,1.82,-1.7]);await waitViews(20)
      aim(hand,p,look().from);await waitViews(34)
      trigger(0);await waitViews(15)
      const {v,from,to,id}=look()
      const scanned=[id,v[O.SCANNED],v[O.SCANNED+1],v[S.SCANS],v[S.DATE_LINE]]
      const pos=other.position
      pos.set(...[pos.x,pos.y,pos.z].map((x,j)=>x+to[j]-from[j]))
      await waitViews(24)
      squeezeOther(0);await waitViews(32)
      const bagged=look().v[O.BAGGED]
      await study()
      await study()
      const end=look().v
      return {scanned,bagged,paid:[end[S.SERVED],end[S.SCANS],end[S.SALES],end[S.CARDS]]}
    },{S,O})
    assert.deepEqual(result,{scanned:[Q.bag,1,0,1,329],bagged:1,paid:[1,2,614,1]})
    assert.deepEqual(faults,[])
    console.log('✓ Two-handed barcode, duplicate sweep, bag and card payment with '+(hands?'bare hands':'controllers'))
  }finally{await page.close()}
}
// One press of a key on the fuel desk, by fingertip or trigger. Shoppers only
// sometimes want petrol, so this one is told to.
export async function fuel(env,hands){
  const page=await env.browser.newPage({viewport:{width:480,height:288}}),faults=errors(page)
  try{
    await page.addInitScript(()=>localStorage.setItem('bloodmart/1/trained','1'))
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode=career')
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    for(const pump of [1,2]){
      const cue=await page.evaluate(async({S,PH,pump})=>{
        for(let i=0;i<12&&look().v[S.PHASE]!==PH.open;i++)await study()
        stage({[S.PUMP]:pump,[S.GALLONS]:7,[S.FUEL]:2660,[S.PRICE_LOCK]:0,[S.PROBLEM]:-1,[S.LOTTO]:0,[S.RESTRICTED]:0,[S.INCIDENT]:-1})
        await waitViews(20)
        const {id}=look()
        await study()
        return id
      },{S,PH,pump})
      assert.equal(cue,Q.fuel)
      await page.waitForFunction(S=>look().v[S.PRICE_LOCK]===1,S,{timeout:4000})
    }
    assert.deepEqual(faults,[])
    console.log('✓ Pumps started from the fuel desk with '+(hands?'bare hands':'controllers'))
  }finally{await page.close()}
}
// Everything that can go wrong in the store, put right by following the hints.
export async function troubles(env,hands){
  const page=await env.browser.newPage({viewport:{width:480,height:288}}),faults=errors(page)
  try{
    await page.addInitScript(()=>localStorage.setItem('bloodmart/1/trained','1'))
    await page.addInitScript({content:iwer+';('+rig.toString()+')('+hands+');('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
    await page.goto(env.url+'/play.html?mode=horror')
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    await page.evaluate(()=>study())
    for(const [name,ev] of Object.entries(EV)){
      const left=await page.evaluate(async({S,EV,ev,base,SPAN})=>{
        const expires=base+look().v[S.SITE]*SPAN
        // A later inspection needs a disposal, a trip to the bin, then a
        // final sign-off. The day-one fixture used to skip the first two.
        stage({[S.INCIDENT]:ev,[S.INCIDENT_TIME]:0,[S.CAMERA]:0,[S.KNOCKS]:0,[S.PROBLEM]:-1,[S.SPILL]:ev===EV.spill?3:0,[S.TRASH]:ev===EV.trash?1:0,
          ...(ev===EV.inspection?{[S.DAY]:2,[expires]:1}:{}),
          [S.PATIENCE]:9000,[S.MAX_WAIT]:9000,[S.ELAPSED]:0})
        await waitViews(12)
        for(let i=0;i<9&&look().v[S.INCIDENT]===ev;i++)await study()
        if(ev===EV.inspection&&(look().v[expires]||look().v[S.TRASH]))throw Error('inspection left stale goods or trash')
        return look().v[S.INCIDENT]
      },{S,EV,ev,base:HEAD+I.EXPIRES,SPAN})
      assert.notEqual(left,ev,'could not settle “'+name+'” by hand')
    }
    assert.deepEqual(faults,[])
    console.log('✓ Every kind of trouble settled with '+(hands?'bare hands':'controllers'))
  }finally{await page.close()}
}
if(import.meta.url==='file://'+process.argv[1]){
  const {environment}=await import('./support.mjs')
  const env=await environment({dist:true})
  try{await shift(env,process.argv[2]==='hands',{mode:process.argv[4],shots:process.argv[3]})}finally{await env.close()}
}
