import assert from 'node:assert/strict'
import {environment,errors} from './support.mjs'
import {headset,reentry,controllerTracking} from './xr.mjs'
import {tutorial} from './tutorial.mjs'
import {sound} from './audio.mjs'
import {shift,fuel,troubles,twoHands} from './shift.mjs'
import {A,S,PH,M,I,HEAD} from '../dist/game/ids.js'
import {Cartridge} from './cartridge.mjs'
import {encode,decode} from '../dist/game/saves.js'
import {guide} from '../dist/game/guide.js'

const env=await environment({dist:true})

async function open(viewport,touch,check,seed){
  const page=await env.browser.newPage({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1})
  const faults=errors(page)
  page.setDefaultTimeout(8000)
  try{
    if(seed)await page.addInitScript(raw=>{
      if(!localStorage.getItem('bloodmart/1/0'))localStorage.setItem('bloodmart/1/0',raw)
    },encode(seed))
    await page.goto(env.url+'/play.html?mode=career')
    await page.waitForSelector('html[data-ready="yes"]',{state:'attached',timeout:30000})
    await page.locator('#loading').waitFor({state:'hidden'})
    const button=(name)=>page.getByRole('button',{name}).first()
    const click=async l=>{
      if(typeof l==='string')l=page.locator(l)
      if(touch){await l.tap();await tick()}
      else await l.click()
    }
    const task=kind=>page.locator('#tray[data-kind="'+kind+'"] #action:enabled').waitFor()
    const sheet=id=>page.locator('#sheet[data-page="'+id+'"]').waitFor()
    const tick=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    const slot=async(mode=0)=>decode(await page.evaluate(k=>localStorage.getItem('bloodmart/1/'+k),mode))
    await check({page,button,click,task,sheet,tick,slot})
    assert.deepEqual(faults,[])
  }catch(error){
    console.error(faults,await page.locator('body').innerText().catch(()=>''))
    throw error
  }finally{await page.close()}
}

async function desktop({page,button,click,task,sheet,tick,slot}){
  await click('#open')
  await task('scan')
  assert.match(await page.locator('#speech').innerText(),/MILO VOSS/i)
  const mouse=page.mouse
  await mouse.move(509,591)
  await page.locator('#tip').filter({hasText:/Scan Gravebolt/}).waitFor()
  await mouse.down()
  await tick()
  for(const [x,y] of [[607,631],[715,653],[829,583],[937,532]]){
    await mouse.move(x,y,{steps:7})
    await tick()
  }
  await mouse.up()
  await page.locator('#action').filter({hasText:/Scan Ruckus/}).waitFor()
  await click('#action')
  await task('bag')
  await page.keyboard.press('Space')
  await task('card')
  assert.match(await page.locator('#detail').textContent(),/6\.14/)
  await mouse.move(1093,682)
  await page.locator('#tip').filter({hasText:/Cancel lookup/}).waitFor()
  await mouse.click(1093,682)
  await tick()
  await task('card')
  await click('#action')
  await task('paid')
  await click('#action')
  await page.locator('#action').filter({hasText:'Next shopper'}).waitFor()
  await click('#action')
  await page.keyboard.press('Escape')
  await sheet('pause')
  await click(button(/Save shift/));await sheet('save')
  await click(button(/Save now/))
  const v=await slot()
  assert.equal(v[S.SHOPPER],4)
  assert.equal(v[S.SERVED],1)
  assert.equal(v[S.PRINTED],1)
  assert.equal(v[S.SALES],614)
  await page.reload()
  await sheet('pause')
  await click(button(/Resume shift/))
  await page.keyboard.press('q')
  await sheet('home')
  await click(button(/Stockroom/))
  await sheet('stock')
  await click(button(/Gravebolt/))
  await sheet('stockItem')
  await click(button(/Unpack case/))
  await click(button(/Stock Cooler/i))
  await click('#sheet [aria-label="Close"]')
  await page.keyboard.press('m')
  await sheet('aisles')
  await click('#pages button[data-action=\'['+A.teleport+',3]\']')
  await click('#go-home')
  await page.keyboard.press('p')
  await sheet('pause')
  await click(button(/Game modes/))
  await sheet('modes')
  await click(button(/Stocking Simulator/))
  await sheet('options')
  await click(button(/Start shift/))
  await click('#open')
  await task('stock')
  // Three cartons of four items. Verify each new case and its four placements.
  for(let i=0;i<3;i++){
    await click(button(/Unpack case/i))
    for(let n=0;n<4;n++){
      await task('stock')
      await page.locator('#action').filter({hasText:/Stock /i}).click()
    }
  }
  await task('close')
  await click('#action')
  await sheet('report')
  assert.match(await page.locator('#pages').innerText(),/12/)
  const saved=await slot()
  assert.equal(saved[S.STOCKED],1)
  assert.equal(saved[HEAD+I.SHELF],v[HEAD+I.SHELF]+1)
  console.log('✓ Desktop drag, card, receipt, save, reload, stock, move, switch mode, shift report')
}

