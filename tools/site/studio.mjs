// A local-only capture rig. Frames are normal Blood XR draws from the Wasm
// cartridge, with a fixed clock and without the desktop shortcuts.
import {environment,errors} from '../../tests/support.mjs'
import assert from 'node:assert/strict'
export async function studio(width=1440,height=810){
  const env=await environment()
  const page=await env.browser.newPage({viewport:{width,height}})
  const faults=errors(page)
  try{
    await page.goto(env.url+'/testing/studio.html?mode=3&closed')
    await page.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:30000})
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.ready),'yes',faults.join(' ')+' '+await page.locator('pre').textContent())
    return {
      page,
      async location(id,options={}){
        await page.evaluate(async({id,options:o})=>{
          const {x,step,S,M,store:s,company,A,flat,camera}=studio
          const {L,O}=await import('../game/ids.js')
          camera([0,1.514,.39],[0,1.182,-.82])
          s.start(o.mode??M.sandbox,o.seed??426232,id,20261224)
          if(o.open!==false)s.act(A.open)
          const v=s.v.slice()
          if(o.layout!==undefined)v[s.base+L.FLOOR]=o.layout
          if(o.time!==undefined){
            v[S.TIME_OF_DAY]=o.time
            const ticks=(o.mode===M.rush?1200:4200)/480
            v[S.ELAPSED]=Math.max(0,Math.ceil((o.time+120)%1440*ticks)-Math.floor((o.frames??29)/3))
          }
          if(o.weather!==undefined)v[S.WEATHER]=o.weather
          if(o.guest!==undefined)v[S.SHOPPER]=o.guest
          if(o.staff!==undefined)v[s.base+L.STAFF]=o.staff
          if(o.products) {
            v[S.LINES]=o.products.length
            o.products.forEach((sku,i)=>{v[O.SKU+i]=sku;v[O.COOKED+i]=1})
          }
          if(!s.restore(v))throw Error('Invalid setup '+id)
          if(o.incident!==undefined)s.act(A.incident,o.incident)
          step(0)
          for(let i=0;i<(o.frames??29);i++)step(1/30)
          await company.wait()
          if(!o.running)s.act(A.pause,1)
          step(0)
          if(o.time!==undefined&&s.v[S.TIME_OF_DAY]!==o.time&&!o.running){
            const local=s.v.slice()
            local[S.TIME_OF_DAY]=o.time
            s.restore(local);s.act(A.pause,1);step(0);await company.wait()
          }
        },{id,options})
      },
      async frame(view,advance=0,type='image/jpeg',quality=.94){
        const url=await page.evaluate(async({view,advance,type,quality})=>{
          const {camera,render,canvas,step,company}=studio
          if(view)camera(view.slice(0,3),view.slice(3,6),view[6])
          step(advance)
          await company.wait()
          render(0)
          return canvas.toDataURL(type,quality)
        },{view,advance,type,quality})
        return Buffer.from(url.slice(url.indexOf(',')+1),'base64')
      },
      async close(){await env.close();assert.deepEqual(faults,[])}
    }
  }catch(error){await env.close();throw error}
}
