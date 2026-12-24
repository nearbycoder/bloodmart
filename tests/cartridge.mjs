// Run the shipped Wasm and Blood XR frame ABI without a browser. The forked
// ledger used by save tests goes through the same validation as a disk import.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Experience} from '../dist/engine/core.js'
import * as abi from '../dist/engine/abi.js'
import {Store} from '../dist/game/bridge.js'
import {S,A,O,T,M,EV,PH,N} from '../dist/game/ids.js'
import {guide,noteNames,nextDenomination} from '../dist/game/guide.js'

const binary=readFileSync('dist/bloodmart.wasm')
const module=await WebAssembly.compile(binary)

export class Cartridge extends Store {
  seconds=0
  counts=new Set()
  constructor(mode=0,seed=9,site=0,date=20261224){
    super(Experience.of(module))
    this.input=new Float32Array(abi.IN_WORDS)
    this.input[abi.IN_DEVICE]=abi.DEVICE_DESKTOP
    this.input[abi.IN_VIEW_COUNT]=1
    this.input[abi.IN_BEAT]=abi.NO_BEAT
    this.input.set([0,1.514,.39,0,0,0,1],abi.IN_HEAD)
    this.input.set([1,0,0,0,0,1,0,0,0,0,1,0,0,-1.514,-.39,1,
      .883,0,0,0,0,1.414,0,0,0,0,-1.001,-1,0,0,-.06,0],abi.IN_VIEWS)
    this.start(mode,seed,site,date)
    this.frames(1,0)
  }
  frames(n=1,dt=.05){
    for(let i=0;i<n;i++){
      this.seconds+=dt
      this.input[abi.IN_DT]=dt
      this.input[abi.IN_TIME]=this.seconds
      this.x.input.set(this.input)
      this.x.frame()
      this.step()
    }
  }
  details(){
    const {v}=this
    return ['mode '+v[S.MODE],'day '+v[S.DAY],'serial '+v[S.SERIAL],'order '+v[S.SHOPPER],guide(this).verb,noteNames[v[S.NOTE]]].join(' / ')
  }
  command(...cmd){
    const success=this.act(...cmd)
    if(!success)assert.fail(this.details()+' rejected '+JSON.stringify(cmd))
  }
  service(){
    const {v}=this
    const t=guide(this)
    this.counts.add(t.kind)
    let cmd=t.cmd
    if(t.kind==='fuel')cmd=[A.pump,v[S.PUMP]]
    if(t.kind==='verify'&&(v[S.AGE]<21||v[S.CARD_EXPIRED]))cmd=[A.reject]
    if(t.kind==='problem'){
      const no=[T.expired,T.cutter].includes(v[S.PROBLEM])||
        v[S.PROBLEM]===T.returns&&v[S.FLAGGED]!==1||
        v[S.PROBLEM]===T.suspect&&v[S.FLAGGED]!==2&&v[S.CAMERA]===2
      if(no)cmd=[A.respond,0]
    }
    if(t.kind==='change')cmd=[A.denom,nextDenomination(this)]
    if(cmd[0]==='camera')cmd=[A.feed,cmd[1]]
    if(t.kind==='loading'){this.frames(1);return}
    if(t.kind==='cooking'&&v[S.PROGRESS]<v[S.PROCESS_TIME]){this.frames(2);return}
    if(typeof cmd[0]!=='number')assert.fail(this.details()+' no guided path '+JSON.stringify(cmd))
    this.command(...cmd)
    if(cmd[0]===A.scan||cmd[0]===A.bag)this.frames(8)
    return cmd
  }
  shift(shoppers=3){
    let n=0
    const unlimited=this.v[S.GOAL]===0
    this.command(A.open)
    while(this.v[S.PHASE]!==PH.close&&n++<1800){
      if(unlimited&&this.v[S.SERVED]>=shoppers){
        if(this.v[S.MODE]===M.rush)this.frames(1+this.v[S.CLOCK]*2)
        break
      }
      this.service()
    }
    assert.ok(n<1800,'stalled at '+this.details())
    this.command(A.close)
    assert.equal(this.v[S.PHASE],PH.report)
    return this.v[S.SERVED]
  }
}

export function usingStore(t,...args){
  const s=new Cartridge(...args)
  t.after(()=>s.dispose())
  return s
}
