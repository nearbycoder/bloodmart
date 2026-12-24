// The mode list, the store tour and the trailer. Every picture here comes out
// of tools/site/capture.mjs, which photographs the shipped game.
import {locations,modes} from '../content/world.mjs'
import {icon} from '../icons.js'
import {program} from './display.js'

const el=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const set=(id,value)=>{el(id).textContent=value}
const pad=i=>String(i).padStart(2,'0')
// Clips and the trailer are cut last. Until then the stills stand on their own.
const footage=false
const media=name=>new URL('../media/'+name,import.meta.url).href

// Only the modes with their own footage are listed, in the order they sell.
const listed=[0,2,4,9,5,11,6,3,8,10]
const sample=el('sample'),toggle=document.querySelector('.preview-toggle')
let halted=reduce.matches,near=false
function roll(){
  if(!footage)return
  if(near&&!halted)sample.play().catch(()=>{})
  else sample.pause()
  toggle.innerHTML=icon(halted?'play':'pause')
  toggle.setAttribute('aria-label',halted?'Play preview':'Pause preview')
}
toggle.onclick=()=>{halted=!halted;roll()}
const buttons=listed.map(id=>{
  const b=document.createElement('button')
  b.textContent=modes[id].name
  b.onclick=()=>choose(id)
  el('modes').append(b)
  return b
})
function choose(id){
  const m=modes[id],at=listed.indexOf(id)
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===at)))
  set('mode-n',m.tag)
  set('mode-name',m.name)
  set('mode-desc',m.description)
  const go=el('mode-play')
  go.href='./play.html?mode='+KEYS[id]
  go.setAttribute('aria-label','Play '+m.name)
  sample.poster=media('mode-'+KEYS[id]+'.webp')
  if(footage)sample.src=media('mode-'+KEYS[id]+'.mp4')
  sample.setAttribute('aria-label',m.name+' gameplay')
  if(near)roll()
}
const KEYS=['career','cashier','night','sandbox','rush','stock','gas','hardcore','asmr','chaos','daily','horror','training']
choose(0)
new IntersectionObserver(([e])=>{near=e.isIntersecting;roll()}).observe(sample)

const viewer=el('viewer'),places=el('places'),photo=el('store-photo')
places.append(...locations.map(l=>new Option(l.name+', '+l.town,l.id)))
let store=0,pano=null,wanted=false
function visit(id){
  store=(id+locations.length)%locations.length
  const l=locations[store]
  places.value=store
  set('town',l.town);set('store-name',l.name);set('store-description',l.description)
  set('store-index',pad(store+1)+' / '+pad(locations.length))
  photo.src=media('store-'+store+'.webp')
  photo.alt='Inside '+l.name
  el('visit').href='./play.html?mode=sandbox&site='+store
  if(wanted)look()
}
async function look(){
  const id=store
  pano??=await panorama(el('pano'))
  if(!pano)return
  const image=new Image()
  image.src=media('pano-'+id+'.webp')
  try{await image.decode()}catch{return}
  if(id!==store)return
  pano.show(image)
  el('pano').hidden=false
}
places.onchange=()=>visit(+places.value)
document.querySelectorAll('[data-place]').forEach(b=>{b.onclick=()=>visit(store+ +b.dataset.place)})
visit(0)
const arrive=new IntersectionObserver(([e])=>{
  if(!e.isIntersecting)return
  arrive.disconnect();wanted=true;look()
},{rootMargin:'300px'})
arrive.observe(viewer)

const full=el('expand')
full.onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen()
  else if(viewer.requestFullscreen)viewer.requestFullscreen().catch(()=>viewer.classList.toggle('full'))
  else viewer.classList.toggle('full')
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')viewer.classList.remove('full')})

async function panorama(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false})
  if(!gl){document.querySelector('.pan-hint').hidden=true;return null}
  const shader=program(gl,`
out vec2 at;
void main(){at=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(at,0.,1.);}`,`
uniform sampler2D room;
uniform vec4 lens;
in vec2 at;
out vec4 pixel;
void main(){
  vec3 d=normalize(vec3(at*lens.xy,-1.));
  float c=cos(lens.w),s=sin(lens.w);
  d=vec3(d.x,c*d.y-s*d.z,c*d.z+s*d.y);
  float turn=(atan(d.x,-d.z)+lens.z)/6.2831853;
  pixel=vec4(textureLod(room,vec2(fract(turn+.5),.5-asin(clamp(d.y,-1.,1.))/3.1415927),0.).rgb,1.);
}`)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  let yaw=.12,pitch=-.08,spin=0,grab=null,frame=0,ready=false
  function draw(){
    cancelAnimationFrame(frame)
    if(!ready)return
    const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h)
    const tall=w/h>1.2?.62:.8
    gl.uniform4f(shader('lens'),tall*w/h,tall,yaw,pitch)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(!grab&&Math.abs(spin)>.0004&&!reduce.matches){
      spin*=.94;yaw+=spin;frame=requestAnimationFrame(draw)
    }
  }
  const nod=n=>{pitch=Math.max(-1.1,Math.min(1.1,n))}
  viewer.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.target.closest('button'))return
    viewer.setPointerCapture(e.pointerId)
    grab={x:e.clientX,y:e.clientY,yaw,pitch};spin=0
  })
  viewer.addEventListener('pointermove',e=>{
    if(!grab||!e.isPrimary)return
    const k=1.9/viewer.clientHeight,next=grab.yaw-(e.clientX-grab.x)*k
    spin=Math.max(-.06,Math.min(.06,next-yaw))
    yaw=next
    nod(grab.pitch+(e.clientY-grab.y)*k)
    viewer.classList.add('moved')
    draw()
  })
  viewer.addEventListener('lostpointercapture',()=>{grab=null;draw()})
  viewer.addEventListener('keydown',e=>{
    const [x,y]={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]}[e.key]||[]
    if(x===undefined)return
    e.preventDefault()
    yaw+=x;nod(pitch+y);viewer.classList.add('moved');draw()
  })
  new ResizeObserver(draw).observe(canvas)
  return {show(image){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image)
    ready=true
    draw()
  }}
}

toggle.hidden=!footage
document.querySelectorAll('[data-trailer]').forEach(b=>{b.hidden=!footage})
const cinema=el('cinema'),film=el('trailer')
document.querySelectorAll('[data-trailer]').forEach(b=>{b.onclick=()=>{
  film.src||=media('trailer.mp4')
  film.poster=media('cover.webp')
  cinema.showModal()
  film.play().catch(()=>{})
}})
cinema.querySelector('.reel button').onclick=()=>cinema.close()
cinema.onclick=e=>{if(e.target===cinema)cinema.close()}
cinema.addEventListener('close',()=>film.pause())
