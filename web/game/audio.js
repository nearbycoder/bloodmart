// Blood owns the till and the positions of the props. This mixer owns
// playback, including the transition between the monitor and a headset.
import * as abi from '../engine/abi.js'
import {S,C,N} from './ids.js'
import {cues,tones} from '../content/rules.mjs'
import {locations} from '../content/world.mjs'
import {tones as synthesize,room,broadcast} from './synth.js'
import {Manager,lines} from './manager.js'

const fallback={barcode:'beep',change:'coin',receipt:'print','tip-jar':'bell'}
const beds=['rain','cooler','awning']
const track='fluorescent-hours'
const names=[...Object.keys(lines),...Object.keys(fallback),...cues.slice(1),...beds]
const every=[...cues,...tones]
// Tuned sounds may be bent further than recordings.
const tuned=new Set(tones)
const dry=new Set(['tap','rain','cooler','dial','thunder'])
const loudness={barcode:.78,change:.72,receipt:.66,'tip-jar':.72,chime:.42,chord:.5,bell:.36,plink:.4,stamp:.8,shutter:.5,voice:.5,grumble:.55,whoosh:.4,dial:.35,step:.62,thunder:1.1,tap:.57,beep:.86,door:.59,thud:.66,print:.7,buzz:.49,traffic:.54,power:.56,spook:.53,coin:.69,glass:.58}
const bound=(n,a,b)=>Math.max(a,Math.min(n,b))
// The site's offline recorder deliberately suspends its clock at each video
// frame. Only live devices need to wait for the browser to allow playback.
const playable=c=>c.state==='running'||typeof c.startRendering==='function'
function request(key){
  const file=new URL('../sound/'+key+'.mp3',import.meta.url)
  return fetch(file,{priority:'low'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
}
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
  playing=new Map()
  beds=new Map()
  manager=new Manager()
  caption=''
  volume=.75
  rain=0
  cooler=0
  awning=0
  paused=false
  away=false
  constructor(mix={music:100,voice:100,effects:100}){
    this.mix=mix
  }
  preload(){
    if(this.loaded||!window.AudioContext)return
    this.loaded=true
    for(const key of names)this.raw.set(key,request(key))
  }
  async decode(name,file){
    try{
      const bytes=await file
      if(!bytes||this.closed)return
      const buffer=await this.ctx.decodeAudioData(bytes)
      if(this.closed)return
      this.clips.set(name,buffer)
      if(beds.includes(name))this.ambient(name)
      return buffer
    }catch{
      // A partial download mustn't hold up the till or the other channels.
    }finally{this.raw.delete(name)}
  }
  unlock(){
    if(!window.AudioContext||this.closed)return
    if(!this.ctx){
      this.preload()
      try{this.ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
      const c=this.ctx
      this.output=c.createGain()
      this.output.gain.value=this.muted?0:this.volume
      // Quiet detail stays audible and a pile-up of coins never clips.
      const master=c.createDynamicsCompressor()
      master.threshold.value=-13;master.ratio.value=4;master.attack.value=.004;master.release.value=.16
      this.output.connect(master).connect(c.destination)
      // Keep one graph through pause, mode changes and XR re-entry.
      this.live=c.createGain()
      this.live.gain.value=this.away||this.paused?0:1
      this.live.connect(this.output)
      this.bus={}
      for(const name of ['music','voice','effects']){
        const gain=this.bus[name]=c.createGain()
        gain.gain.value=this.mix[name]/100
        gain.connect(this.live)
      }
      const echo=c.createConvolver(),wet=c.createGain()
      echo.buffer=room(c);wet.gain.value=.34
      this.shop=c.createGain()
      this.shop.connect(this.bus.effects)
      this.send=c.createGain()
      this.send.connect(echo).connect(wet).connect(this.shop)
      const {bank,talk}=synthesize(c)
      for(const [name,clip] of Object.entries(bank))this.clips.set(name,clip)
      this.talk=talk
      this.crowd=c.createGain()
      this.crowd.connect(this.bus.voice)
      this.dip=c.createGain()
      this.stage=c.createGain();this.stage.gain.value=0
      this.side=c.createStereoPanner?.()??c.createGain()
      this.stage.connect(this.side).connect(this.dip).connect(this.bus.music)
      this.ready=Promise.all([...this.raw].map(([name,file])=>this.decode(name,file)))
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
  }
  setMix(name,value){
    if(!Object.hasOwn(this.mix,name)||!Number.isFinite(value))return
    const n=this.mix[name]=bound(value,0,100)
    if(this.ctx)this.bus[name].gain.setTargetAtTime(n/100,this.ctx.currentTime,.015)
    if(!n)this.stop(name)
  }
  level(n,muted=this.muted) {
    this.muted=muted
    this.volume=bound(n,0,1)
    if(!this.volume||muted)this.stop()
    if(this.output)this.output.gain.setTargetAtTime(muted?0:this.volume,this.ctx.currentTime,.034)
  }
  stop(channel){
    if(!channel||channel==='voice'){
      this.pending=null
      this.speaking=null
      if(this.ctx)this.duck(0)
    }
    for(const [source,bus] of this.playing)if(!channel||channel===bus)source.stop()
  }
  silence(){
    this.stop()
    this.caption=''
  }
  focus(visible,paused=this.paused){
    if(this.away===!visible&&this.paused===paused)return
    this.away=!visible
    this.paused=paused
    const quiet=this.away||paused
    if(quiet)this.silence()
    if(this.ctx)this.live.gain.setTargetAtTime(quiet?0:1,this.ctx.currentTime,.012)
  }
  reset(s){
    this.silence()
    this.manager.reset(s)
    this.signal=s.v[S.SIGNAL]
    this.level(s.v[S.VOLUME]/100)
  }
  ambient(name){
    const c=this.ctx,source=c.createBufferSource(),level=c.createGain()
    const quiet=level.gain
    quiet.value=0
    source.buffer=this.clips.get(name)
    source.loop=true
    const lean=c.createStereoPanner?.()
    source.connect(level)
    if(lean)level.connect(lean).connect(this.bus.effects)
    else level.connect(this.bus.effects)
    source.start()
    this.beds.set(name,{source,quiet,lean:lean?.pan})
    quiet.setTargetAtTime(this[name],c.currentTime,.55)
  }
  // A bed leans towards the wall it comes from.
  bed(name,value,lean=0){
    const b=this.beds.get(name)
    if(b?.lean&&Math.abs(lean-(b.at??0))>.03){b.at=lean;b.lean.setTargetAtTime(lean,this.ctx.currentTime,.1)}
    if(Math.abs(value-this[name])<(value ? .004 : 1e-6))return
    this[name]=value
    this.beds.get(name)?.quiet.setTargetAtTime(value,this.ctx.currentTime,.3)
  }
  play(name,volume=1,rate=1,pan=0,from=null,preview=false){
    if(!this.clips.has(name)&&fallback[name])name=fallback[name]
    const c=this.ctx,babble=this.talk?.[name],clip=babble?babble[Math.floor(Math.random()*babble.length)]:this.clips.get(name)
    const speech=Object.hasOwn(lines,name),channel=babble||speech?'voice':'effects'
    if(!c||!playable(c)||!clip||!this.volume||this.muted||!this.mix[channel]||this.away||this.paused&&!preview)return
    if(!speech&&this.playing.size>=18)return
    // Bags and door chimes give way to words. Transaction cues stay clear.
    const direct=speech||Object.hasOwn(fallback,name)
    const destination=preview?this.output:babble?this.crowd:direct?this.bus[channel]:this.shop
    const source=c.createBufferSource()
    source.buffer=clip
    source.playbackRate.value=tuned.has(name)?bound(rate,.5,4):bound(rate,.68,1.33)
    const gain=c.createGain()
    gain.gain.value=bound(volume,0,1.25)*(loudness[name]||.81)*(preview?this.mix[channel]/100:1)
    source.connect(gain)
    // In a headset you should be able to point at a sound with your eyes shut.
    // Each of these is a convolution, so a pile-up falls back to panning.
    if(from&&this.placed<7&&window.PannerNode){
      const spot=new PannerNode(c,{panningModel:'HRTF',rolloffFactor:0,positionX:from[0],positionY:from[1],positionZ:from[2]})
      this.placed++
      source.addEventListener('ended',()=>{this.placed--;spot.disconnect()})
      gain.connect(spot).connect(destination)
    }else if(Math.abs(pan)>.01&&c.createStereoPanner){
      const spatial=c.createStereoPanner()
      spatial.pan.value=bound(pan,-.85,.85)
      gain.connect(spatial).connect(destination)
    }else gain.connect(destination)
    if(channel==='effects'&&!dry.has(name)&&!preview)gain.connect(this.send)
    if(speech){
      this.speaking?.stop()
      this.speaking=source
      this.duck(clip.duration,true)
    }else if(babble&&!this.speaking)this.duck(.7)
    source.onended=()=>{
      if(source===this.speaking)this.speaking=null
      source.disconnect();gain.disconnect();this.playing.delete(source)
    }
    source.start()
    this.playing.set(source,channel)
  }
  // Speech never writes to the radio's distance, mute or pause gains.
  duck(seconds,manager=false){
    const now=this.ctx.currentTime
    for(const [node,level] of [[this.dip,manager ? .31 : .55],[this.crowd,manager ? .18 : 1],[this.shop,manager ? .47 : 1]]){
      node.gain.cancelScheduledValues(now)
      if(seconds)node.gain.setTargetAtTime(level,now,.018)
      node.gain.setTargetAtTime(1,now+seconds,.23)
    }
  }
  call(s,now){
    const name=this.manager.update(s,now)
    if(this.away||this.paused||s.v[S.QUIET]){
      if(this.caption){
        this.stop('voice')
        this.caption=''
      }
      return
    }
    if(now>=this.captionEnd)this.caption=''
    if(name){
      this.caption=lines[name]
      this.captionEnd=now+3.8
      this.pending=this.volume&&!this.muted&&this.mix.voice&&this.ctx?name:null
      this.pendingIncident=this.manager.incident
      this.deadline=now+.65
    }
    // A first gesture may still be decoding the opening line. Never queue
    // dialogue for later orders, or play a late explanation of a solved leak.
    if(!this.pending)return
    if(now>this.deadline||this.manager.incident!==this.pendingIncident){
      this.pending=null
      return
    }
    if(this.clips.has(this.pending)&&playable(this.ctx)){
      this.play(this.pending)
      this.pending=null
    }
  }
  placed=0
  loud=0
  station=-1
  tuning=0
  async tune(index){
    const token=++this.tuning
    this.station=index
    if(this.song){
      this.song.onended=null
      this.song.stop()
      this.song.disconnect()
      this.song=null
    }
    if(index<0||index>2)return
    // Night Drip alternates the new record and its original live set. The
    // other stations (and the offline fallback) remain entirely synthesized.
    const set=this.reels[index]??=broadcast(index).catch(()=>null)
    // A slow mobile download can join the rotation at the end of a set.
    // Don't hold the local radio silent while the file is in transit.
    if(index===0){
      this.record??=this.decode(track,request(track))
      this.pick??=Promise.race([this.record,new Promise(done=>setTimeout(done,1500))])
      await this.pick
    }
    const spin=async preferRecord=>{
      const record=preferRecord&&index===0&&this.clips.get(track)
      const live=record?null:await set
      const buffer=record||live||(index===0&&await this.record)
      if(!buffer||token!==this.tuning||this.closed)return
      const song=this.song=this.ctx.createBufferSource()
      song.buffer=buffer
      song.loop=index!==0||!this.clips.has(track)||!record&&!live
      if(index===0&&live&&song.loop)this.record.then(clip=>{
        if(clip&&this.song===song)song.loop=false
      })
      song.connect(this.stage)
      song.onended=()=>{
        song.disconnect()
        if(this.song===song)spin(!!live)
      }
      song.start()
    }
    await spin(true)
  }
  reels=[]
  // The set stays where it is on the counter while you walk away from it.
  place(x,left,playing){
    if(!this.stage)return
    const h=x.input
    const [right,up,back]=facing(h,left?-1.44:1.44,1.03,-.345),far=Math.hypot(right,up,back)
    const level=this.song?.buffer===this.clips.get(track) ? .34 : .4
    const loud=playing&&this.song&&Number.isFinite(far)?level/Math.max(1,far*.62):0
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
      // The spatial beep is the reader. A till beep in state() can mean a
      // card approval instead. Only the final coin rings the glass jar.
      const key=a===C.beep?'barcode':a===C.bell?'tip-jar':every[a]
      this.play(key,f[i+2]*fade,f[i+3],known?at[0]/Math.max(.68,dist):0,vr&&known&&dist>.05?at:null)
    }
  }
  state(s,pulse){
    const {v}=s,zone=v[S.ZONE]
    if(this.manager.epoch!==s.epoch||this.manager.day!==v[S.DAY])this.reset(s)
    this.focus(!this.away,!!v[S.PAUSE])
    if(v[S.VOLUME]/100!==this.volume)this.level(v[S.VOLUME]/100)
    this.call(s,performance.now()/1000)
    const station=v[S.STATION]>2||!this.volume||this.muted||!this.mix.music?-1:v[S.STATION]
    if(this.ctx&&station!==this.station&&(station===-1||!this.away&&!this.paused))this.tune(station)
    this.place(s.x,v[S.LEFT]===1,!v[S.BLACKOUT]&&!this.paused)
    // Rain is at the front glass and the compressors are along the back wall.
    // Walk up to either and it grows.
    const h=s.x.input,i=abi.IN_HEAD,[wide,deep]=locations[v[S.SITE]].plan,x=Number.isFinite(h[i])?h[i]:0,z=Number.isFinite(h[i+2])?h[i+2]:0
    const glass=Math.max(0,x+wide/2+Number(s.has(1))),cases=Math.max(0,z-2.25+deep-.8)
    const left=facing(h,h[i]-1,h[i+1],h[i+2])[0],rear=facing(h,h[i],h[i+1],h[i+2]-1)[0]
    const windowPan=bound(left*.7/(1+.12*glass),-.6,.6)||0
    const weather=v[S.WEATHER]
    this.bed('rain',weather*(zone===5?.23:.055+.12/(1+.35*glass*glass)),windowPan)
    this.bed('awning',weather*(zone===5?.36:.085+.22/(1+.36*glass*glass)),windowPan)
    this.bed('cooler',v[S.BLACKOUT]||v[S.BREAKDOWN]?0:zone===5?.03:.055+.26/(1+.3*cases*cases),bound(rear*.55,-.5,.5)||0)
    const signal=v[S.SIGNAL]
    if(this.signal===signal)return
    const present=this.signal!==undefined
    this.signal=signal
    const note=v[S.NOTE],cue=v[S.SOUND]
    if(!present||!cue||note===N.scan||note===N.bag)return
    const key=cue===C.coin&&note===N.count?'change':cue===C.print&&note===N.receipt?'receipt':every[cue]
    this.play(key,1,1+(signal%4-1)*.015)
    pulse?.(s.aim[5]||0,cue===C.buzz?.46:.225,cue===C.buzz?92:33)
  }
  close(){
    this.closed=true
    this.silence()
    this.tune(-1)
    for(const {source} of this.beds.values())source.stop()
    this.ctx?.close()
  }
}
