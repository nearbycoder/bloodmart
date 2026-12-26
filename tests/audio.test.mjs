import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {usingStore} from './cartridge.mjs'
import {A,S,M,PH,EV} from '../dist/game/ids.js'
import {AudioBank} from '../dist/game/audio.js'
import {lines,Manager} from '../dist/game/manager.js'
import {guide} from '../dist/game/guide.js'
import {decode,encode} from '../dist/game/saves.js'

test('one clock-in and one paid closing line per shift, including after a reload',t=>{
  const s=usingStore(t),manager=new Manager()
  const update=()=>manager.update(s,s.seconds)
  manager.reset(s)
  for(const [open,close] of [['till','counted'],['scanner','coffee']]){
    s.command(A.open)
    assert.equal(update(),'manager-'+open)
    for(let i=0;i<400&&s.v[S.PHASE]!==PH.close;i++){
      s.service()
      assert.equal(update(),undefined)
    }
    assert.ok(s.v[S.SERVED]>=6)
    s.command(A.close)
    assert.equal(update(),'manager-'+close)
    assert.equal(update(),undefined)
    assert.ok(s.restore(decode(encode(s.v))))
    assert.equal(update(),undefined)
    s.command(A.start)
    assert.equal(update(),undefined)
  }
})

test('raccoon and fountain calls are spaced, deduplicated and never queued past a pause or repair',t=>{
  const s=usingStore(t,M.sandbox),manager=new Manager()
  manager.reset(s)
  s.command(A.open)
  assert.equal(manager.update(s,0),'manager-till')
  const visit=(ev,at,expected)=>{
    s.command(A.incident,ev)
    assert.equal(manager.update(s,at),expected)
    assert.equal(manager.update(s,at+9),undefined)
    s.command(A.fix,ev)
    assert.equal(manager.update(s,at+10),undefined)
  }
  visit(EV.leak,2)
  visit(EV.animal,13,'manager-crumbs')
  visit(EV.animal,25)
  visit(EV.leak,37,'manager-leak')
  visit(EV.leak,49)
  const audio=new AudioBank()
  audio.reset(s)
  audio.ctx={state:'suspended'}
  s.command(A.incident,EV.leak)
  audio.call(s,60)
  assert.equal(audio.pending,'manager-leak')
  s.command(A.fix,EV.leak)
  audio.call(s,60.1)
  assert.equal(audio.pending,null)
  s.command(A.incident,EV.animal)
  audio.call(s,70)
  assert.equal(audio.pending,'manager-crumbs')
  audio.call(s,71)
  assert.equal(audio.pending,null)
  audio.ctx=null
  audio.focus(false)
  assert.equal(audio.caption,'')
  audio.focus(true)
  audio.call(s,80)
  assert.equal(audio.caption,'')
})

test('muted players keep captions, quiet mode and training suppress manager chatter',t=>{
  for(const mode of [M.career,M.asmr,M.training]){
    const s=usingStore(t,mode),audio=new AudioBank()
    s.command(A.settings,6,0)
    audio.reset(s)
    s.command(A.open)
    audio.state(s)
    assert.equal(audio.caption,mode===M.career?lines['manager-till']:'')
    assert.ok(!audio.pending)
    assert.equal(audio.volume,0)
  }
})

test('real till events distinguish scans, card approval, coin change, final tips and one receipt per sale',t=>{
  const s=usingStore(t,M.career,9,0,20261205),bank=new AudioBank(),sounds=[]
  bank.play=key=>sounds.push(key)
  const count=key=>sounds.filter(k=>k===key).length
  const step=(n=1)=>{
    for(let i=0;i<n;i++){
      s.frames(1)
      bank.state(s)
      bank.events(s.x)
    }
  }
  bank.reset(s)
  s.command(A.open)
  step()
  let scans=0,coins=0,tips=0
  for(let i=0;i<200&&s.v[S.PHASE]!==PH.close;i++){
    const task=guide(s)
    if(task.kind==='scan'||task.kind==='bag'){
      if(task.kind==='scan')scans++
      s.command(...task.cmd)
      step(8)
    }else{
      const cmd=s.service()
      if(cmd?.[0]===A.denom&&cmd[1]>=4)coins++
      step()
      if(cmd?.[0]===A.print){
        if(s.v[S.LAST_TIP])tips++
        step(32)
        assert.equal(count('tip-jar'),tips)
        assert.equal(count('receipt'),s.v[S.PRINTED])
        if(s.v[S.PRINTED]===1){
          assert.equal(count('beep'),1)
          assert.equal(count('barcode'),2)
          assert.ok(s.restore(decode(encode(s.v))))
          step(32)
          assert.ok(!s.act(A.print))
          step()
          assert.equal(count('receipt'),1)
          assert.equal(count('tip-jar'),1)
          assert.equal(bank.caption,'')
        }
      }
    }
  }
  assert.equal(s.v[S.SERVED],6)
  assert.ok(scans>2&&coins>0&&tips>1)
  assert.deepEqual(['barcode','bag','change','receipt','tip-jar'].map(count),[scans,scans,coins,6,tips])
})

test('all twelve new clips ship in under one megabyte',()=>{
  const names=[...Object.keys(lines),'fluorescent-hours','awning','barcode','change','receipt','tip-jar']
  const sizes=names.map(k=>statSync('dist/sound/'+k+'.mp3').size)
  assert.equal(sizes.length,12)
  assert.ok(sizes.every(n=>n>1000))
  assert.ok(sizes.reduce((a,b)=>a+b)<1000000)
})
