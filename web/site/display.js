// A read-only display case. Extract each distinct shape once from the game's
// Wasm, then let go of the entire simulation. No second set of product models.
import {Experience} from '../engine/core.js'
import {MESH_INFO_WORDS,VERTEX_STRIDE} from '../engine/abi.js'
import {products} from '../content/catalog.mjs'
import {loadArt,surface} from '../game/ink.js'
import {drawCell} from '../game/wrappers.js'
import {printFace} from '../game/print.js'

async function samples(){
  const engine=await Experience.load(fetch(new URL('../bloodmart.wasm',import.meta.url)))
  const {e,h}=engine
  const geometries=new Map()
  const words=Math.max(3,MESH_INFO_WORDS)
  const ptr=e.blood_alloc(words*4,16)
  try{
    return products.map(({id})=>{
      const key=e.mart_package(h,id,ptr,3)
      engine.refresh()
      const dimensions=new Float32Array(engine.buffer,ptr,3).slice()
      if(!geometries.has(key)){
        e.bxr_mesh_info(h,key,ptr,words)
        engine.refresh()
        const [size,count]=new Uint32Array(engine.buffer,ptr,2)
        if(!size||!count)throw Error('Empty product '+id)
        const n=size*VERTEX_STRIDE
        const data=e.blood_alloc((n+count)*4,16)
        e.bxr_copy_mesh(h,key,data,n,data+n*4,count)
        engine.refresh()
        const vertices=new Float32Array(engine.buffer,data,n).slice()
        const indices=new Uint32Array(engine.buffer,data+n*4,count).slice()
        e.blood_free(data,(n+count)*4)
        geometries.set(key,{vertices,indices})
      }
      return {dimensions,mesh:geometries.get(key)}
    })
  }finally{
    e.blood_free(ptr,words*4)
    engine.free()
  }
}

export function program(gl,vs,fs){
  const program=gl.createProgram()
  for(const [id,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const shader=gl.createShader(id)
    gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  return name=>gl.getUniformLocation(program,name)
}

const vertex=`
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec2 uv;
uniform vec3 size;
uniform vec2 turn;
out vec2 v_uv;
out vec3 normal;
out vec3 pos;
vec3 rotate(vec3 v){
  float a=turn.x, b=turn.y;
  vec3 w=vec3(cos(a)*v.x+sin(a)*v.z,v.y,cos(a)*v.z-sin(a)*v.x);
  return vec3(w.x,cos(b)*w.y+sin(b)*w.z,cos(b)*w.z-sin(b)*w.y);
}
void main(){
  pos=rotate(p*size);
  normal=rotate(n/size);
  float zoom=3.7/(3.7-pos.z);
  gl_Position=vec4(pos.xy*zoom,-pos.z*.24,1.0);
  v_uv=vec2(uv.x,1.-uv.y)*.978+.011;
}`
const fragment=`
uniform sampler2D label;
in vec3 normal;
in vec3 pos;
in vec2 v_uv;
out vec4 pixel;
void main(){
  vec3 base=texture(label,v_uv).rgb;
  vec3 eye=normalize(vec3(0.,0.,3.7)-pos);
  vec3 norm=normalize(normal);
  vec3 ray=reflect(-eye,norm);
  float flash=pow(max(0.,dot(ray,normalize(vec3(-.43,.69,.27)))),18.);
  float strip=exp(-45.*abs(ray.x-.62))+.6*exp(-25.*abs(ray.x+.85));
  float sky=max(0.,norm.y*.5+.5);
  float window=max(0.,dot(norm,normalize(vec3(-.4,.7,.67))));
  vec3 light=.67+.26*vec3(sky)+vec3(.3,.29,.25)*window;
  vec3 back=vec3(.65,.76,1.)*.49*max(0.,dot(norm,normalize(vec3(1.2,.1,-.77))));
  float edge=pow(1.-max(0.,dot(norm,eye)),3.);
  pixel=vec4(base*light+back+vec3(.8,.85,1.)*(flash*.23+edge*.11+strip*.19),1.);
}`

export async function turntable(canvas,motion) {
  const c=surface(1200,672)
  const art=[]
  const logo=await loadArt('drop.svg')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  let seq=0
  async function label(product){
    const page=Math.floor(product.family/9)
    if(page<4&&!art[page])art[page]=await loadArt('labels-'+page+'.webp')
  }
  if(!gl){
    const flat=canvas.getContext('2d')
    canvas.setAttribute('aria-label','Product label')
    canvas.parentElement.querySelector('span').hidden=true
    return async product=>{
      const k=++seq
      await label(product)
      if(k!==seq)return
      flat.clearRect(0,0,630,630)
      printFace(flat,art,product,105,25,420,560,product.ink)
    }
  }
  const models=await samples()
  const shader=program(gl,vertex,fragment)
  const angle=shader('turn')
  gl.enable(gl.DEPTH_TEST)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  const texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,2,24]]){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,VERTEX_STRIDE*4,offset)
  }
  let x=-.18,y=-.18,v=0,grab=null,frame=0,count=0,prev=null
  function draw(){
    cancelAnimationFrame(frame)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(angle,x,y)
    if(count)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
    if(!motion.matches&&!grab&&Math.abs(v)>.001){
      v*=.912
      x+=v
      frame=requestAnimationFrame(draw)
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    grab={x:e.clientX,y:e.clientY,turn:x,tilt:y}
    v=0
  })
  canvas.addEventListener('pointermove',e=>{
    if(!grab||!e.isPrimary)return
    const target=grab.turn+(e.clientX-grab.x)*6.283/canvas.clientWidth
    v=Math.max(-.19,Math.min(.19,target-x))*.91
    x=target
    y=Math.max(-1.42,Math.min(1.42,grab.tilt-(e.clientY-grab.y)*3/canvas.clientWidth))
    draw()
  })
  canvas.onlostpointercapture=()=>{grab=null;draw()}
  canvas.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home'].includes(e.key))return
    e.preventDefault()
    v=0
    if(e.key==='Home'){x=0;y=-.18}
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')y+=e.key==='ArrowUp'?.19:-.19
    else x+=e.key==='ArrowLeft'?-.28:.28
    draw()
  }
  return async product=>{
    const k=++seq
    await label(product)
    if(k!==seq)return
    const {id}=product
    const {dimensions:d,mesh}=models[id]
    if(mesh!==prev){
      prev=mesh
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
      count=mesh.indices.length
    }
    drawCell(c,0,1,c.canvas.width,c.canvas.height,id,logo,true,'',art)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c.canvas)
    gl.generateMipmap(gl.TEXTURE_2D)
    const scale=1.61/Math.max(...d)
    gl.uniform3f(shader('size'),d[0]*scale,d[1]*scale,d[2]*scale)
    x=motion.matches?-.19:-.58;y=-.17;v=.04
    canvas.setAttribute('aria-label',product.name+'. Drag or use arrow keys to turn. Home resets the angle.')
    draw()
  }
}
