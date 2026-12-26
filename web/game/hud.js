import {S,A,N,M,PH} from './ids.js'
import {zones} from '../content/rules.mjs'
import {modes,locations} from '../content/world.mjs'
import {products} from '../content/catalog.mjs'
import {people} from '../content/people.mjs'
import {icon,decorate} from '../icons.js'
import {guide,chatter} from './guide.js'
import {hitLabel} from './bindings.js'
import {remainingTime,shiftNumber} from './panels.js'
import {timeText,money} from './ink.js'
import {printFace} from './print.js'
const $=id=>document.getElementById(id)
const set=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}
const visible=(el,yes)=>{if(el.hidden===!!yes)el.hidden=!yes}
function text(tag,value,cl) {
  const el=document.createElement(tag)
  el.textContent=value
  if(cl)el.className=cl
  return el
}
function shortcut(b,cmd){
  b._cmd=cmd
  if(cmd)b.dataset.action=JSON.stringify(cmd)
  else delete b.dataset.action
  b.disabled=!cmd
}
const glyphs={scan:'scan',bag:'bag',paid:'check',cash:'wallet',card:'register',stock:'box',incident:'bolt',fuel:'pump',prep:'cup',report:'star'}

export class HUD {
  loc={x:0,y:0,inside:false}
  hover=-1
  lastPage=''
  constructor(d){
    this.d=d
    this.root=$('hud')
    decorate(this.root)
    this.note=$('alert')
    this.time=$('clock')
    this.count=text('span','')
    $('bought').append(this.count)
    this.cash=text('span','')
    $('cash').append(this.cash)
    this.speech=$('speech')
    this.progress=this.speech.querySelector('i')
    this.tray=$('tray')
    this.pages=$('pages')
    this.tip=$('tip')
    this.shade=$('shade')
    const store=d.r.canvas
    store.addEventListener('pointermove',e=>{
      this.loc.x=e.clientX;this.loc.y=e.clientY
      this.loc.inside=e.pointerType!=='touch'&&!e.buttons
    })
    store.addEventListener('pointerleave',()=>{this.loc.inside=false})
    store.addEventListener('pointerdown',()=>{this.loc.inside=false})
    this.root.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b||b.disabled){
        if(e.target===this.shade)d.run(['close'])
        return
      }
      const cmd=b._cmd||(b.dataset.page?['ui',b.dataset.page]:b.dataset.do==='till'?[A.home]:[b.dataset.do])
      d.run(cmd)
      if(!d.page&&e.detail)store.focus({preventScroll:true})
    })
    this.shade.addEventListener('keydown',e=>{
      if(e.code!=='Tab')return
      const buttons=[...this.shade.querySelectorAll('button:not(:disabled):not([hidden])')]
      if(e.target===buttons.at(-1)&&!e.shiftKey){buttons[0]?.focus();e.preventDefault()}
      else if(e.target===buttons[0]&&e.shiftKey){buttons.at(-1)?.focus();e.preventDefault()}
    })
    visible($('vr'),d.r.supported)
    this.visible(false)
  }
  visible(show){visible(this.root,show)}
  stamp(name,note){
    const tag=$('stamp')
    set(tag,(note===N.scan?'✓  Scanned  ':'✓  Bagged  ')+name)
    visible(tag,true)
    clearTimeout(this.tagTimer)
    this.tagTimer=setTimeout(()=>visible(tag,false),800)
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      tag.animate([{transform:'translate(-50%,10px) scale(.94)',opacity:0},{transform:'translate(-50%,-5px)',opacity:1,offset:.15},{transform:'translate(-50%,-14px)',opacity:.98,offset:.73},{transform:'translate(-50%,-20px)',opacity:0}],{duration:810,easing:'ease-out'})
    }
  }
  notify(message,alert){
    // Keep the live region inside an open dialog, clear of its action buttons.
    const parent=this.d.page?$('sheet'):this.root
    if(this.note.parentElement!==parent)parent.insertBefore(this.note,this.d.page?$('footer-place').parentElement:null)
    set(this.note,message)
    visible(this.note,message)
    this.note.classList.toggle('problem',!!alert)
  }
  pointer(){
    const {loc,tip,d}=this,{s,r}=d
    const id=s.aim[0],key=s.aim[2],held=s.aim[6]
    if(this.hover!==id||this.option!==key||this.hoverRev!==s.rev||this.held!==held){
      this.hover=id;this.option=key;this.hoverRev=s.rev;this.held=held
      const label=hitLabel(s,id,key)
      if(this.label!==label)set(tip,label)
      this.label=label
      r.canvas.style.cursor=held>=0?'grabbing':id>=100&&id<105?'grab':id?'pointer':'default'
    }
    const show=this.label&&loc.inside&&!d.page&&held<0
    visible(tip,show)
    if(!show||loc.x===this.lastX&&loc.y===this.lastY&&this.lastTip===this.label)return
    this.lastX=loc.x;this.lastY=loc.y;this.lastTip=this.label
    const x=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,loc.x+14))
    const y=loc.y>innerHeight-65?loc.y-43:loc.y+21
    tip.style.transform='translate('+x+'px,'+y+'px)'
  }
  update(data,changed){
    const {d}=this,{s}=d,{v}=s
    const mode=v[S.MODE],place=v[S.SITE],goal=v[S.GOAL],phase=v[S.PHASE]
    const opening=phase===PH.closed
    const clock=mode===M.rush?remainingTime(v):timeText(v[S.TIME_OF_DAY])
    const number=shiftNumber(v)
    const opened=!!data
    visible(this.shade,opened)
    visible($('tools'),!opened)
    if(opened){
      if(changed)this.render(data)
      if(d.page==='camera')this.feed()
      set($('footer-clock'),v[S.PAUSE]?'Paused':clock)
      this.lastPage=d.page
      return
    }
    this.lastPage=''
    set($('shift'),'Shift '+number)
    set(this.time,clock)
    this.time.classList.toggle('low',mode===M.rush&&v[S.CLOCK]<300)
    const n=mode===M.stock?v[S.STOCKED]:v[S.SERVED]
    set(this.count,String(n)+(goal?' / '+goal:''))
    set(this.cash,mode===M.sandbox?'∞':money(v[S.CASH]))
    const task=guide(s)
    const convo=(phase===PH.open||phase===PH.receipt)&&v[S.ZONE]===0&&chatter(s)
    visible(this.speech,convo)
    if(convo){
      set(this.speech.querySelector('b'),people[v[S.SHOPPER]].name)
      set(this.speech.querySelector('span'),convo)
      const ratio=v[S.MAX_WAIT]>0?Math.max(0,Math.min(v[S.PATIENCE]/v[S.MAX_WAIT],1)):1
      visible(this.progress,phase===PH.open&&v[S.MAX_WAIT]>0)
      this.progress.style.transform='scaleX('+ratio+')'
      this.progress.style.background=ratio<.25?'#d51e2e':ratio<.5?'#f7871d':'#008164'
    }
    visible($('clock-in'),opening)
    visible(this.tray,!opening)
    visible($('go-home'),v[S.ZONE]!==0)
    if(opening){
      set($('number'),'No. '+number)
      set($('mode'),modes[mode].name)
      set($('location'),locations[place].name)
      set($('goal'),task.detail)
      return
    }
    const action=$('action'),other=$('other')
    set($('subject'),task.title)
    set($('detail'),task.detail)
    this.tray.classList.toggle('problem',task.kind==='incident'||task.kind==='late')
    if(this.tray.dataset.kind!==task.kind||action.textContent!==task.verb){
      this.tray.dataset.kind=task.kind
      action.innerHTML=icon(glyphs[task.kind]||'right')
      action.append(text('span',task.verb))
    }
    shortcut(action,task.kind==='loading'||task.verb==='Preparing…'?null:task.cmd)
    visible(other,task.secondary)
    if(task.secondary){
      set(other,task.secondary[0])
      shortcut(other,task.secondary.slice(1))
    }
  }
  cell(b){
    const {cmd,sub,label,style,sku,swatch,denom}=b
    const el=document.createElement(cmd||style==='cash'?'button':'div')
    el.className='cell '+style
    if(el.tagName==='BUTTON')shortcut(el,cmd)
    if(cmd?.[0]==='mix')el.setAttribute('aria-pressed',String(style==='chosen'))
    if(b.icon)el.insertAdjacentHTML('afterbegin',icon(b.icon))
    if(swatch){
      const node=text('i','','swatch')
      node.style.backgroundColor=swatch
      el.append(node)
    }
    if(sku!==undefined){
      const p=products[sku]
      const c=document.createElement('canvas')
      c.className='pack'
      c.width=111;c.height=150
      printFace(c.getContext('2d'),this.d.r.textures.art,p,0,0,111,150,p.ink)
      el.append(c)
    }
    if(style==='feed'||style==='idCard'){
      const cam=style==='feed'
      const c=document.createElement('canvas')
      const src=(cam?this.d.r.textures.live:this.d.r.textures.card).canvas
      c.width=src.width;c.height=src.height
      c.setAttribute('aria-label',label)
      if(cam)this.monitor=c.getContext('2d')
      else c.getContext('2d').drawImage(src,0,0)
      el.append(c)
      return el
    }
    if(denom!==undefined){
      el.classList.add(denom<4?'bill':'coin','currency')
      el.dataset.denom=denom
    }
    if(style==='branch'){
      const img=new Image()
      img.alt=''
      img.loading='lazy'
      img.addEventListener('error',()=>img.remove(),{once:true})
      img.src='./art/branches/'+b.site+'.webp'
      el.append(img)
    }
    const group=text('span','','group')
    group.append(text('b',label))
    if(sub)group.append(text('small',sub))
    el.append(group)
    return el
  }
  feed(){
    if(this.monitor)this.monitor.drawImage(this.d.r.textures.live.canvas,0,0)
  }
  render(data){
    const {d,pages}=this
    const switched=this.lastPage!==data.kind
    const canBack=d.stack.length>0
    visible($('back'),canBack)
    visible($('sheet').querySelector('header img'),!canBack)
    set($('heading'),data.title)
    set($('subhead'),data.sub)
    set($('footer-place'),data.hint)
    $('sheet').dataset.page=data.kind
    const keep=document.activeElement.dataset.action
    const scroll=pages.scrollTop
    const old=[...pages.children]
    this.monitor=data.kind==='camera'?this.monitor:null
    // Only patch changed rows. This keeps focus, scroll and a pressed pointer
    // through price updates and the running timers on the machines.
    data.rows.forEach((row,i)=>{
      const key=JSON.stringify(row)
      const previous=old[i]
      if(!switched&&previous?.key===key)return
      const next=text('div','','row')
      next.key=key
      next.dataset.columns=row.length
      if(row[1]?.cmd?.[0]==='mix'){
        next.setAttribute('role','group')
        next.setAttribute('aria-label',row[0].label)
      }
      if(previous)previous.replaceWith(next)
      else pages.append(next)
      for(const b of row)next.append(this.cell(b))
    })
    for(const el of old.slice(data.rows.length))el.remove()
    pages.scrollTop=switched?0:scroll
    if(switched){
      const focus=this.shade.querySelector('button:not([hidden]):not(:disabled)')
      focus?.focus({preventScroll:true})
    }else if(keep){
      const found=[...pages.querySelectorAll('button')].find(b=>b.dataset.action===keep)
      if(found&&document.activeElement!==found)found.focus({preventScroll:true})
    }
  }
}
