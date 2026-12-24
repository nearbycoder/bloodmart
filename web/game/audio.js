// Most sounds are files (see assets/SOUND.md). Voices, chimes and the radio are
// worked out in synth.js. Keep the mixer in the browser while Blood decides
// what happened, where and when.
import * as abi from '../engine/abi.js'
import {S,C,N,A} from './ids.js'
import {cues,tones} from '../content/rules.mjs'
import {tones as synthesize,room,broadcast} from './synth.js'

const names=[...cues.slice(1),'rain','cooler']
const every=[...cues,...tones]
// Tuned sounds may be bent further than recordings.
const tuned=new Set(tones)
const dry=new Set(['tap','rain','cooler','dial'])
const loudness={chime:.42,chord:.5,bell:.36,plink:.4,stamp:.8,shutter:.5,voice:.5,grumble:.55,whoosh:.4,dial:.35,tap:.57,beep:.86,door:.59,thud:.66,print:.7,buzz:.49,traffic:.54,power:.56,spook:.53,coin:.69,glass:.58}
const bound=(n,a,b)=>Math.max(a,Math.min(n,b))
export class AudioBank {
  ctx=null
  muted=false
  raw=new Map()
  clips=new Map()
  playing=new Set()
  beds=new Map()
  volume=.82
  rain=0
  cooler=0
  constructor(){
    for(const key of names){
      const file=new URL('../sound/'+key+'.mp3',import.meta.url)
      const p=fetch(file).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
      this.raw.set(key,p)
    }
  }
  unlock(){
    if(!window.AudioContext)return
    if(!this.ctx){
      const c=this.ctx=new AudioContext({latencyHint:'interactive'})
      this.output=c.createGain()
      this.output.gain.value=this.muted?0:this.volume
      // Quiet detail stays audible and a pile-up of coins never clips.
      const master=c.createDynamicsCompressor()
      master.threshold.value=-13;master.ratio.value=4;master.attack.value=.004;master.release.value=.16
      this.output.connect(master).connect(c.destination)
      const echo=c.createConvolver(),wet=c.createGain()
      echo.buffer=room(c);wet.gain.value=.34
      this.send=c.createGain()
      this.send.connect(echo).connect(wet).connect(this.output)
      const {bank,talk}=synthesize(c)
      for(const [name,clip] of Object.entries(bank))this.clips.set(name,clip)
      this.talk=talk
      this.stage=c.createGain();this.stage.gain.value=0
      this.side=c.createStereoPanner?.()??c.createGain()
      this.stage.connect(this.side).connect(this.output)
      this.side.connect(this.send)
      this.ready=Promise.all([...this.raw].map(async ([name,file])=>{
        const bytes=await file
        if(!bytes)return
        try {
          this.clips.set(name,await c.decodeAudioData(bytes))
          if(name==='rain'||name==='cooler')this.ambient(name)
        }catch(e){console.warn('Unable to decode '+name,e.message)}
        this.raw.delete(name)
      }))
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
  }
  level(n,muted=this.muted) {
    this.muted=muted
    this.volume=bound(n,0,1)
    if(this.output)this.output.gain.setTargetAtTime(muted?0:this.volume,this.ctx.currentTime,.034)
  }
  ambient(name){
    const c=this.ctx,source=c.createBufferSource(),level=c.createGain()
    const quiet=level.gain
    quiet.value=0
    source.buffer=this.clips.get(name)
    source.loop=true
    source.connect(level).connect(this.output)
    source.start()
    this.beds.set(name,{source,quiet})
    quiet.setTargetAtTime(this[name],c.currentTime,.55)
  }
  bed(name,value){
    if(value===this[name])return
    this[name]=value
    this.beds.get(name)?.quiet.setTargetAtTime(value,this.ctx.currentTime,.3)
  }
  play(name,volume=1,rate=1,pan=0){
    const c=this.ctx,babble=this.talk?.[name],clip=babble?babble[Math.floor(Math.random()*babble.length)]:this.clips.get(name)
    if(!c||!clip||!this.volume||this.muted||this.playing.size>18)return
    const source=c.createBufferSource()
    source.buffer=clip
    source.playbackRate.value=tuned.has(name)?bound(rate,.5,4):bound(rate,.68,1.33)
    const gain=c.createGain()
    gain.gain.value=bound(volume,0,1.25)*(loudness[name]||.81)
    source.connect(gain)
    if(Math.abs(pan)>.01&&c.createStereoPanner){
      const spatial=c.createStereoPanner()
      spatial.pan.value=bound(pan,-.85,.85)
      gain.connect(spatial).connect(this.output)
    }else gain.connect(this.output)
    if(!dry.has(name))gain.connect(this.send)
    if(babble)this.duck()
    source.onended=()=>{source.disconnect();gain.disconnect();this.playing.delete(source)}
    source.start()
    this.playing.add(source)
  }
  // The radio gives way to whoever is talking.
  duck(){
    const c=this.ctx,g=this.stage.gain
    g.cancelScheduledValues(c.currentTime)
    g.setTargetAtTime(this.loud*.55,c.currentTime,.06)
    g.setTargetAtTime(this.loud,c.currentTime+.7,.5)
  }
  loud=0
  station=-1
  async tune(index){
    if(this.station===index||!this.ctx)return
    this.station=index
    const old=this.song
    this.song=null
    if(old){this.stage.gain.setTargetAtTime(0,this.ctx.currentTime,.05);setTimeout(()=>old.stop(),240)}
    const reel=index<0||index>2?null:await (this.reels[index]??=broadcast(index).catch(()=>null))
    if(!reel||this.station!==index)return
    const song=this.song=this.ctx.createBufferSource()
    song.buffer=reel;song.loop=true
    song.connect(this.stage)
    song.start(0,(performance.now()/1000)%reel.duration)
    this.loud=0
  }
  reels=[]
  // The set stays where it is on the counter while you walk away from it.
  place(x,left,playing){
    if(!this.stage)return
    const h=x.input,i=abi.IN_HEAD
    const dx=(left?-1.44:1.44)-h[i],dy=1.03-h[i+1],dz=-.345-h[i+2]
    const [qx,qy,qz,qw]=[h[i+3],h[i+4],h[i+5],h[i+6]]
    const right=dx*(1-2*(qy*qy+qz*qz))+dy*2*(qx*qy+qz*qw)+dz*2*(qx*qz-qy*qw),far=Math.hypot(dx,dy,dz)
    const loud=playing&&this.song&&Number.isFinite(far)?.4/Math.max(1,far*.62):0
    if(Math.abs(loud-this.loud)>.012){this.loud=loud;this.stage.gain.setTargetAtTime(loud,this.ctx.currentTime,.12)}
    const pan=bound(right/Math.max(1.1,far),-.7,.7)
    if(this.side.pan&&Math.abs(pan-(this.panned??9))>.02){this.panned=pan;this.side.pan.setTargetAtTime(pan,this.ctx.currentTime,.05)}
  }
  events(x,pulse){
    const u=x.events,f=x.eventFloats,head=abi.IN_HEAD,h=x.input
    const count=x.out[abi.OUT_EVENTS]
    for(let i=0;i<count*abi.EVENT_STRIDE;i+=abi.EVENT_STRIDE){
      const a=u[i+1]
      if(u[i]===abi.EVENT_HAPTIC)pulse?.(a,f[i+2],f[i+3])
      if(u[i]!==abi.EVENT_SOUND)continue
      const dx=f[i+4]-h[head],dy=f[i+5]-h[head+1],dz=f[i+6]-h[head+2]
      const dist=Math.hypot(dx,dy,dz)
      const qx=h[head+3],qy=h[head+4],qz=h[head+5],qw=h[head+6]
      const right=dx*(1-2*(qy*qy+qz*qz))+dy*2*(qx*qy+qz*qw)+dz*2*(qx*qz-qy*qw)
      const fade=Number.isFinite(dist)?1/Math.max(1,dist*.85):1
      this.play(every[a],f[i+2]*fade,f[i+3],Number.isFinite(dist)?right/Math.max(.68,dist):0)
    }
  }
  state(s,pulse){
    const {v}=s,zone=v[S.ZONE]
    this.tune(v[S.STATION]>2?-1:v[S.STATION])
    this.place(s.x,v[S.LEFT]===1,!v[S.BLACKOUT]&&!v[S.PAUSE])
    if(v[S.VOLUME]!==this.volume*100)this.level(v[S.VOLUME]/100)
    this.bed('rain',v[S.WEATHER]*(zone===5?.23:.1))
    this.bed('cooler',v[S.BLACKOUT]||v[S.BREAKDOWN]?0:zone===2||zone===9?.25:zone===5?.038:.095)
    const signal=v[S.SIGNAL]
    if(this.signal===signal)return
    const present=this.signal!==undefined
    this.signal=signal
    const note=v[S.NOTE],cue=v[S.SOUND]
    if(!present||!cue||note===N.scan||note===N.bag)return
    this.play(every[cue],1,1+(signal%4-1)*.015)
    pulse?.(s.aim[5]||0,cue===C.buzz?.46:.225,cue===C.buzz?92:33)
  }
  close(){
    for(const p of this.playing)p.stop()
    for(const {source} of this.beds.values())source.stop()
    this.song?.stop()
    this.ctx?.close()
  }
}
