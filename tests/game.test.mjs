import test from 'node:test'
import assert from 'node:assert/strict'
import {S,A,M,O,PH,I,L,EV,N,MODES,HEAD,SPAN,WORDS} from '../dist/game/ids.js'
import * as abi from '../dist/engine/abi.js'
import {money} from '../dist/game/ink.js'
import {guide} from '../dist/game/guide.js'
import {decode,encode,today} from '../dist/game/saves.js'
import {usingStore} from './cartridge.mjs'

test('WebAssembly runs Blood XR and actual in-flight sales at 90 Hz',t=>{
  const s=usingStore(t)
  assert.equal(s.x.targetHz,90)
  assert.ok(s.x.wants&abi.WANT_HANDS)
  assert.ok(s.x.wants&abi.WANT_VR)
  s.command(A.open)
  assert.equal(s.v[S.TOTAL],614)
  assert.equal(s.v[S.SHOPPER],0)
  assert.ok(!s.act(A.tap))
  assert.ok(!s.act(A.bag,0))
  s.command(A.scan,0)
  s.frames(3,1/90)
  assert.equal(s.flights,1)
  assert.equal(s.v[S.SCANS],0)
  s.command(A.scan,1)
  s.frames(35,1/90)
  assert.equal(s.v[S.SCANS],2)
  assert.equal(s.flights,0)
  assert.ok(!s.act(A.scan,0))
  s.command(A.bag,0)
  s.command(A.bag,1)
  s.frames(36,1/90)
  assert.equal(s.v[O.BAGGED+1],1)
  assert.equal(guide(s).kind,'card')
  s.command(A.tap)
  assert.equal(s.v[S.SERVED],1)
  assert.equal(s.v[S.SALES],614)
  s.command(A.print)
  assert.ok(!s.act(A.print))
  s.command(A.next)
  assert.equal(s.v[S.SHOPPER],4)
  s.frames()
  assert.ok(s.x.out[abi.OUT_INSTANCES]>100)
  assert.ok(s.x.out[abi.OUT_TRIANGLES]>4000)
})

test('each mode is playable to its shift report via the same guided actions as the till',t=>{
  const s=usingStore(t)
  for(let m=0;m<MODES;m++){
    s.start(m,321+m,m,20261224)
    const served=s.shift()
    if(m===M.stock)assert.equal(s.v[S.STOCKED],12)
    else assert.ok(served>=3,s.details())
    assert.ok(!s.act(A.close))
    s.command(A.start)
    assert.equal(s.v[S.DAY],2)
    assert.equal(s.v[S.PHASE],PH.closed)
  }
  for(const kind of ['problem','verify','scan','bag','coins','change','card','paid','stock','cooking','fuel','incident'])
    assert.ok(s.counts.has(kind),'missing task '+kind)
})

test('restoring an in-progress shift preserves names, payments and reserved stock',t=>{
  const s=usingStore(t)
  s.command(A.open)
  const id=s.v[O.SKU]
  const shelf=s.local(I.SHELF,id)
  const queued=s.v[S.NEXT_A]
  const third=s.v[S.NEXT_B]
  s.command(A.scan,0)
  s.frames(12)
  const v=decode(encode(s.v))
  assert.equal(v.length,WORDS)
  assert.equal(v[O.SCANNED],1)
  assert.equal(v[O.BAGGED],0)
  s.command(A.bag,0)
  s.frames(12)
  assert.ok(s.restore(v))
  s.frames()
  assert.equal(s.local(I.SHELF,id),shelf)
  assert.equal(guide(s).kind,'bag')
  for(let i=0;i<12&&s.v[S.SHOPPER]===0;i++)s.service()
  assert.equal(s.v[S.SHOPPER],queued)
  assert.equal(s.v[S.NEXT_A],third)
  assert.ok(s.restore(decode(encode(s.v))))
  s.frames()
  assert.equal(s.v[S.SHOPPER],queued)
  assert.equal(s.v[S.NEXT_A],third)
  const invalid=s.v.slice()
  invalid[S.NEXT_A]=255
  assert.equal(s.restore(invalid),false)
  assert.equal(s.v[S.NEXT_A],third)
  assert.equal(s.restore(new Int32Array(9)),false)
})

