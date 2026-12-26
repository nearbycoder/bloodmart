import assert from 'node:assert/strict'
import test from 'node:test'
import {usingStore} from './cartridge.mjs'
import {A,EV,HIT,I,M,N,NT,O,PAY,PH,PRODUCTS,S} from '../dist/game/ids.js'
import {guide,stockFor} from '../dist/game/guide.js'
import {duties} from '../dist/game/keepsakes.js'
import {hitAction} from '../dist/game/bindings.js'
import {money} from '../dist/game/ink.js'
import {printReceipt} from '../dist/game/screens.js'
import {encode,decode} from '../dist/game/saves.js'

const reload=s=>assert.ok(s.restore(decode(encode(s.v))))
const fields=(s,...keys)=>keys.map(k=>s.v[k])
function slip(s){
  const lines=[]
  printReceipt({fillRect(){},fillText(text){lines.push(text)}},s)
  return lines
}
function finish(s){
  for(let i=0;i<100&&s.v[S.PHASE]===PH.open;i++)s.service()
  assert.equal(s.v[S.PHASE],PH.receipt)
  s.command(A.print)
}

test('an interrupted cart can be resumed, abandoned and recovered without a false receipt',t=>{
  const s=usingStore(t,M.career,9,0,20261205)
  s.command(A.open)
  finish(s)
  assert.equal(s.v[S.SALES],614)
  const paid=slip(s)
  assert.deepEqual(paid.slice(-5),['CARD','$6.14','Service tip','$0.72','SEE YOU TOMORROW'])
  s.frames(120,.1)
  reload(s)
  assert.deepEqual(slip(s),paid)
  assert.ok(!s.act(A.print))
  s.command(A.next)
  s.service()
  const id=s.v[O.SKU],shelf=s.local(I.SHELF,id),back=s.local(I.BACK,id)
  s.command(A.unpack,id)
  assert.ok(!s.act(A.stock,id,2))
  assert.equal(s.v[S.NOTE],N.target)
  s.command(...stockFor(s,id))
  s.command(A.lookup,10)
  s.command(A.lookup,4)
  reload(s)
  assert.deepEqual(fields(s,O.SCANNED,S.BOX_QTY,S.CODE),[1,back-1,4])
  s.frames(2*s.v[S.PATIENCE]+2)
  assert.equal(guide(s).kind,'late')
  assert.ok(!s.act(A.print))
  assert.deepEqual(slip(s),[])
  assert.deepEqual(fields(s,S.TOTAL,S.CODE,S.BOX_ID,S.BOX_QTY),[0,0,-1,0])
  assert.deepEqual([s.local(I.SHELF,id),s.local(I.BACK,id)],[shelf+2,back-1])
  // Recover a format-1 walkout saved before the till cleared the quote.
  const old=s.v.slice()
  old[S.TOTAL]=old[S.TENDER]=211
  old[S.RECEIPT]=1
  old[S.PRINTED]=2
  assert.ok(s.restore(old))
  assert.deepEqual(fields(s,S.TOTAL,S.RECEIPT,S.PRINTED,S.SERVED,S.SALES,S.TIPS,S.PHOTOS),[0,-1,1,1,614,72,1])
  assert.equal(s.local(I.SHELF,id),shelf+2)
  s.command(A.next)
  finish(s)
  assert.equal(duties(s)[0].count,'Missed')
  assert.equal(s.v[S.METHOD],PAY.cash)
  assert.deepEqual(slip(s).slice(-7,-3),['CASH',money(s.v[S.TENDER]),'Change',money(s.v[S.CHANGE])])
  assert.equal(s.v[S.GIVEN],s.v[S.CHANGE])
})

