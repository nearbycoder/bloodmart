// A separately validated slot per mode. All dates use UTC. The binary layout
// belongs to Blood. Run-length encoding keeps the large empty stock columns
// cheap to save and cheap to move between browsers.
import {S,WORDS,M,MODES} from './ids.js'
export const today=(date=new Date())=>Number(date.toISOString().slice(0,10).replaceAll('-',''))
const prefix='bloodmart/1/'
const key=(mode,date)=>prefix+mode+(mode===M.daily?'/'+date:'')
export const settings=[S.LEFT,S.REACH,S.TURN,S.HEIGHT,S.MOVE,S.SEATED,S.VOLUME,S.QUIET,S.COACH,S.ARMS]
const signed=value=>Number.isInteger(value)&&value>=-2147483648&&value<=2147483647
export function encode(words){
  if(!(words instanceof Int32Array)||words.length!==WORDS)throw Error('The save is the wrong size.')
  const runs=[]
  for(let p=0;p<words.length;){
    const start=p,n=words[p++]
    while(p<words.length&&words[p]===n)p++
    runs.push(p-start,n)
  }
  return JSON.stringify({game:'bloodmart',format:1,runs})
}
export function decode(text){
  if(typeof text!=='string'||text.length>820000)throw Error('Choose a Bloodmart save file.')
  const data=JSON.parse(text)
  if(data?.game!=='bloodmart'||data.format!==1||!Array.isArray(data.runs)||data.runs.length%2||data.runs.length>2*WORDS)throw Error('This file belongs to another game or build.')
  const v=new Int32Array(WORDS)
  let n=0
  for(let i=0;i<data.runs.length;i+=2){
    const count=data.runs[i],value=data.runs[i+1]
    if(!Number.isInteger(count)||count<=0||n+count>WORDS||!signed(value))throw Error('This save is damaged.')
    v.fill(value,n,n+count)
    n+=count
  }
  if(n!==WORDS||v[S.MODE]<0||v[S.MODE]>=MODES)throw Error('Incomplete save.')
  return v
}
export class Storage {
  lastRev=-1
  lastTime=0
  constructor(report=()=>{}){
    this.report=report
    this.warned=false
  }
  problem() {
    if(this.warned)return
    this.warned=true
    this.report('Browser storage is unavailable. Export your shift to keep it.')
  }
  // The mix belongs to this device, separate from every exported shift.
  mix(){
    const mix={music:100,voice:100,effects:100}
    try{
      const saved=JSON.parse(localStorage.getItem(prefix+'mix'))
      for(const key of Object.keys(mix)){
        const n=saved?.[key]
        if(Number.isInteger(n)&&n>=0&&n<=100)mix[key]=n
      }
    }catch(err){if(!(err instanceof SyntaxError))this.problem()}
    return mix
  }
  saveMix(mix){
    try{localStorage.setItem(prefix+'mix',JSON.stringify(mix))}
    catch{this.problem()}
  }
  list(mode,date=today()){
    let raw
    try{raw=localStorage.getItem(key(mode,date))}
    catch{this.problem();return null}
    if(!raw)return null
    try{
      const v=decode(raw)
      if(v[S.MODE]===mode&&(mode!==M.daily||v[S.DATE]===date))return v
    }catch{this.report('A save could not be read. Check your exported copy.')}
    return null
  }
  recent(){
    try{
      const slot=localStorage.getItem(prefix+'latest')
      if(slot!==null&&Number(slot)>=0&&Number(slot)<MODES)return Number(slot)
    }catch{this.problem()}
    return M.career
  }
  load(store,mode,site,forceFresh=false,day=today()){
    const current=!forceFresh&&this.list(mode,day)
    let resumed=false
    if(current){
      resumed=store.restore(current)
      if(!resumed)throw Error('This shift is incompatible. Start a fresh shift or import a different save.')
    }else{
      const random=crypto.getRandomValues(new Uint32Array(1))[0]&0x7fffffff
      store.start(mode,random,site,day)
    }
    try{
      const prefs=JSON.parse(localStorage.getItem(prefix+'preferences')||'null')
      if(Array.isArray(prefs)&&prefs.length>=8&&prefs.every(signed)){
        const next=store.v.slice()
        settings.forEach((id,i)=>next[id]=prefs[i]??0)
    // Saved before there was walking. Everyone gets their legs.
    if(prefs.length<settings.length)next[S.MOVE]=1
        if(mode===M.asmr)next[S.QUIET]=1
        store.restore(next)
      }
    }catch{this.problem()}
    this.lastRev=-1
    return resumed
  }
  save(store,force=false){
    const {v}=store
    const now=performance.now()
    if(!force&&(store.rev===this.lastRev||now-this.lastTime<1650))return
    this.lastTime=now
    try{
      const id=key(v[S.MODE],v[S.DATE])
      localStorage.setItem(id,encode(v))
      if(v[S.MODE]!==M.training)localStorage.setItem(prefix+'latest',String(v[S.MODE]))
      const prev=JSON.parse(localStorage.getItem(prefix+'preferences')||'null')
      const prefs=settings.map(i=>i===S.QUIET&&v[S.MODE]===M.asmr?prev?.[7]||0:v[i])
      localStorage.setItem(prefix+'preferences',JSON.stringify(prefs))
      this.lastRev=store.rev
      return true
    }catch{this.problem();return false}
  }
  // Training offers itself once, the first time someone puts a headset on.
  trained(done=false){
    try{
      if(done)localStorage.setItem(prefix+'trained','1')
      return localStorage.getItem(prefix+'trained')==='1'
    }catch{this.problem();return true}
  }
  export(store) {
    const url=URL.createObjectURL(new Blob([encode(store.v)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url
    link.download='bloodmart-shift-'+store.v[S.DAY]+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
}
