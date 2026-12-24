// Most sounds are files (see assets/SOUND.md). Voices, chimes and the radio are
// worked out in synth.js. Keep the mixer in the browser while Blood decides
// what happened, where and when.
import * as abi from '../engine/abi.js'
import {S,C,N,A} from './ids.js'
import {cues,tones} from '../content/rules.mjs'
import {locations} from '../content/world.mjs'
import {tones as synthesize,room,broadcast} from './synth.js'

const names=[...cues.slice(1),'rain','cooler']
const every=[...cues,...tones]
// Tuned sounds may be bent further than recordings.
const tuned=new Set(tones)
const dry=new Set(['tap','rain','cooler','dial','thunder'])
const loudness={chime:.42,chord:.5,bell:.36,plink:.4,stamp:.8,shutter:.5,voice:.5,grumble:.55,whoosh:.4,dial:.35,step:.62,thunder:1.1,tap:.57,beep:.86,door:.59,thud:.66,print:.7,buzz:.49,traffic:.54,power:.56,spook:.53,coin:.69,glass:.58}
const bound=(n,a,b)=>Math.max(a,Math.min(n,b))
// Where something is from the listener's own point of view: right, up, back.
function facing(h,x,y,z){
  const i=abi.IN_HEAD,dx=x-h[i],dy=y-h[i+1],dz=z-h[i+2]
  const qx=h[i+3],qy=h[i+4],qz=h[i+5],qw=h[i+6]
  return [
    dx*(1-2*(qy*qy+qz*qz))+dy*2*(qx*qy+qz*qw)+dz*2*(qx*qz-qy*qw),
    dx*2*(qx*qy-qz*qw)+dy*(1-2*(qx*qx+qz*qz))+dz*2*(qy*qz+qx*qw),
    dx*2*(qx*qz+qy*qw)+dy*2*(qy*qz-qx*qw)+dz*(1-2*(qx*qx+qy*qy))
  ]
}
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
    const lean=c.createStereoPanner?.()
    source.connect(level)
    if(lean)level.connect(lean).connect(this.output)
    else level.connect(this.output)
    source.start()
    this.beds.set(name,{source,quiet,lean:lean?.pan})
    quiet.setTargetAtTime(this[name],c.currentTime,.55)
  }
  // A bed leans towards the wall it comes from.
  bed(name,value,lean=0){
    const b=this.beds.get(name)
    if(b?.lean&&Math.abs(lean-(b.at??0))>.03){b.at=lean;b.lean.setTargetAtTime(lean,this.ctx.currentTime,.1)}
    if(Math.abs(value-this[name])<(value?.004:1e-6))return
    this[name]=value
    this.beds.get(name)?.quiet.setTargetAtTime(value,this.ctx.currentTime,.3)
  }
  play(name,volume=1,rate=1,pan=0,from=null){
    const c=this.ctx,babble=this.talk?.[name],clip=babble?babble[Math.floor(Math.random()*babble.length)]:this.clips.get(name)
    if(!c||!clip||!this.volume||this.muted||this.playing.size>18)return
    const source=c.createBufferSource()
    source.buffer=clip
    source.playbackRate.value=tuned.has(name)?bound(rate,.5,4):bound(rate,.68,1.33)
    const gain=c.createGain()
    gain.gain.value=bound(volume,0,1.25)*(loudness[name]||.81)
    source.connect(gain)
    // In a headset you should be able to point at a sound with your eyes shut.
    // Each of these is a convolution, so a pile-up falls back to panning.
    if(from&&this.placed<7){
      const spot=new PannerNode(c,{panningModel:'HRTF',rolloffFactor:0,positionX:from[0],positionY:from[1],positionZ:from[2]})
      this.placed++
      source.addEventListener('ended',()=>{this.placed--;spot.disconnect()})
      gain.connect(spot).connect(this.output)
    }else if(Math.abs(pan)>.01&&c.createStereoPanner){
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
  placed=0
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
    const h=x.input
    const [right,up,back]=facing(h,left?-1.44:1.44,1.03,-.345),far=Math.hypot(right,up,back)
    const loud=playing&&this.song&&Number.isFinite(far)?.4/Math.max(1,far*.62):0
    if(Math.abs(loud-this.loud)>.012){this.loud=loud;this.stage.gain.setTargetAtTime(loud,this.ctx.currentTime,.12)}
    const pan=bound(right/Math.max(1.1,far),-.7,.7)
    if(this.side.pan&&Math.abs(pan-(this.panned??9))>.02){this.panned=pan;this.side.pan.setTargetAtTime(pan,this.ctx.currentTime,.05)}
  }
  events(x,pulse){
    const u=x.events,f=x.eventFloats,h=x.input,vr=h[abi.IN_VIEW_COUNT]>1
    const count=x.out[abi.OUT_EVENTS]
    for(let i=0;i<count*abi.EVENT_STRIDE;i+=abi.EVENT_STRIDE){
      const a=u[i+1]
      if(u[i]===abi.EVENT_HAPTIC)pulse?.(a,f[i+2],f[i+3])
      if(u[i]!==abi.EVENT_SOUND)continue
      const at=facing(h,f[i+4],f[i+5],f[i+6]),dist=Math.hypot(...at),known=Number.isFinite(dist)
      const fade=known?1/Math.max(1,dist*.85):1
      this.play(every[a],f[i+2]*fade,f[i+3],known?at[0]/Math.max(.68,dist):0,vr&&known&&dist>.05?at:null)
    }
  }
  state(s,pulse){
    const {v}=s,zone=v[S.ZONE]
    this.tune(v[S.STATION]>2?-1:v[S.STATION])
    this.place(s.x,v[S.LEFT]===1,!v[S.BLACKOUT]&&!v[S.PAUSE])
    if(v[S.VOLUME]!==this.volume*100)this.level(v[S.VOLUME]/100)
    // Rain is at the front glass and the compressors are along the back wall.
    // Walk up to either and it grows.
    const h=s.x.input,i=abi.IN_HEAD,[wide,deep]=locations[v[S.SITE]].plan,x=Number.isFinite(h[i])?h[i]:0,z=Number.isFinite(h[i+2])?h[i+2]:0
    const glass=Math.max(0,x+wide/2+Number(s.has(1))),cases=Math.max(0,z-2.25+deep-.8)
    const left=facing(h,h[i]-1,h[i+1],h[i+2])[0],rear=facing(h,h[i],h[i+1],h[i+2]-1)[0]
    this.bed('rain',v[S.WEATHER]*(zone===5?.23:.055+.12/(1+.35*glass*glass)),bound(left*.7/(1+.12*glass),-.6,.6)||0)
    this.bed('cooler',v[S.BLACKOUT]||v[S.BREAKDOWN]?0:zone===5?.03:.055+.26/(1+.3*cases*cases),bound(rear*.55,-.5,.5)||0)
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
