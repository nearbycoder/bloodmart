// Aim at the physical centres independently of the engine pick volumes.
// A switch installed upside down or hidden inside another housing must fail.
import {studio} from '../tools/site/studio.mjs'
import assert from 'node:assert/strict'
const rig=await studio(900,630)
const {page}=rig
try{
 const missed=[]
 for(const side of [1,-1]) {
   await rig.location(0,{mode:0,running:true})
   await page.evaluate(side=>{
     const {store:s,step,A}=studio
     s.act(A.settings,0,Number(side<0))
     for(let i=0;i<38;i++)step(1/32)
   },side)
   await page.mouse.move(450,315)
   for(const [name,bx,by,bz,heading,tilt,dy,dz,w,h,cols,rows] of [
     ['card',.366,1.035,-.257,-.32,-1.107,-.042,.051,.128,.124,4,4],
     ['keyboard',.946,.986,-.342,-.228,-Math.PI/2-.139,-.008,.05,.301,.187,5,4],
     ['fuel',1.236,1.115,-.731,-.791,-.473,-.058,.124,.253,.156,3,3]
   ]){
     for(let k=0;k<cols*rows;k++){
       const x=((k%cols+.5)/cols-.5)*w,y=dy+(.5-(Math.floor(k/cols)+.5)/rows)*h
       const z=y*Math.sin(tilt)+dz*Math.cos(tilt)
       const az=heading*side
       const target=[bx*side+x*Math.cos(az)+z*Math.sin(az),by+y*Math.cos(tilt)-dz*Math.sin(tilt),bz-x*Math.sin(az)+z*Math.cos(az)]
       const eye=[0,1.514,.39]
       await page.evaluate(({eye,target})=>{studio.camera(eye,target,.8);studio.step(1/60)},{eye,target})
       await page.mouse.down()
       const hit=await page.evaluate(async()=>{
         const {step,store}=studio
         step(1/60)
         const {HIT}=await import('../game/ids.js')
         return [Object.keys(HIT).find(key=>HIT[key]===store.aim[1])||store.aim[1],store.aim[2]]
       })
       await page.mouse.up()
       await page.evaluate(()=>studio.step(1/60))
       if(hit[0]!==name||hit[1]!==k+1)missed.push([side,name,k+1,...hit])
     }
   }
 }
 assert.deepEqual(missed,[])
 console.log('✓ All mirrored physical keypad, register and fuel keys can be pressed from the seated position')
 const feeds=await page.evaluate(async()=>{
   const {store:s,textures:{security:sec},A,renderer:r,step}=studio
   const results=[]
   for(let i=0;i<4;i++){
     s.act(A.feed,i)
     step(0)
     const record=s.v.slice()
     const before=sec.frames
     for(let n=0;n<150;n++){
       sec.update(i*5+n/60+50,true)
       if(sec.frames!==before)break
       await new Promise(requestAnimationFrame)
     }
     let min=255,max=0
     for(let j=0;j<sec.image.data.length;j+=20){
       const v=sec.image.data[j]
       min=Math.min(min,v);max=Math.max(max,v)
     }
     results.push({rendered:sec.frames>before,unchanged:s.v.every((v,k)=>v===record[k]),range:max-min,geometry:sec.view.out[10],error:r.gl.getError()})
   }
   return results
 })
 for(const lens of feeds){
   assert.ok(lens.rendered&&lens.unchanged&&lens.range>80,JSON.stringify(lens))
   assert.equal(lens.error,0)
 }
 assert.equal(new Set(feeds.map(x=>x.geometry)).size,4)
 console.log('✓ Four distinct CCTV camera passes leave the live simulation untouched')
 const misplaced=await page.evaluate(async()=>{
   const {locations}=await import('../content/world.mjs')
   const {reflectedFacade,channelLetters}=await import('../game/details.js')
   const sign=channelLetters(studio.textures.logo)
   return locations.filter(site=>{
     const map=reflectedFacade(sign,site,site.color),c=map.getContext('2d')
     // Project the frame and pane of the sliding door in street.blood
     // through the same coordinates the wet pavement samples.
     const sample=(z,h)=>c.getImageData((1-(2.46-z)/(site.plan[1]+.42))*map.width,(1-h/4)*map.height,1,1).data[0]
     const pane=sample(-.72,.72)
     return [sample(-1.54,.72),sample(.10,.72),sample(-.72,.98)].some(frame=>frame+40>pane)
   }).map(site=>site.name)
 })
 assert.deepEqual(misplaced,[])
 console.log('✓ The rain reflection lines up with the sliding door in every store')
  await rig.location(0,{mode:3,seed:3731,running:true})
  await page.mouse.move(450,315)
  const taps=[
    ['coffee',[-.183,.183],.588,.258],
    ['fountain',[-.274,-.137,0,.137,.274],.394,.202],
    ['slush',[-.189,.189],.568,.339]
  ]
  for(const [i,[name,options,h,z]] of taps.entries()){
    for(const [n,dx] of options.entries()){
      const eye=[3.27,1.514,-.91-.925*i]
      const target=[4.58-z,.993+h,eye[2]+dx]
      await page.evaluate(({eye,target})=>{studio.camera(eye,target,.97);studio.step(1/60)},{eye,target})
      await page.mouse.down()
      const hit=await page.evaluate(async()=>{
        const {step,store}=studio
        step(1/60)
        const {HIT}=await import('../game/ids.js')
        return [Object.keys(HIT).find(key=>HIT[key]===store.aim[1])||store.aim[1],store.aim[2]]
      })
      await page.mouse.up()
      await page.evaluate(()=>studio.step(1/60))
      assert.deepEqual(hit,[name,n+1])
    }
  }
  console.log('✓ Nine individual coffee, soda and slush handles select the correct nozzle')
  await page.setViewportSize({width:1344,height:840})
  await rig.location(0,{mode:5,seed:3,running:true})
  async function moveTo(zone){
    await page.evaluate(zone=>{
      const {store:s,A,step,camera,canvas}=studio
      canvas.width=1344;canvas.height=840
      camera([0,1.514,.39],[0,1.514-Math.tan(zone===3?.175:.229),-.61],1.21)
      s.act(A.teleport,zone)
      for(let i=0;i<25;i++)step(1/30)
    },zone)
  }
  const step=async(n=1)=>page.evaluate(async n=>{
    const {store:s,S,step}=studio
    for(let i=0;i<n;i++)step(1/60)
    const {hitAction,hitLabel}=await import('../game/bindings.js')
    return {stock:s.v[S.STOCKED],left:s.v[S.BOX_QTY],sku:s.v[S.BOX_ID],held:s.aim[6],hover:s.aim[2],
      label:hitLabel(s,s.aim[0],s.aim[2]),action:hitAction(s,s.aim[1],s.aim[2])}
  },n)
  await moveTo(3)
  await page.mouse.move(448,353)
  await step(2)
  await page.mouse.down()
  const first=await step()
  assert.match(first.label,/Unpack Gator Tears/)
  await page.mouse.up()
  await step()
  await page.evaluate(([a,b])=>studio.store.act(a,b),first.action)
  await step(30)
  await moveTo(2)
  await page.mouse.move(390,548)
  await step(2)
  await page.mouse.down()
  assert.equal((await step()).held,104)
  for(const [x,y] of [[451,542],[533,487],[699,451],[829,344]]){
    await page.mouse.move(x,y)
    await step(4)
  }
  await page.mouse.up()
  const after=await step(3)
  assert.equal(after.sku,61)
  assert.equal(after.stock,1)
  assert.equal(after.left,3)
  assert.equal(after.hover,61)
  console.log('✓ A physical case travels to the cooler and one bottle lands on the exact shelf under the pointer')
  await page.setViewportSize({width:1200,height:750})
  await rig.location(0,{mode:3,seed:33,running:true})
  await page.evaluate(async()=>{
    const {store:s,A,step,camera,canvas}=studio
    const {EV}=await import('../game/ids.js')
    canvas.width=1200;canvas.height=750
    s.act(A.incident,EV.inspection)
    camera([0,1.514,.39],[0,1.514-Math.tan(.393),-.61],1.21)
    s.act(A.teleport,8)
    for(let i=0;i<40;i++)step(1/30)
  })
  async function drag(points){
    const [first,...rest]=points
    await page.mouse.move(...first)
    await step(10)
    await page.mouse.down()
    await step(2)
    for(const point of rest){await page.mouse.move(...point);await step(11)}
    await page.mouse.up()
    await step(9)
    return page.evaluate(()=>{
      const {S,store:{v}}=studio
      return [v[S.SPILL],v[S.TRASH],v[S.TIDIED]]
    })
  }
  assert.deepEqual(await drag([[460,264],[635,593],[747,598],[515,581],[746,609]]),[0,6,1])
  assert.deepEqual(await drag([[675,372],[675,188]]),[0,0,2])
  console.log('✓ Dragging the mop across a spill then lifting the full bag performs both inspection chores')
  await rig.location(0,{mode:3,seed:663,running:true})
  assert.deepEqual(await page.evaluate(()=>{
    const {store:s,A}=studio
    return [s.act(A.upgrade,4),s.act(A.upgrade,5)]
  }),[true,true])
  for(const [z,x,y,pattern] of [[7,602,321,/scan|card/i],[10,223,400,/bag|hand/i]]){
    await page.evaluate(z=>{
      const {store:s,A,camera,step}=studio
      camera([0,1.514,.39],[0,1.514-Math.tan(z===7?.176:.203),-.61],1.21)
      s.act(A.teleport,z)
      for(let j=0;j<26;j++)step(1/30)
    },z)
    for(let i=0;i<2;i++){
      await page.mouse.move(x,y)
      await step(5)
      await page.mouse.down()
      const hit=await step()
      await page.mouse.up()
      await step()
      assert.match(hit.label,pattern)
      const result=await page.evaluate(([z,cmd])=>{
        const {S,store:s}=studio
        return [s.act(...cmd),s.v[z===7?S.LANE_STAGE:S.WINDOW_STAGE]]
      },[z,hit.action])
      assert.deepEqual(result,[true,i+1])
      await step(18)
    }
  }
  console.log('✓ The kiosk touchscreen and drive-through terminal each ring up a complete sale from a seat')
  await page.setViewportSize({width:1344,height:840})
  await rig.location(0,{mode:0,seed:14,running:true})
  const view=[0,1.529,.39,-.837,1.154,-.399,1.17]
  await rig.frame(view)
  await drag([[962,552],[905,551],[808,487],[665,431],[560,429],[477,416]])
  await step(38)
  const basket=()=>page.evaluate(()=>{
    const {S,store:s}=studio
    return [s.v[S.BASKET],s.v[S.SCANS]]
  })
  assert.deepEqual(await basket(),[1,0])
  await page.mouse.move(465,395)
  assert.match((await step(3)).label,/Scan Gravebolt/)
  await page.mouse.down()
  assert.equal((await step(2)).held,100)
  await page.mouse.up()
  await step(22)
  assert.deepEqual(await basket(),[0,1])
  console.log('✓ A can placed in the basket is retrievable through the rim and scans exactly once')
  await rig.location(0,{mode:3,seed:159,running:true})
  const revealed=await page.evaluate(async()=>{
    const {store:s,A,camera,canvas,company,step,renderer,render}=studio
    const {EV}=await import('../game/ids.js')
    if(!s.act(A.incident,EV.animal))throw Error('Animal did not arrive')
    camera([-.444,1.421,-.425],[-.583,1.366,-1.001],.763)
    for(let i=0;i<48;i++)step(1/30)
    await company.wait()
    const gl=canvas.getContext('webgl2')
    function read(){
      render(0)
      const buffer=new Uint8Array(288*240*4)
      gl.readPixels(canvas.width/2-144,canvas.height/2-120,288,240,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
      return buffer
    }
    const withFur=read()
    const mesh=company.poses[144*12+133]
    renderer.setSkin(mesh,null,false)
    const without=read()
    renderer.setSkin(mesh,company.cache.get(102),false)
    return withFur.reduce((n,c,i)=>n+Number(Math.abs(c-without[i])>16),0)
  })
  assert.ok(revealed>55000,'Untextured animal may have been discarded by alpha test')
  await page.mouse.move(672,420)
  await step(3)
  await page.mouse.down()
  const click=await step()
  await page.mouse.up()
  assert.match(click.label,/Crumbs/)
  assert.deepEqual(await page.evaluate(cmd=>{
    const {S,store:s}=studio
    return [s.act(...cmd),s.act(...cmd),s.v[S.LOST],s.v[S.INCIDENT]]
  },click.action),[true,false,80,-1])
  await step(202)
  console.log('✓ The raccoon is visible on the counter, takes one snack and leaves')

  await page.setViewportSize({width:1280,height:800})
  await rig.location(0,{mode:0,seed:17,running:true})
  await page.evaluate(()=>{
    const {canvas,camera}=studio
    canvas.width=1280;canvas.height=800
    camera([0,1.514,.39],[0,1.514-Math.tan(.269),-.61],1.21)
  })
  await page.mouse.move(561,421)
  assert.equal((await step(2)).label,'Hand scanner')
  await page.mouse.down()
  await step(11)
  await page.mouse.move(334,513)
  assert.equal((await step(3)).label,'Bag Ruckus')
  await page.mouse.move(655,21)
  await step(2)
  await page.mouse.up()
  assert.equal((await step()).action,null,'releasing over empty space must not trigger a second scan')
  await step(35)
  const rows=await page.evaluate(async()=>{
    const {O}=await import('../game/ids.js')
    const {S,store:{v}}=studio
    return [v[O.SCANNED],v[O.SCANNED+1],v[S.SCANS],v[S.DATE_LINE]]
  })
  assert.deepEqual(rows,[0,1,1,249])
  await page.mouse.move(561,421)
  await step(2)
  await page.mouse.down()
  await step(2)
  await page.mouse.up()
  const tap=(await step()).action
  assert.deepEqual(tap,await page.evaluate(()=>[studio.A.scan,0]),'a stationary tap still scans the next item')
  console.log('✓ A quick release of the hand scanner leaves the other product untouched')
  // Take the unscanned can around the glass and try to hide it in the bag.
  await drag([[453,523],[460,355],[785,352],[825,473]])
  const rejected=await page.evaluate(async()=>{
    const {N,O}=await import('../game/ids.js')
    const {S,store:{v}}=studio
    return [v[S.NOTE]===N.needscan,v[O.SCANNED],v[O.BAGGED]]
  })
  assert.deepEqual(rejected,[true,0,0])
  await page.mouse.move(453,523)
  assert.equal((await step(2)).label,'Scan Gravebolt')
  console.log('✓ An unscanned drop gives a warning and returns the right item to the belt')
}finally{await rig.close()}
