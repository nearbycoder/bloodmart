import {Runtime} from './runtime.js'
import {Director} from './director.js'
import {M} from './ids.js'
import {access,siteDefault} from './panels.js'
import {locations} from '../content/world.mjs'

const status=document.querySelector('#status'),loading=document.getElementById('loading')
const progress=loading.querySelector('progress')
const retry=document.getElementById('retry')
document.getElementById('again').onclick=()=>location.reload()
function failure(error) {
  loading.hidden=false
  loading.classList.remove('ready')
  retry.hidden=false
  progress.hidden=true
  status.textContent=error.message||'Something went wrong while opening the store.'
  document.documentElement.dataset.ready='error'
}
function stage(label,fraction){
  progress.value=Math.round(fraction*100)
  status.textContent=label
}
async function play(){
  const args=new URLSearchParams(location.search)
  const r=new Runtime(document.getElementById('store'))
  r.onError=failure
  const name=args.get('mode')
  const mode=Object.hasOwn(M,name)?M[name]:r.storage.recent()
  const site=args.has('site')?Number(args.get('site')):-1
  const pick=access(mode)&&Number.isInteger(site)&&site>=0&&site<locations.length
  await r.load(mode,pick?site:siteDefault(mode),stage)
  const d=new Director(r)
  r.start(d)
  if(pick&&r.resumed&&site!==d.place){
    d.choose(mode)
    d.startSite=site
  }
  if(args.get('menu')==='modes')d.show('modes')
  if(args.get('menu')==='help')d.show('help')
  if(args.get('menu')==='vr'&&r.supported)d.show('pause')
  d.hud.visible(true)
  document.documentElement.dataset.ready='yes'
  loading.classList.add('ready')
  setTimeout(()=>{if(!r.error)loading.hidden=true},430)
}
play().catch(error=>{console.error(error);failure(error)})
