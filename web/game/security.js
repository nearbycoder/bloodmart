import {AuxiliaryView} from '../engine/gl/camera.js'
import {OUT_DRAWS,DRAW_MATERIAL,DRAW_STRIDE,MATERIAL_STRIDE,MAT_TEXTURE} from '../engine/abi.js'
import {S,L,T,EV,HIT} from './ids.js'
import {locations} from '../content/world.mjs'
import {surface} from './ink.js'
import {camera} from './screens.js'

function position(s,index){
  const {v}=s,site=locations[v[S.SITE]]
  const left=-site.plan[0]/2-Number(s.has(1))
  const back=2.25-site.plan[1]
  if(index===0)return [[2.02,2.63,.975],[-.34,.98,-.967],1.006]
  if(index===1)return [[left+2.48,2.511,1.853],[left+.083,1.16,-1.152],1.014]
  if(index===2){
    if(v[S.PROBLEM]===T.suspect)return [[1.735,2.301,-2.918],[-.15,1.094,-1.449],.931]
    return [[left+1.04,2.541,back+1.86],[1.091,1.022,-1.276],1.031]
  }
  if(v[S.INCIDENT]===EV.ghost||v[S.INCIDENT]===EV.visitor)
    return [[left+.366,2.236,-1.235],[-2.31,1.271,-2.017],.968]
  return [[-left-1.21,2.533,back+3.734],[-.124,1.074,back+.863],1.063]
}

function visible(x){
  for(let d=0;d<x.out[OUT_DRAWS]*DRAW_STRIDE;d+=DRAW_STRIDE){
    const i=x.draws[d+DRAW_MATERIAL]
    if(x.materials[i*MATERIAL_STRIDE+MAT_TEXTURE]===16)return true
  }
  return false
}

export class Security {
  next=0
  rendered=0
  cached=-1
  capturing=-1
  frames=0
  constructor(store,renderer,live){
    this.store=store;this.renderer=renderer;this.live=live
    this.source=surface(448,288)
    this.image=this.source.createImageData(448,288)
    this.view=new AuxiliaryView(store.x,renderer,448,288)
    store.view()
    this.paint(0,false)
  }
  paint(t,show){
    camera(this.live,this.store,t,show?this.source.canvas:null)
    this.renderer.setTexture(16,this.live.canvas)
    this.rendered++
  }
  update(t,open=false){
    const {store:s,view}=this
    const {v}=s,slot=v[S.CAMERA]
    const id=((s.epoch*16+v[S.SITE])*4+slot)*8+v[S.BLACKOUT]+(v[S.PROBLEM]===T.suspect?2:0)+(v[S.INCIDENT]===EV.ghost?4:0)
    const px=view.poll()
    if(px&&this.capturing===id&&!v[S.BLACKOUT]) {
      this.image.data.set(px);this.source.putImageData(this.image,0,0)
      this.paint(t,true);this.frames++
    }
    if(this.cached!==id){
      this.cached=id
      this.next=t
      this.paint(t,false)
    }
    if(this.next>t||v[S.BLACKOUT]||view.fence)return
    const watching=open||v[S.ZONE]===6||s.aim[0]===HIT.camera
    if(!watching&&!visible(s.x))return
    if(view.submit(s.e.mart_camera,...position(s,slot))){
      this.next=t+(watching?.166:.61)
      this.capturing=id
      s.view()
    }
  }
}