test('two reports settle tips and goals once, including a saved raccoon encounter',t=>{
  const s=usingStore(t,M.career,9,0,20261205)
  for(const night of [NT.quiet,NT.critters]){
    assert.equal(s.v[S.TONIGHT],night)
    const [bank,medals]=fields(s,S.CASH,S.MEDALS)
    assert.deepEqual(fields(s,S.TIPS,S.PRINTED,S.BRISK,S.NEW_PHOTO),[0,0,0,0])
    s.command(A.open)
    let critters=0
    for(let i=0;i<25&&s.v[S.PHASE]===PH.open;i++){
      const photos=s.v[S.PHOTOS],who=s.v[S.SHOPPER]
      if(s.v[S.INCIDENT]===EV.animal){
        reload(s)
        const loss=s.v[S.LOST]
        s.command(...hitAction(s,HIT.animal))
        assert.ok(!s.act(A.fix,EV.animal))
        assert.equal(s.v[S.LOST],loss+80)
        critters++
      }
      finish(s)
      const earned=s.v[S.PERFECT]&&s.v[S.TOTAL]&&!(photos&1<<who)
      assert.equal(s.v[S.NEW_PHOTO],earned?who+1:0)
      assert.equal(s.v[S.PHOTOS],earned?photos|1<<who:photos)
      s.command(A.next)
    }
    assert.equal(critters,night===NT.critters?2:0)
    const goals=duties(s),friends=s.v[S.PHOTOS]
    assert.equal(s.v[S.PRINTED],s.v[S.SERVED])
    for(const goal of goals)if(goal.key==='tips')assert.equal(goal.count,money(s.v[S.TIPS]))
    s.command(A.close)
    const balance=bank+s.v[S.WAGES]+s.v[S.TIPS]+s.v[S.BONUS]
    reload(s)
    assert.ok(!s.act(A.close))
    assert.deepEqual(duties(s),goals)
    assert.equal(s.v[S.MEDALS],medals+goals.filter(g=>g.done).length)
    assert.equal(s.v[S.CASH],balance)
    s.command(A.start)
    assert.equal(s.v[S.PHOTOS],friends)
  }
})

test('an empty store has a guided route through delivery, shelving and the next order',t=>{
  const s=usingStore(t)
  const v=s.v.slice()
  for(const key of [I.SHELF,I.BACK])v.fill(0,s.base+key,s.base+key+PRODUCTS)
  assert.ok(s.restore(v))
  s.command(A.open)
  assert.equal(s.v[S.PHASE],PH.empty)
  s.vr=true
  const order=hitAction(s,HIT.yes)
  assert.deepEqual(order,[A.order,s.v[S.STOCK_TASK],1])
  s.command(...order)
  reload(s)
  s.service()
  s.service()
  reload(s)
  assert.equal(s.v[S.STOCKED],1)
  s.command(...hitAction(s,HIT.yes))
  assert.deepEqual(fields(s,S.PHASE,S.ARRIVALS,S.LINES,O.SKU),[PH.open,1,1,order[1]])
  finish(s)
})

test('a late stocking shift can order a new case and follows whichever one is open',t=>{
  const s=usingStore(t,M.stock,15)
  s.command(A.open)
  for(const turn of [1,1,-1]){
    s.command(A.rack,turn)
    assert.ok(s.cases().includes(guide(s).cmd[1]))
  }
  const other=s.cases().find(id=>id>=0&&id!==s.v[S.STOCK_TASK])
  s.command(A.unpack,other)
  assert.deepEqual(guide(s).cmd,stockFor(s,other))
  const v=s.v.slice()
  v[S.DAY]=72
  v[S.BOX_ID]=v[S.STOCK_TASK]=-1
  v[S.BOX_QTY]=0
  v.fill(0,s.base+I.BACK,s.base+I.BACK+PRODUCTS)
  assert.ok(s.restore(v))
  assert.equal(hitAction(s,HIT.yes)[0],A.order)
  for(let n=0;n<60&&s.v[S.PHASE]===PH.open;n++)s.service()
  assert.deepEqual(fields(s,S.STOCKED,S.PHASE),[12,PH.close])
})

test('between-shift errands change real inventory without rewriting a settled report',t=>{
  const s=usingStore(t,M.sandbox,11)
  s.command(A.open)
  s.command(A.incident,EV.mystery)
  s.command(A.close)
  const totals=()=>fields(s,S.TIPS,S.ALERTS,S.TIDIED,S.SPEND,S.ORDERS,S.STOCKED,S.MEDALS,S.BONUS)
  const before=totals(),back=s.local(I.BACK),shelf=s.local(I.SHELF)
  assert.ok(!s.act(A.fix,EV.mystery))
  s.command(A.order,0,4)
  s.command(A.unpack,0)
  s.command(...stockFor(s,0))
  s.command(A.mop)
  reload(s)
  assert.deepEqual([s.local(I.BACK),s.local(I.SHELF)],[back+3,shelf+1])
  assert.deepEqual(totals(),before)
})
