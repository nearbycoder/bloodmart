import {LOAD_MESH} from '../engine/abi.js'
import {loadArt} from './ink.js'

export function parseCast(buffer) {
  const view=new DataView(buffer)
  const count=view.getUint32(4,true),near=view.getUint32(8,true),far=view.getUint32(12,true)
  const end=16+count*38
  if(view.getUint32(0)!==0x424d4331 || count>65535 || !near || !far || (near+far)*2+end!==buffer.byteLength)
    throw new Error('Malformed Bloodmart character')
  return {count,near,far,attributes:new Uint8Array(buffer,16,count*38),indices:new Uint16Array(buffer,end)}
}
const STRIDE=144,SLOTS=13
export class Company {
  constructor(store,renderer) {
    this.x=store.x
    this.r=renderer
    this.at=this.x.e.blood_alloc(SLOTS*STRIDE*4,16)>>>0
    // Fresh memory holds whatever was there before. A pose nobody writes in full,
    // like the raccoon's, would otherwise inherit it and fold up into nothing.
    new Float32Array(this.x.e.memory.buffer,this.at,SLOTS*STRIDE).fill(0)
    this.cache=new Map()
    this.requested=new Map()
    this.roles=Array.from({length:SLOTS},()=>({id:-1,far:false}))
    this.pending=new Set()
    this.updatePose()
  }
  updatePose(){
    const {x}=this
    x.e.mart_cast(x.h,this.at,SLOTS*STRIDE)
    x.refresh()
    if(this.poses?.buffer!==x.buffer)this.poses=new Float32Array(x.buffer,this.at,STRIDE*SLOTS)
  }
  async setup(){
    const atlas=loadArt('../cast/cast.webp').then(img=>this.r.setTexture(20,img))
    await Promise.all([atlas,this.load(0),this.load(4)])
    this.update()
    await this.wait()
  }
  load(id) {
    if(this.cache.has(id))return Promise.resolve(this.cache.get(id))
    if(this.requested.has(id))return this.requested.get(id)
    const file=id===100?'glove-l':id===101?'glove-r':id===102?'crumbs':id
    const promise=fetch(new URL('../cast/'+file+'.bmc',import.meta.url)).then(async response=>{
      if(!response.ok)throw new Error('Could not load customer '+id)
      const bytes=await response.arrayBuffer()
      const source=new Uint8Array(bytes)
      const buffer=source[0]===0x1f?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes
      const model=parseCast(buffer)
      if(this.cache.size>=15) {
        for(const key of this.cache.keys()){
          if(!this.roles.some(r=>r.id===key)) {this.cache.delete(key);break}
        }
      }
      this.cache.set(id,model)
      return model
    }).finally(()=>this.requested.delete(id))
    this.requested.set(id,promise)
    return promise
  }
  update(){
    this.updatePose()
    if(this.r.lost)return
    for(let i=0;i<SLOTS;i++) {
      const off=i*STRIDE+132,id=this.poses[off],mesh=this.poses[off+1],role=this.roles[i]
      if(id<0){role.id=-1;continue}
      const far=this.poses[off+2]>(role.far?2.485:2.862)
      if(role.id===id&&role.far===far)continue
      role.id=id;role.far=far
      const set=data=>{
        if(role.id!==id||role.far!==far)return
        this.r.setSkin(mesh,data,far)
        this.x.loaded(LOAD_MESH,mesh,2.173,(far?data.far:data.near)/3)
      }
      const cached=this.cache.get(id)
      if(cached)set(cached)
      else{
        this.r.setSkin(mesh,null,false)
        const pending=this.load(id).then(set).catch(error=>{
          console.warn(error.message)
          // The preloaded driver stands in only if a later download fails.
          if(id<100)set(this.cache.get(0))
        }).finally(()=>this.pending.delete(pending))
        this.pending.add(pending)
      }
    }
    this.r.updateSkin(this.poses)
  }
  async wait(){await Promise.all([...this.pending])}
  dispose(){this.x.e.blood_free(this.at,SLOTS*STRIDE*4);this.cache.clear()}
}
