import {Experience} from '../engine/core.js'
import * as abi from '../engine/abi.js'
import {createGLRenderer} from '../engine/gl/renderer.js'
import {createFlatControls} from '../engine/flat/controls.js'
import {Company} from '../game/cast.js'
import {Store} from '../game/bridge.js'
import {S,M,A} from '../game/ids.js'
import {makeTextures} from '../game/textures.js'
const canvas=document.querySelector('canvas')
const options=new URLSearchParams(location.search)
canvas.width=+(options.get('w')||innerWidth)
canvas.height=+(options.get('h')||innerHeight)
try {
  const [x,renderer]=await Promise.all([Experience.load(fetch('../bloodmart.wasm')),createGLRenderer(canvas)])
  if(!renderer)throw new Error('No WebGL2 context')
  const store=new Store(x)
  const flat=createFlatControls(canvas,{position:[0,1.514,.39],lookAt:[0,1.182,-.82],fov:1.21,distance:1,move:'stick'})
  store.start(+(options.get('mode')||0),+options.get('seed')||37248,+(options.get('site')||0),20261224)
  if(!options.has('closed'))store.act(A.open)
  const company=new Company(store,renderer)
  const textures=await makeTextures(renderer,store)
  await company.setup()
  let time=0
  function step(dt=1/60) {
    time+=dt
    flat.write(x.input,canvas.width,canvas.height,dt)
    x.input[abi.IN_TIME]=time
    x.input[abi.IN_DT]=dt
    x.frame()
    x.sync(renderer)
    company.update()
    store.step()
    textures.update(store,time)
  }
  function render(dt=1/60){
    step(dt)
    textures.security.update(time)
    renderer.begin(x)
    renderer.drawFlat(x)
  }
  function camera(pos,target,fov=1.21){
    flat.place(...pos)
    flat.lookAt(...target)
    flat.fov=fov
  }
  step()
  renderer.prepare(x)
  await renderer.ready()
  for(let i=0;i<30;i++)step(1/30)
  if(options.has('zone')){store.act(A.teleport,+options.get('zone'));step()}
  if(options.has('view')){const c=options.get('view').split(',').map(Number);camera(c.slice(0,3),c.slice(3,6),c[6])}
  await company.wait()
  render()
  window.studio={x,company,renderer,flat,store,textures,step,render,A,M,S,camera,canvas}
  document.documentElement.dataset.ready='yes'
  if(options.has('live'))requestAnimationFrame(function loop(){render();requestAnimationFrame(loop)})
} catch(e){
  console.error(e)
  document.querySelector('pre').textContent=e.stack
  document.documentElement.dataset.ready='error'
}
