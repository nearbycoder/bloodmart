import test from 'node:test'
import assert from 'node:assert/strict'
import {S,O,A,M,L,I,PH,PRODUCTS,SPAN,HEAD} from '../dist/game/ids.js'
import {locations} from '../dist/content/world.mjs'
import {stockFor} from '../dist/game/guide.js'
import {encode,decode} from '../dist/game/saves.js'
import {usingStore} from './cartridge.mjs'

for(const mode of [M.career,M.hardcore]){
  test('a cashier can build a twelve-store chain and restore each report in '+(mode===M.career?'career':'hardcore'),t=>{
    const s=usingStore(t,mode,4193)
    const list=locations.slice().sort((a,b)=>a.cost-b.cost)
    const ranks=new Set([0])
    let restocks=0
    assert.equal(s.v[S.SITES],0)
    assert.equal(s.act(A.buy,0),false)
    assert.equal(s.act(A.visit,1),false)
    for(let day=1;day<=90&&list.length;day++){
      s.command(A.open)
      assert.equal(s.act(A.buy,list[0].id),false)
      for(let i=0;i<2600&&s.v[S.PHASE]!==PH.close;i++){
        if(s.v[S.PHASE]===PH.empty){
          s.act(A.discard)
          let n=0
          for(let id=0;id<PRODUCTS&&n<42;id++){
            const q=s.quote(id)
            if(!q.listed||!s.local(I.BACK,id))continue
            s.command(A.unpack,id)
            while(s.v[S.BOX_ID]===id){s.command(...stockFor(s,id));n++}
          }
          if(!n)for(let id=0;id<PRODUCTS;id++){
            if(!s.quote(id).available||!s.act(A.order,id,3))continue
            s.command(A.unpack,id)
            s.command(...stockFor(s,id));n++;break
          }
          assert.ok(n>0,'no route to fresh stock at '+s.details())
          restocks+=n
          s.command(A.next)
        }else s.service()
      }
      assert.equal(s.v[S.PHASE],PH.close)
      assert.equal(s.v[S.SERVED],s.v[S.GOAL])
      const balance=s.v[S.CASH],isOwner=s.local(L.OWNED)
      s.command(A.close)
      const income=isOwner?s.v[S.PROFIT]+s.v[S.INCOME_SHIFT]+s.v[S.PASSIVE]+s.v[S.AID]:s.v[S.WAGES]
      assert.equal(s.v[S.CASH],balance+income+s.v[S.TIPS]+s.v[S.BONUS])
      ranks.add(s.v[S.RANK])
      if(s.v[S.RANK]>=4&&s.v[S.CASH]>=list[0].cost){
        const next=list.shift()
        const cash=s.v[S.CASH]
        s.command(A.buy,next.id)
        assert.equal(s.v[S.CASH],cash-next.cost)
        assert.equal(s.act(A.buy,next.id),false)
        s.command(A.visit,next.id)
        ranks.add(s.v[S.RANK])
      }
      assert.ok(s.restore(decode(encode(s.v))),s.details())
      assert.equal(s.v[S.DAY],day)
      s.command(A.start)
      s.frames(1,0)
    }
    if(mode===M.career)assert.deepEqual([...ranks],[0,1,2,3,4,5,6,7])
    else assert.ok(restocks>0)
    assert.equal(s.v[S.SITES],locations.length)
    assert.equal(s.v[S.RANK],7)
    for(const {id} of locations){
      s.command(A.visit,id)
      assert.equal(s.local(L.OWNED),1)
    }
  })
}
test('malformed saves never replace the running ledger',t=>{
  const s=usingStore(t)
  s.command(A.open)
  const copy=s.v.slice()
  for(const i of [S.MODE,S.CHALLENGE,S.GREETING,S.SITE,S.NEXT_B,S.SHOPPER,S.LINES,S.DAY,
    S.REACH,S.BOX_ID,S.MACHINE,S.INCIDENT,S.RATE,S.CHANGE,S.TENDER,S.LAST_SKU,S.TURN,
    S.HEIGHT,S.VOLUME,S.CAMERA,O.SKU,O.DRAWER,O.SCANNED,O.COOKED,HEAD+L.LABEL_NAME,HEAD+SPAN+I.EXPIRES]){
    for(const value of [-2147483648,2147483647]){
      const edited=copy.slice()
      edited[i]=value
      assert.equal(s.restore(edited),false,'field '+i)
      assert.deepEqual(s.v,copy)
    }
  }
})