async function phone({page,button,click,task,sheet}){
  await sheet('pause')
  await click(button(/Resume shift/))
  await task('cash')
  await click('#action')
  await sheet('change')
  await click(button(/Give change/))
  await page.locator('#alert').filter({hasText:/change/i}).waitFor()
  const money=page.locator('#pages button[data-action^="['+A.denom+',"]')
  await click(money.first())
  await click(button(/Undo/))
  let count=0
  while(await money.count()&&count++<24)await click(money.first())
  assert.ok(count>0&&count<24)
  await click(button(/Give change/))
  await task('paid')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  await page.setViewportSize({width:844,height:390})
  await click(button('Shift book'))
  await sheet('home')
  await click(button('Settings'))
  await sheet('settings')
  await click('#sheet [aria-label="Close"]')
  await task('paid')
  console.log('✓ Touch, count exact change, correct an error, rotate display')
}

function awaitingCash(){
  const s=new Cartridge(M.career,713)
  try{
    s.command(A.open)
    for(let i=0;i<300;i++){
      if(guide(s).kind==='cash'&&s.v[S.CHANGE]>0){
        assert.equal(s.v[S.PHASE],PH.open)
        return s.v.slice()
      }
      s.service()
    }
    throw Error('Missing cash fixture')
  }finally{s.dispose()}
}

try{
  const pick=process.argv.slice(2)
  const run=key=>!pick.length||pick.includes(key)
  if(run('audio'))await sound(env)
  if(run('desktop'))await open({width:1440,height:900},false,desktop)
  if(run('touch'))await open({width:390,height:844},true,phone,awaitingCash())
  if(run('checkout'))await Promise.all([twoHands(env,false),twoHands(env,true)])
  if(run('tracking')){
    const s=new Cartridge(M.night,253,2,20261202)
    try{
      s.command(A.open);s.command(A.id)
      const v=s.v.slice()
      v[S.REACH]=3 // An assisted tap on the payment tray can take a card.
      await controllerTracking(env,encode(v))
    }finally{s.dispose()}
  }
  if(run('reentry')){
    const s=new Cartridge(M.night,1,2,20261202)
    try{
      s.shift();s.command(A.start);s.command(A.open)
      const save=hands=>{
        const v=s.v.slice()
        v[S.LEFT]=hands?1:0
        v[S.SEATED]=hands?0:1
        return encode(v)
      }
      await Promise.all([reentry(env,false,save(false)),reentry(env,true,save(true))])
    }finally{s.dispose()}
  }
  // Three pages at once. They share nothing but the static server.
  const learners={pads:[false],hands:[true],left:[true,true]}
  await Promise.all(Object.entries(learners).map(([key,args])=>(run('learn')||pick.includes(key))&&tutorial(env,...args)))
  if(run('shift')){
    await Promise.all([fuel(env,false),fuel(env,true),troubles(env,false),troubles(env,true)])
    await Promise.all([shift(env,false),shift(env,true,{mode:'night'})])
  }
  if(run('xr')){
    await headset(env,false)
    await headset(env,true)
  }
}finally{await env.close()}
