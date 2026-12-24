// What a frame costs: draw calls, triangles and time in a stereo Quest 3
// session, standing at the till with a queue. Run: node tests/measure.mjs
// The GPU here is the test machine's, so use it to compare builds, not to
// predict a headset. Draws and triangles are the same everywhere.
import {environment,errors} from './support.mjs'
import {iwer,rig} from './xr.mjs'
import {student} from './student.mjs'
import {Q,S,PH,WORDS} from '../dist/game/ids.js'
const env=await environment({dist:true})
const page=await env.browser.newPage({viewport:{width:1680,height:880}}),faults=errors(page)
await page.addInitScript(()=>{
  localStorage.setItem('bloodmart/1/trained','1')
  window.tally={draws:0,triangles:0}
  const p=WebGL2RenderingContext.prototype
  const count=(mode,n,k=1)=>{tally.draws++;if(mode===4)tally.triangles+=n/3*k}
  for(const [name,read] of Object.entries({
    drawElements:a=>count(a[0],a[1]),drawArrays:a=>count(a[0],a[2]),
    drawElementsInstanced:a=>count(a[0],a[1],a[4]),drawArraysInstanced:a=>count(a[0],a[2],a[3])
  })){const f=p[name];p[name]=function(...a){read(a);return f.apply(this,a)}}
})
await page.addInitScript({content:iwer+';('+rig.toString()+')(false);('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+')'})
await page.goto(env.url+'/play.html?mode=night')
await page.locator('#vr').click()
await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
const row=await page.evaluate(async()=>{
  await study();await waitViews(150)
  const views={till:[0,-.2],left:[.9,-.05],right:[-.9,-.05],behind:[3.14,-.05]},out={}
  const gl=document.querySelector('canvas').getContext('webgl2'),pixel=new Uint8Array(4)
  for(const [name,[y,p]] of Object.entries(views)){
    device.quaternion.set(Math.cos(y/2)*Math.sin(p/2),Math.sin(y/2)*Math.cos(p/2),-Math.sin(y/2)*Math.sin(p/2),Math.cos(y/2)*Math.cos(p/2))
    await waitViews(20)
    costs.length=0
    const from={...tally},frames=[];let last=performance.now()
    for(let i=0;i<120;i++){await waitViews(1);const now=performance.now();frames.push(now-last);last=now}
    const sim=costs.slice().sort((a,b)=>a-b);frames.sort((a,b)=>a-b)
    out[name]={draws:Math.round((tally.draws-from.draws)/120),triangles:Math.round((tally.triangles-from.triangles)/120),
      sim:+sim[60].toFixed(2),frame:+frames[60].toFixed(1),worst:+frames[118].toFixed(1)}
  }
  return out
})
console.table(row)
console.log('draws and triangles cover both eyes; times in ms')
if(faults.length)console.log(faults)
await env.close()
