import {S,A,L,I,HEAD,SPAN,WORDS} from './ids.js'

// The authoritative state is owned by Blood. These two pages in the same Wasm
// memory let JS read the ledger and pointer hits with no JSON or frame garbage.
export class Store {
  constructor(experience) {
    const {e,h}=experience
    this.x=experience
    this.e=e
    this.h=h
    this.rev=-1
    this.flights=0
    this.page=e.blood_alloc(WORDS*4,16)>>>0
    this.pointer=e.blood_alloc(64,16)>>>0
    this.read()
  }
  view() {
    this.x.refresh()
    if(this.memory===this.x.buffer)return
    this.memory=this.x.buffer
    this.v=new Int32Array(this.memory,this.page,WORDS)
    this.aim=new Float32Array(this.memory,this.pointer,16)
  }
  read() {
    this.rev=this.e.mart_read(this.h,this.page,WORDS)
    this.view()
    this.base=HEAD+this.v[S.SITE]*SPAN
  }
  step(){
    const rev=this.e.mart_aim(this.h,this.pointer,16)
    this.view()
    if(rev!==this.rev)this.read()
    let flags=0
    for(let i=0;i<5;i++)if(this.aim[7+i]>=0)flags|=1<<i
    this.flights=flags
  }
  get(key){return this.v[key]}
  local(key,id=0){return this.v[this.base+key+id]}
  has(bit){return !!(this.local(L.UPGRADES)&(1<<bit))}
  fresh(id){const until=this.local(I.EXPIRES,id);return !until||until>=this.v[S.DAY]}
  act(a,x=0,y=0){
    if(!Number.isInteger(a)||!Number.isInteger(x)||!Number.isInteger(y))throw TypeError('Commands need integer arguments')
    const ok=this.e.mart_act(this.h,a,x,y)
    this.read()
    return !!ok
  }
  start(mode,seed,site,date) {
    this.e.mart_new(this.h,mode,seed,site,date)
    this.read()
  }
  restore(words) {
    if(!(words instanceof Int32Array)||words.length!==WORDS)return false
    this.view()
    this.v.set(words)
    const ok=this.e.mart_restore(this.h,this.page,WORDS)
    this.read()
    return !!ok
  }
  bake(renderer){
    const size=65536
    const p=this.e.blood_alloc(size*4,16)>>>0
    try {
      const n=this.e.mart_occluders(this.h,p,size)
      this.view()
      renderer.setOccluders(new Float32Array(this.memory,p,n*10))
    } finally {
      this.e.blood_free(p,size*4)
    }
  }
  dispose(){
    this.e.blood_free(this.page,WORDS*4)
    this.e.blood_free(this.pointer,64)
    this.x.free()
  }
}