test('file decoder rejects malformed and oversized runs',()=>{
  assert.equal(today(new Date('2026-10-31T22:47:00-07:00')),20261101)
  for(const runs of [[1,5,1],[WORDS,2147483648],[WORDS+1,0],[1,2],[0,0],[-1,5],[3.2,2],['1',2]]){
    assert.throws(()=>decode(JSON.stringify({game:'bloodmart',format:1,runs})))
  }
  assert.throws(()=>decode('x'.repeat(821000)))
  assert.throws(()=>decode('{}'))
})

test('the same daily seed produces the same shoppers, order and incident',t=>{
  const a=usingStore(t,M.daily,17,1,20261225),b=usingStore(t,M.daily,891,8,20261225)
  a.command(A.open);b.command(A.open)
  assert.deepEqual(a.v,b.v)
  a.frames(15)
  a.read()
  const before=a.v[S.ELAPSED]
  a.command(A.pause,1)
  a.frames(50)
  assert.equal(a.v[S.ELAPSED],before)
  a.command(A.pause,0)
  a.frames(10)
  assert.ok(a.v[S.ELAPSED]>before)
})

test('a ticket is billed exactly once and only printed after ID approval',t=>{
  const s=usingStore(t)
  s.start(M.cashier,95,0,20261224)
  s.command(A.open)
  const total=s.v[S.TOTAL]
  assert.equal(s.v[S.LOTTO],1)
  assert.equal(s.act(A.lotto),false)
  s.command(A.id)
  assert.equal(s.act(A.lotto),false)
  s.command(A.check)
  s.command(A.lotto)
  assert.equal(s.v[S.LOTTO],2)
  assert.equal(s.v[S.TOTAL],total)
  assert.equal(s.act(A.lotto),false)
})

test('shelf lookup with leading zeroes, correction and verification leaves the order intact',async t=>{
  const {keyAction}=await import('../dist/game/keycaps.js')
  const {HIT}=await import('../dist/game/ids.js')
  const s=usingStore(t)
  s.command(A.open)
  const order=Array.from(s.v.subarray(O.SKU,O.SCANNED))
  const hit=n=>s.command(...keyAction(s,HIT.card,n,guide(s)))
  for(const i of [12,14,14,1,3,8,1])hit(i)
  assert.equal(s.v[S.CODE],11)
  hit(16)
  assert.equal(s.v[S.SELECTED],10)
  assert.deepEqual(Array.from(s.v.subarray(O.SKU,O.SCANNED)),order)
  hit(12)
  for(let i=0;i<4;i++)hit(11)
  assert.equal(s.act(A.lookup,1),false)
  assert.equal(s.act(A.lookup,13),false)
  hit(4)
  assert.equal(s.v[S.LOOKUP],0)
  assert.equal(s.v[S.SELECTED],10)
})

test('the pump locks the quoted price even if the store changes tomorrow’s price',t=>{
  const s=usingStore(t)
  s.start(M.gas,901,1,20261224)
  s.command(A.open)
  const number=s.v[S.PUMP],gallons=s.v[S.GALLONS],bill=s.v[S.FUEL]
  assert.ok(number>0)
  assert.equal(bill,gallons*s.local(L.PRICE_GAS))
  s.command(A.fuelprice,539)
  assert.equal(s.act(A.pump,number===2?1:2),false)
  s.command(A.pump,number)
  assert.equal(s.v[S.FUEL],bill)
  assert.equal(s.local(L.PRICE_GAS),539)
})

