import test from 'node:test'
import assert from 'node:assert/strict'
import {S,A,M,PH,PAY,HIT} from '../dist/game/ids.js'
import {hitAction} from '../dist/game/bindings.js'
import {duties,occasion} from '../dist/game/keepsakes.js'
import {chatter,guide} from '../dist/game/guide.js'
import {keyboard,keypad,forecourt} from '../dist/content/caps.mjs'
import {usingStore} from './cartridge.mjs'

const row=(caps,label)=>caps.indexOf(label)+1

test('keys on the counter do what is printed on them',t=>{
  const s=usingStore(t,M.gas,31)
  s.command(A.open)
  const seen=new Set()
  for(let i=0;i<600&&seen.size<3;i++){
    const kind=guide(s).kind
    if(kind==='fuel'&&!seen.has(kind)){
      seen.add(kind)
      const right=s.v[S.PUMP],wrong=right%2+1
      for(const hands of [true,false]){
        s.vr=hands
        assert.deepEqual(hitAction(s,HIT.fuel,right,.5,.5),[A.pump,right])
      }
      assert.ok(!s.act(...hitAction(s,HIT.fuel,wrong,.5,.5)),'the wrong pump stays shut')
      s.command(...hitAction(s,HIT.fuel,right,.5,.5))
      assert.equal(s.v[S.PRICE_LOCK],1)
      continue
    }
    if(kind==='change'&&!seen.has(kind)){
      seen.add(kind)
      for(const hands of [true,false]){
        s.vr=hands
        assert.deepEqual(hitAction(s,HIT.keyboard,row(keyboard,'$20'),.5,.5),[A.denom,0])
        assert.deepEqual(hitAction(s,HIT.keyboard,row(keyboard,'1¢'),.5,.5),[A.denom,7])
      }
    }
    if(kind==='card'&&!seen.has(kind)){
      seen.add(kind)
      s.vr=true
      assert.deepEqual(hitAction(s,HIT.card,row(keypad,'OK'),.5,.5),['nudge'],'a card is tapped by hand')
      assert.deepEqual(hitAction(s,HIT.keyboard,row(keyboard,'CARD'),.5,.5),['nudge'])
      s.vr=false
      assert.deepEqual(hitAction(s,HIT.card,row(keypad,'OK'),.5,.5),[A.tap])
    }
    if([PH.close,PH.report].includes(s.v[S.PHASE])){s.command(A.close);s.command(A.start);s.command(A.open)}
    else s.service()
  }
  assert.deepEqual([...seen].sort(),['card','change','fuel'])
  assert.deepEqual(hitAction(s,HIT.fuel,row(forecourt,'GAS'),.5,.5),['ui','fuel'])
})

test('the clipboard, the twist and the photographs survive a save',t=>{
  const s=usingStore(t,M.career,77)
  assert.equal(occasion(s).name,'First night')
  assert.equal(duties(s).length,3)
  s.shift()
  assert.ok(s.v[S.PHOTOS],'somebody left a photograph')
  assert.ok(duties(s).every(g=>g.count&&g.text))
  s.command(A.start)
  assert.ok(s.v[S.TONIGHT]>0)
  const before=[occasion(s).name,duties(s),s.v[S.PHOTOS]],words=s.v.slice()
  s.start(M.career,5,0,20261224)
  assert.ok(s.restore(words))
  assert.deepEqual([occasion(s).name,duties(s),s.v[S.PHOTOS]],before)
})

test('customers name the pump they are parked at',t=>{
  const s=usingStore(t,M.gas,31),seen=[]
  s.command(A.open)
  for(let i=0;i<8;i++){
    const words=s.v.slice()
    for(const pump of [0,2])for(let k=0;k<24;k++)for(const paid of [0,1]){
      words[S.SHOPPER]=k;words[S.GREETING]=i;words[S.PUMP]=pump;words[S.PRICE_LOCK]=paid
      seen.push(chatter({v:words,local:f=>s.local(f)}))
    }
  }
  assert.ok(seen.some(line=>line.includes('2')))
  assert.ok(seen.every(line=>!/[{}]|undefined|NaN/.test(line)))
})
