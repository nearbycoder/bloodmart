import * as abi from '../engine/abi.js'
import {Experience} from '../engine/core.js'
import {createGLRenderer} from '../engine/gl/renderer.js'
import {createFlatControls} from '../engine/flat/controls.js'
import {createXRInput} from '../engine/xr/input.js'
import {createQuality} from '../engine/xr/adapt.js'
import {supportedModes,openSession} from '../engine/xr/session.js'
import {Company} from './cast.js'
import {Store} from './bridge.js'
import {AudioBank} from './audio.js'
import {Storage} from './saves.js'
import {makeTextures} from './textures.js'
import {S,A,PH} from './ids.js'

// Blood XR owns poses, inputs, GPU resources and session negotiation. A single
// simulation and frame function survive switching into and out of a headset.
export class Runtime {
  time=0
  last=0
  poseLostAt=0
  vr=false
  supported=false
  entering=false
  running=false
  first=false
  fps=0
  error=null
  constructor(canvas){
    this.canvas=canvas
    this.modes=supportedModes().then(m=>this.supported=m.vr)
    this.storage=new Storage(message=>this.director?.notice(message,true))
    this.audio=new AudioBank(this.storage.mix())
    this.flatTick=this.flatTick.bind(this)
    this.vrTick=this.vrTick.bind(this)
    this.pulse=(hand,strength,ms)=>this.xrInput?.pulse(hand,strength,ms)
    // A phone can suspend a running context between two gestures.
    const listen=()=>{
      if(!this.vr&&!document.hidden)this.audio.focus(true)
      this.audio.unlock()
    }
    window.addEventListener('pointerdown',listen,true)
    window.addEventListener('keydown',listen,true)
    window.addEventListener('blur',()=>{if(!this.vr&&!this.entering)this.audio.focus(false)})
    window.addEventListener('focus',()=>{if(!this.vr)this.audio.focus(!document.hidden)})
    this.flat=createFlatControls(canvas,{position:[0,1.514,.39],lookAt:[0,1.182,-.82],move:'stick',distance:.85,fov:1.21})
    this.sizing=new ResizeObserver(()=>this.resize())
    this.sizing.observe(canvas)
    this.resize()
  }
  resize(){
    if(this.vr)return
    const {canvas}=this
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    if(!w||!h)return
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3000000/(w*h)))
    const width=Math.round(w*dpr),height=Math.round(h*dpr)
    if(width!==canvas.width||height!==canvas.height){
      canvas.width=width;canvas.height=height
      this.flat.fov=w/h<.88?1.46:1.21
    }
  }
  center(zone=0){
    // A modest downward angle keeps the reader and the visitor in one glance.
    const pitch=zone===0?.269:zone===3?.175:zone===4?.067:zone===7?.176:zone===10?.203:zone===8?.393:[1,2,9].includes(zone)?.229:.081
    this.flat.place(0,1.514,.39)
    this.flat.lookAt(0,1.514-Math.tan(pitch),-.61)
  }
  async load(mode,site,stage){
    stage('Unlocking the doors',.12)
    const [x,renderer]=await Promise.all([Experience.load(fetch(new URL('../bloodmart.wasm',import.meta.url))),createGLRenderer(this.canvas)])
    if(!renderer)throw Error('WebGL 2 is unavailable. Enable hardware acceleration or try another browser.')
    this.renderer=renderer
    this.x=x
    const s=this.store=new Store(x)
    this.resumed=this.storage.load(s,mode,site)
    this.audio.reset(s)
    const company=this.company=new Company(s,renderer)
    stage('Stocking 360 products',.34)
    const pending=company.setup()
    this.textures=await makeTextures(renderer,s)
    stage('Switching on the coolers',.67)
    this.prepare(0)
    renderer.prepare(x)
    await Promise.all([pending,this.modes,renderer.ready()])
    stage('Counting the drawer',.88)
    this.prepare(0)
    await company.wait()
    // Critical textures and cast first. Decoding still needs a user gesture.
    this.audio.preload()
    renderer.begin(x)
    renderer.drawFlat(x)
    stage('Ready for work',1)
    this.canvas.addEventListener('webglcontextlost',()=>this.freeze('Restoring graphics…'))
    this.canvas.addEventListener('webglcontextrestored',()=>{
      this.last=0
      this.director?.notice('Graphics restored')
    })
    document.addEventListener('visibilitychange',()=>{
      if(!this.vr)this.audio.focus(!document.hidden)
      if(document.hidden&&!this.vr)this.freeze()
      this.last=0
    })
    window.addEventListener('pageshow',()=>{this.last=0;this.audio.focus(!document.hidden)})
    window.addEventListener('pagehide',()=>{this.audio.focus(false);this.storage.save(s,true)})
  }
  prepare(dt,frame,pose){
    const {x,renderer,company,store}=this
    if(pose)this.xrInput.write(frame,pose,x.input)
    else this.flat.write(x.input,this.canvas.width,this.canvas.height,dt)
    x.input[abi.IN_TIME]=this.time
    x.input[abi.IN_DT]=dt
    x.input[abi.IN_BEAT]=abi.NO_BEAT
    x.frame()
    x.sync(renderer)
    company.update()
    store.step()
    this.textures.update(store,this.time)
  }
  frame(now,frame,pose) {
    const {renderer,store,director,x}=this
    if(renderer.lost)return
    const span=this.last?(now-this.last)/1000:0
    this.last=now
    const dt=span>0&&span<.25?Math.min(.05,span):0
    if(dt>0)this.fps+=((1/span)-this.fps)*.065
    this.time+=dt
    this.prepare(dt,frame,pose)
    this.audio.state(store,this.pulse)
    this.audio.events(x,this.pulse)
    if(this.first){
      this.first=false
      director.afterSwitch()
    }
    this.textures.security.update(this.time,director.page==='camera')
    director.update()
    this.storage.save(store)
    renderer.begin(x)
    if(pose) {
      this.quality.update(now,pose)
      renderer.drawXR(x,frame,pose)
    } else renderer.drawFlat(x)
  }
  start(director) {
    this.director=director
    this.running=true
    this.last=0
    this.flatRequest=requestAnimationFrame(this.flatTick)
  }
  flatTick(now){
    if(!this.running||this.vr)return
    try{this.frame(now)}catch(error){this.fail(error);return}
    this.flatRequest=requestAnimationFrame(this.flatTick)
  }
  vrTick(now,frame){
    if(!this.running||!this.xr||this.xr.ended)return
    this.xr.session.requestAnimationFrame(this.vrTick)
    try{
      const pose=frame.getViewerPose(this.xr.space)
      if(!pose||!this.xr.visible){
        this.audio.focus(false)
        if(this.xr.visible&&this.last)this.poseLostAt=this.last
        this.last=0
        return
      }
      // Without a viewer pose Blood receives no frames to age a missing
      // grip. Apply the same grace period before sampling the hands again.
      if(this.poseLostAt&&now-this.poseLostAt>164)this.freeze()
      this.poseLostAt=0
      this.audio.focus(true)
      this.frame(now,frame,pose)
    }catch(error){this.fail(error)}
  }
  fail(error) {
    this.error=error
    console.error(error)
    this.running=false
    this.audio.focus(false)
    this.xr?.end()
    this.onError?.(error)
  }
  async enter() {
    if(this.entering||this.vr||!this.supported)return
    this.entering=true
    this.audio.unlock()
    this.storage.save(this.store,true)
    try {
      const xr=await openSession({
        mode:'immersive-vr',wants:this.x.wants,targetHz:this.x.targetHz,renderer:this.renderer,
        onVisibility:visible=>{this.audio.focus(visible);if(!visible)this.freeze();this.last=0},
        onEnd:()=>this.leave()
      })
      if(xr.ended)return
      this.audio.focus(false)
      this.vr=this.store.vr=true
      this.xr=xr
      this.xrInput=createXRInput(xr.session,xr.space,xr)
      this.quality=createQuality(xr,this.renderer)
      this.first=true
      this.poseLostAt=0
      this.last=0
      cancelAnimationFrame(this.flatRequest)
      this.director.beforeSwitch()
      this.renderer.prepare(this.x)
      await this.renderer.ready()
      if(!xr.ended)xr.session.requestAnimationFrame(this.vrTick)
    }catch(error){
      this.director.notice(error.message||'Could not start VR',true)
      this.xr?.end()
    }finally{this.entering=false}
  }
  leave(){
    if(!this.vr)return
    this.audio.silence()
    this.audio.focus(!document.hidden)
    this.vr=this.store.vr=false
    this.xrInput?.clear(this.x.input)
    this.xr=this.xrInput=this.quality=null
    this.first=true
    this.director.beforeSwitch()
    this.last=0
    this.center()
    this.resize()
    if(this.running)this.flatRequest=requestAnimationFrame(this.flatTick)
  }
  freeze(reason){
    this.storage.save(this.store,true)
    const phase=this.store.v[S.PHASE]
    if((phase===PH.open||this.vr&&phase===PH.receipt)&&!this.store.v[S.PAUSE])this.director?.show('pause')
    if(reason)this.director?.notice(reason)
  }
}