test('window and kiosk keep their quote and debit only fresh shelf stock on handoff',async t=>{
  const {products}=await import('../dist/content/catalog.mjs')
  const {lane}=await import('../dist/game/express.js')
  const s=usingStore(t,M.sandbox,663)
  s.command(A.open)
  for(const drive of [false,true]){
    const op=drive?A.serve:A.kiosk, product=drive?S.DRIVE:S.LANE
    assert.ok(!s.act(op))
    s.command(A.upgrade,drive?4:5)
    const first=lane(s,drive)
    assert.ok(first.action)
    assert.equal(products[first.sku].age,0)
    assert.ok(products[first.sku].station<3)
    const qty=s.local(I.SHELF,first.sku),sales=s.v[S.SALES]
    s.command(op)
    assert.equal(s.local(I.SHELF,first.sku),qty)
    assert.equal(lane(s,drive).stage,1)
    const words=s.v.slice()
    words[product]=products.find(p=>p.age).id+1
    assert.ok(!s.restore(words))
    words[product]=first.sku+1
    for(const failure of [S.OUTAGE,S.BLACKOUT]){
      words[failure]=1
      assert.ok(s.restore(words))
      assert.equal(lane(s,drive).action,null)
      assert.ok(!s.act(op))
      assert.equal(s.v[S.SALES],sales)
      words[failure]=0
    }
    assert.ok(s.restore(words))
    s.command(A.promo,first.sku,20)
    assert.equal(lane(s,drive).total,first.total)
    s.command(op)
    assert.equal(s.local(I.SHELF,first.sku),qty-1)
    assert.equal(lane(s,drive).stage,2)
    assert.equal(s.v[S.SALES],sales+first.total)
    assert.ok(!s.act(op))
    assert.equal(lane(s,drive).n,1)
  }
  assert.equal(s.v[S.ASSIST_SALES],2)
  s.frames(417)
  assert.ok(lane(s,true).action)
  assert.ok(lane(s).action)
  assert.equal(s.v[S.ASSIST_SALES],2)
  s.frames(520)
  assert.equal(s.v[S.ASSIST_SALES],4)
  assert.equal(s.v[S.WINDOW_SALES],2)
  assert.equal(s.v[S.LANE_SALES],2)
})

test('two lanes racing for the last item cannot duplicate a sale',t=>{
  const s=usingStore(t,M.sandbox,663)
  s.command(A.open)
  s.command(A.upgrade,4)
  s.command(A.upgrade,5)
  const v=s.v.slice(),sku=v[S.DRIVE]-1
  v[S.LANE]=v[S.DRIVE]
  v[S.LANE_PRICE]=v[S.DRIVE_PRICE]
  v.fill(0,s.base+I.SHELF,s.base+I.BACK)
  v[s.base+I.SHELF+sku]=1
  assert.ok(s.restore(v))
  s.command(A.kiosk)
  s.command(A.serve)
  s.command(A.serve)
  assert.ok(!s.act(A.kiosk))
  assert.equal(s.v[S.LANE],0)
  assert.equal(s.local(I.SHELF,sku),0)
  assert.equal(s.v[S.ASSIST_SALES],1)
})

test('a basket parks loose products without ringing, reserving twice or breaking restore',t=>{
  const s=usingStore(t)
  assert.ok(!s.act(A.basket))
  s.command(A.open)
  const qty=s.local(I.SHELF,s.v[O.SKU])
  for(const side of [0,1]){
    s.command(A.settings,0,side)
    s.command(A.basket)
    s.frames(18)
    assert.equal(s.v[S.BASKET],3)
    assert.equal(s.v[S.SCANS],0)
    assert.equal(s.local(I.SHELF,s.v[O.SKU]),qty)
    const saved=s.v.slice()
    assert.ok(s.restore(saved))
    s.frames()
    assert.equal(s.v[S.BASKET],3)
    saved[S.BASKET]=7
    assert.ok(!s.restore(saved))
    s.command(A.basket)
    s.frames(19)
    assert.equal(s.v[S.BASKET],0)
    assert.equal(s.v[S.SCANS],0)
  }
  s.command(A.basket)
  s.frames(19)
  s.command(A.scan,0)
  s.frames(17)
  assert.equal(s.v[S.SCANS],1)
  assert.equal(s.v[S.BASKET],2)
  s.command(A.bag,0)
  s.frames(15)
  s.command(A.recover)
  assert.equal(s.v[S.BASKET],0)
  assert.equal(s.v[O.BAGGED],1)
  assert.equal(guide(s).kind,'scan')
})
