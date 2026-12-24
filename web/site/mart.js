import {decorate,icon} from '../icons.js'
import {rain} from './rain.js'
const el=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
decorate()
rain(el('rain'),reduce)
const menu=el('burger'),nav=el('links')
function expand(open){
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation')
  nav.classList.toggle('open',open)
  nav.parentElement.classList.toggle('expanded',open)
  menu.innerHTML=icon(open?'close':'menu')
}
menu.onclick=()=>expand(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&nav.classList.contains('open'))expand(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){expand(false);menu.focus()}})
const ticker=['Open 24 hours','Hot coffee • Cold pizza','Now hiring','No refunds on ghosts','Fresh slushies','Penny rolls welcome','Lottery tickets','Free parking']
const stream='<div class="repeat">'+ticker.map(story=>'<b>★</b>'+story).join('')+'</div>'
el('ticker').innerHTML=stream.repeat(4)
const audio=el('audio'),bed=new Audio()
bed.preload='none'
bed.src='./sound/rain.mp3'
bed.volume=.44
bed.loop=true
function noise(on) {
  audio.innerHTML=icon(on?'sound':'muted')
  audio.setAttribute('aria-pressed',String(on))
  audio.setAttribute('aria-label',audio.title=on?'Mute rain ambience':'Play rain ambience')
}
audio.onclick=()=>{
  if(bed.paused)bed.play().catch(()=>noise(false))
  else bed.pause()
}
bed.addEventListener('playing',()=>noise(true))
bed.addEventListener('pause',()=>noise(false))
const mask=el('bandit'),warning=mask.firstElementChild
const replies=['Paid in cash.','It was like this.','Check aisle 3!','Call my lawyer.','I have a coupon.']
let n=0,timeout
mask.onclick=()=>{
  warning.textContent=replies[n++%replies.length]
  clearTimeout(timeout)
  timeout=setTimeout(()=>warning.textContent='',2200)
}

import {products,departments,families} from '../content/catalog.mjs'
import {people} from '../content/people.mjs'
import {modes,locations} from '../content/world.mjs'
import {modes as names} from '../content/rules.mjs'
import {money} from '../game/ink.js'

const pad=i=>String(i).padStart(2,'0')
const rotate=(n,by,count)=>(n+count+by)%count
const set=(id,value)=>{el(id).textContent=value}
function observe(target,fn,margin='0px'){
  const observer=new IntersectionObserver(([entry])=>fn(entry.isIntersecting),{rootMargin:margin})
  observer.observe(target)
  return observer
}
function sheet(button,index){
  button.style.backgroundPosition=(index%2?'100%':'0')+' '+(index>=2?'100%':'0')
}
function selected(parent,index){
  Array.from(parent.children,(b,i)=>b.setAttribute('aria-pressed',String(i===index)))
}
for(const [i,id] of [4,8,3,7].entries()){
  const person=people[id]
  const btn=document.createElement('button')
  btn.className='local'
  btn.innerHTML='<span class="portrait">'+icon('rotate')+'</span><span class="cast-id"><b></b></span><span class="quote" aria-live="polite"></span>'
  btn.querySelector('b').textContent=person.name
  sheet(btn.firstElementChild,i)
  const speech=btn.lastElementChild,quotes=[...person.greetings,...person.farewells]
  let next=[1,0,0,0][i]
  function talk(){
    speech.textContent='“'+quotes[next]+'”'
    next=(next+1)%quotes.length
  }
  talk()
  btn.onclick=()=>{
    talk()
    if(!reduce.matches)btn.animate([{transform:'rotate(0) translateY(-8px)'},{transform:'scale(1.05) rotate(-4deg) translateY(-9px)'},{transform:'rotate(0) translateY(-8px)'}],{duration:270})
  }
  el('cast').append(btn)
}
const flyers=el('flyers'),flavour=el('flavour')
let chosen=0,inspect=null
for(let i=0;i<4;i++){
  const btn=document.createElement('button')
  btn.setAttribute('aria-label','Inspect '+products[10*i].brand)
  sheet(btn,i);btn.onclick=()=>{family(i)
    if(innerWidth<731)el('turntable').scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})
  }
  flyers.append(btn)
}
function choose(sku){
  const product=products[sku]
  set('sku','SKU '+String(sku+1).padStart(3,'0'))
  set('type',departments[product.dept])
  set('brand',product.brand)
  set('price',money(product.price))
  set('pitch',product.pitch)
  if(inspect)inspect(product)
}
function family(index){
  chosen=index
  selected(flyers,index)
  set('item-index',pad(index+1)+' / '+pad(families.length))
  flavour.replaceChildren(...products.filter(p=>p.family===index).map(p=>new Option(p.flavor,p.id)))
  choose(+flavour.value)
}
flavour.onchange=()=>choose(+flavour.value)
document.querySelectorAll('[data-product]').forEach(btn=>{
  btn.onclick=()=>family(rotate(chosen,+btn.dataset.product,families.length))
})
family(0)
const loadCase=observe(el('turntable'),async active=>{
  if(!active)return
  loadCase.disconnect()
  const {turntable}=await import('./display.js')
  inspect=await turntable(el('turntable'),reduce)
  await inspect(products[+flavour.value])
  el('turntable').dataset.ready='yes'
},'400px')
