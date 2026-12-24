import * as abi from '../abi.js'

// Camera independent of tracking space. `up` can be supplied for a vertical
// view, where a yaw alone does not define the roll of the sensor.
export function lens(input,eye,target,fov,aspect,up=[0,1,0],near=.055,far=65){
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2]
  const unit=v=>{
    const n=Math.hypot(...v)
    if(n<1e-8)throw RangeError('The optical axis and the sensor up vector must span a plane')
    return v.map(x=>x/n)
  }
  const z=unit(eye.map((a,i)=>a-target[i])),x=unit(cross(up,z)),y=cross(z,x)
  const f=1/Math.tan(fov*.5)
  input[abi.IN_VIEW_COUNT]=1
  input[abi.IN_BLEND]=abi.BLEND_OPAQUE
  input[abi.IN_MODE]=abi.MODE_FLAT
  input[abi.IN_BEAT]=abi.NO_BEAT
  input.set([...eye,0,0,0,1],abi.IN_HEAD)
  input.set([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1,
    f/aspect,0,0,0,0,f,0,0,0,0,(near+far)/(near-far),-1,0,0,2*near*far/(near-far),0],abi.IN_VIEWS)
}

// Allocate one back buffer only. The CPU never waits for an earlier frame.
// The consumer can keep showing the previous picture until the fence signals.
export class AuxiliaryView {
  constructor(x,renderer,width,height){
    this.x=x
    this.width=width
    this.height=height
    this.renderer=renderer
    this.bytes=width*height*4
    this.pixels=new Uint8Array(this.bytes)
    this.layout=['input','out','inst','draws','env']
    this.sizes=this.layout.map(name=>x.size[name])
    this.length=this.sizes.reduce((sum,n)=>sum+n,0)
    this.base=x.e.blood_alloc(this.length*4,16)>>>0
    if(!this.base)throw Error('Could not allocate camera buffers')
    this.bind()
    this.input.fill(0)
    this.resources()
    this.listeners=new AbortController()
    renderer.gl.canvas.addEventListener('webglcontextrestored',()=>this.resources(),{signal:this.listeners.signal})
  }
  bind(){
    const {x}=this
    x.refresh()
    if(this.memory===x.buffer)return
    this.memory=x.buffer
    this.args=[]
    let offset=this.base
    this.layout.forEach((name,i)=>{
      const View=name==='out'||name==='draws'?Uint32Array:Float32Array
      this[name]=new View(x.buffer,offset,this.sizes[i])
      this.args.push(offset,this.sizes[i])
      offset+=4*this.sizes[i]
    })
  }
  resources(){
    const {width,height}=this,gl=this.renderer.gl
    this.fence=null
    this.framebuffer=gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.framebuffer)
    const attach=(attachment,kind)=>{
      const target=gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER,target)
      gl.renderbufferStorage(gl.RENDERBUFFER,kind,width,height)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,target)
      return target
    }
    this.color=attach(gl.COLOR_ATTACHMENT0,gl.RGBA8)
    this.depth=attach(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24)
    const status=gl.checkFramebufferStatus(gl.FRAMEBUFFER)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.bindRenderbuffer(gl.RENDERBUFFER,null)
    if(status!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete camera framebuffer '+status)
    this.pbo=gl.createBuffer()
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.pbo)
    gl.bufferData(gl.PIXEL_PACK_BUFFER,this.bytes,gl.STREAM_READ)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
  }
  submit(capture,eye,target,fov,up){
    if(this.fence||this.renderer.lost)return false
    const {x,renderer}=this,gl=renderer.gl
    this.bind()
    lens(this.input,eye,target,fov,this.width/this.height,up)
    this.input[abi.IN_TIME]=x.input[abi.IN_TIME]
    capture(x.h,...this.args)
    this.bind()
    renderer.drawCamera(this,this)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.framebuffer)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.pbo)
    gl.readPixels(0,0,this.width,this.height,gl.RGBA,gl.UNSIGNED_BYTE,0)
    this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
    gl.flush()
    return true
  }
  poll(){
    if(!this.fence||this.renderer.lost)return null
    const gl=this.renderer.gl
    const ready=gl.clientWaitSync(this.fence,0,0)
    if(ready===gl.TIMEOUT_EXPIRED)return null
    gl.deleteSync(this.fence)
    this.fence=null
    if(ready===gl.WAIT_FAILED)return null
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.pbo)
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,this.pixels)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    return this.pixels
  }
  dispose(){
    this.listeners.abort()
    const gl=this.renderer.gl
    if(this.fence)gl.deleteSync(this.fence)
    gl.deleteBuffer(this.pbo)
    gl.deleteFramebuffer(this.framebuffer)
    gl.deleteRenderbuffer(this.color)
    gl.deleteRenderbuffer(this.depth)
    if(this.base)this.x.e.blood_free(this.base,this.length*4)
    this.base=0
  }
}
