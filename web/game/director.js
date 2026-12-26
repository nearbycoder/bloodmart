// A controller for all three displays. The only way to change simulation data
// is to send a command across the Blood boundary, including for hands in XR.
import {S,L,A,I,O,M,PH,HIT,N,C} from './ids.js'
import {events} from '../content/world.mjs'
import {products} from '../content/catalog.mjs'
import {guide,brand,noteNames,stationNames} from './guide.js'
import {page,siteDefault,access} from './panels.js'
import {hitAction} from './bindings.js'
import {decode} from './saves.js'
import {Ledger} from './ledger.js'
import {HUD} from './hud.js'
import {verdict,lights} from './coach.js'
import {duties} from './keepsakes.js'

const suspended=new Set(['settings','audio','modes','pause','help','help2','save','options','confirm','import'])
const done=new Set([A.open,A.start,A.next,A.recover,A.basket,A.home,A.teleport,A.tap,A.give,A.scan,A.bag,A.pump,A.print,A.lotto,A.check,A.reject,A.respond,A.stop])
const quiet=new Set([N.none,N.count,N.on,N.camera,N.select,N.coin,N.scan,N.bag,N.open,N.newshift,N.start,N.view,N.receipt,N.thanks,N.cash])
const commands=[A.settings,A.paranormal,A.pause,A.panel]

export class Director {
  page=''
  stack=[]
  history=[]
  book=0
  dept=-1
  up=0
  saved=null
  imported=null
  version=0
  noticeEnd=0
  toast=''
  alert=false
  last=''
  dirty=true
  lit=-1
  constructor(runtime){
    const s=this.s=runtime.store
    this.r=runtime
    this.signal=s.v[S.SIGNAL]
    this.mode=s.v[S.MODE]
    this.place=this.startSite=s.v[S.SITE]
    this.phase=s.v[S.PHASE]
    this.ledger=new Ledger(this)
    this.hud=new HUD(this)
    this.listen()
    if(this.phase===PH.report&&this.mode!==M.training)this.show('report')
    else if(runtime.resumed&&this.phase!==PH.closed)this.show('pause')
    if(runtime.storage.warned)this.notice('Browser storage is unavailable. Export a copy before leaving.',true)
    this.update()
  }
  listen(){
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||this.r.vr)return
      let cmd
      if(e.code==='Escape')cmd=this.page?['back']:['ui','pause']
      else if(e.code==='KeyQ')cmd=['toggle']
      else if(e.code==='KeyP')cmd=this.page==='pause'?['close']:['ui','pause']
      else if(e.code==='KeyH')cmd=[A.home]
      else if(e.code==='KeyR'&&!this.page)cmd=[A.rotate,e.shiftKey?-1:1]
      else if(e.code==='KeyM'&&!this.page)cmd=['ui','aisles']
      else if((e.code==='Space'||e.code==='Enter')&&!this.page&&document.activeElement?.tagName!=='BUTTON')cmd=['suggest']
      if(!cmd)return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)this.run(cmd)
    },true)
    const file=document.getElementById('file')
    file.addEventListener('change',async()=>{
      const source=file.files[0]
      if(!source)return
      file.value=''
      try{
        if(source.size>820000)throw Error('This file is too large for a save.')
        this.imported=decode(await source.text())
        this.show('import')
      }catch(err){this.notice('Could not read this save. Check the file and try again.',true)}
    })
  }
  notice(message,alert=false){
    this.toast=message
    this.alert=alert
    this.noticeEnd=performance.now()+(alert?3400:1700)
    this.version++
  }
  beforeSwitch(){
    if(!this.r.vr)this.r.textures.notice('')
    this.hud.visible(!this.r.vr)
    this.dirty=true
  }
  afterSwitch(){
    // You arrive standing in a store, not in front of a menu. The first time
    // anyone does, the training shift is already set up around them.
    const {r,s}=this,v=s.v
    if(r.vr&&!r.storage.trained()&&v[S.PHASE]===PH.closed&&v[S.MODE]!==M.training)return this.run(['train'])
    // Pause or focus loss can arrive between session end and this first frame.
    this.show(r.vr&&this.page!=='report'?'':this.page,false,true)
  }
  show(name,push=true,anchor=false){
    const s=this.s
    if(!name)this.stack=[]
    else if(push&&this.page&&this.page!==name){
      if(this.stack.includes(name))this.stack.splice(this.stack.indexOf(name))
      else this.stack.push(this.page)
    }
    if(name==='locations'&&this.page!=='locations'&&push)this.place=s.v[S.SITE]
    if(name==='events'&&s.v[S.MODE]!==M.sandbox)name='manager'
    this.page=name
    const pause=suspended.has(name)?1:0
    if(s.v[S.PAUSE]!==pause)s.act(A.pause,pause)
    this.r.audio.focus(!this.r.audio.away,!!pause)
    if(anchor||s.v[S.UI]!==Number(!!name))s.act(A.panel,Number(!!name),anchor?1:0)
    if(!name&&!this.r.vr)this.r.canvas.focus({preventScroll:true})
    this.version++
    this.dirty=true
  }
  choose(mode){
    this.mode=mode
    this.startSite=siteDefault(mode)
    this.saved=this.r.storage.list(mode)
    this.show('options')
  }
  reset(){
    const s=this.s,v=s.v
    this.history=[]
    this.startSite=this.place=v[S.SITE]
    this.mode=v[S.MODE]
    this.book=this.up=0
    this.dept=-1
    this.signal=v[S.SIGNAL]
    this.phase=v[S.PHASE]
    this.marks=undefined
    this.r.audio.reset(s)
    this.r.center()
    this.show('')
    this.lit=-1
    if(this.phase===PH.report&&this.mode!==M.training)this.show('report')
    this.r.last=0
    this.r.storage.save(s,true)
    const uri=new URL(location.href)
    uri.search=''
    uri.searchParams.set('mode',Object.keys(M)[this.mode===M.training?this.origin??M.career:this.mode])
    history.replaceState(null,'',uri)
  }
  run(cmd){
    if(!cmd?.length)return
    const [name,x=0,y=0,z=0]=cmd
    const {s,r}=this,storage=r.storage
    const v=s.v
    if(typeof name==='number')return this.act(name,x,y)
    if(!['suggest','sound','vr','event'].includes(name))r.audio.play('tap',.35,1.13)
    switch(name){
      case 'nudge':return s.act(A.lesson,3)
      case 'measure':this.show('');return s.act(A.lesson,4,1)
      case 'train':
        if(v[S.MODE]!==M.training)this.origin=v[S.MODE]
        storage.save(s,true)
        storage.load(s,M.training,0,true)
        return this.reset()
      case 'graduate': {
        const hired=v[S.PHASE]===PH.report
        storage.trained(true)
        const mode=this.origin??storage.recent()
        this.origin=undefined
        storage.load(s,mode,siteDefault(mode))
        this.reset()
        return this.notice(hired?'Welcome to the team':'Training is in the shift book if you want it')
      }
      case 'suggest': {
        const t=guide(s)
        if(t.kind==='loading'||t.verb==='Preparing…')return
        if(t.kind==='problem'||t.kind==='verify')return this.show('sale')
        return this.run(t.cmd)
      }
      case 'ui':return this.show(x)
      case 'toggle':return this.show(this.page?'':'home')
      case 'back':return this.show(this.stack.pop()||'',false)
      case 'close':return this.show('')
      case 'set':
        if(['book','place','up','startSite'].includes(x)){this[x]=y;this.version++}
        return
      case 'choose':return this.choose(x)
      case 'restart':
        if(this.page!=='options'){this.mode=x;this.startSite=access(x)?v[S.SITE]:siteDefault(x)}
        return this.show('confirm')
      case 'load': {
        storage.save(s,true)
        try{storage.load(s,x,y,!!z)}
        catch(error){this.notice(error.message,true);return}
        return this.reset()
      }
      case 'save':
        if(storage.save(s,true))this.notice('Saved in this browser')
        else this.notice('Could not save. Export a copy instead.',true)
        return
      case 'export':return storage.export(s)
      case 'import':return document.getElementById('file').click()
      case 'restore':
        storage.save(s,true)
        if(!s.restore(this.imported))return this.notice('This save is damaged or incompatible.',true)
        this.imported=null
        this.reset()
        return this.notice('Shift imported')
      case 'focus':
        if(s.act(A.select,x))this.show('stockItem')
        return
      case 'department':
        this.dept=x
        this.book=0
        return this.show('stock')
      case 'low': {
        const id=v[S.SELECTED],n=products.length
        for(let i=1;i<=n;i++){
          const pick=(id+i)%n
          if(s.local(I.SHELF,pick)>1||this.dept>=0&&products[pick].dept!==this.dept)continue
          if(s.quote(pick).listed)return this.run(['focus',pick])
        }
        return this.notice('All unlocked items have at least two on the shelf.')
      }
      case 'camera':
        this.act(A.feed,x)
        return this.show('camera')
      case 'site':
        storage.save(s,true)
        return location.assign('./')
      case 'vr':
        if(r.vr)return r.xr.end()
        return r.enter()
      case 'sound':return r.audio.play('barcode',.65,1,0,null,true)
      case 'mix':
        r.audio.setMix(x,y)
        storage.saveMix(r.audio.mix)
        this.version++
        return
      case 'event':
        if(events[x].paranormal&&!v[S.PARANORMAL])s.act(A.paranormal,1)
        if(this.act(A.incident,x))this.show('incident')
        return
    }
  }
  act(a,x=0,y=0) {
    const {s,r}=this
    if((a===A.scan||a===A.bag)&&(s.flights&(1<<x)))return false
    if(s.v[S.PAUSE]&&!commands.includes(a))this.show('')
    const ok=s.act(a,x,y)
    const v=s.v
    if(!ok){
      if(v[S.SIGNAL]===this.signal&&a!==A.scan&&a!==A.bag)this.notice('That’s unavailable right now.',true)
      return false
    }
    if(a===A.denom)this.history.push(x)
    if(a===A.undo){
      const i=this.history.lastIndexOf(x)
      if(i>=0)this.history.splice(i,1)
    }
    if([A.next,A.open,A.clear,A.cash,A.start].includes(a))this.history=[]
    if(a===A.teleport||a===A.home||a===A.start||a===A.visit)r.center(v[S.ZONE])
    if(a===A.settings&&[0,3,5].includes(x))r.center(v[S.ZONE])
    if(a===A.close&&v[S.MODE]===M.training)this.show('')
    else if(a===A.close)this.show('report')
    else if(s.hands&&!this.page);
    else if(a===A.lookup&&x===13)this.show('stockItem')
    else if(a===A.id)this.show('sale')
    else if(a===A.cash&&v[S.ACCEPTED]&&v[S.PHASE]===PH.open&&v[S.CHANGE]>0){
      this.show('change')
    }
    else if(a===A.order&&this.page==='order')this.show('stockItem')
    else if(a===A.prepare&&this.page==='sale')this.show('kitchen')
    else if(a===A.fix&&this.page==='incident'&&v[S.INCIDENT]<0)this.show('')
    else if(a===A.visit)this.show('')
    else if(done.has(a)||v[S.PHASE]===PH.receipt&&(a===A.cash||a===A.pennies))this.show('')
    this.version++
    return true
  }
  update(){
    const {r,s}=this
    const a=s.aim
    if(a[1]){
      const action=a[1]===HIT.panel?this.ledger.at(a[3],a[4]):hitAction(s,a[1],a[2],a[3],a[4])
      if(action)this.run(action)
    }
    const v=s.v
    if(this.asked!==s.rev||this.lit<0||this.lamp!==s.epoch){
      const lit=lights(verdict(s))
      if(lit!==this.lit||this.lamp!==s.epoch)s.act(A.lesson,2,lit)
      this.lit=lit;this.asked=s.rev;this.lamp=s.epoch
    }
    if(v[S.SIGNAL]!==this.signal){
      this.signal=v[S.SIGNAL]
      const note=v[S.NOTE]
      if(note===N.scan||note===N.bag){
        const id=v[S.LAST_SKU]
        if(!this.page&&!r.vr)this.hud.stamp(brand(s,id),note)
      }else if(note===N.target&&v[S.BOX_ID]>=0){
        const id=v[S.BOX_ID],station=products[id].station
        this.notice(brand(s,id)+(station===1||station===2?' goes in the '+stationNames[station]:' goes on the shelf'),true)
      }else if(!quiet.has(note)&&noteNames[note])this.notice(noteNames[note],v[S.SOUND]===C.buzz)
    }
    if(this.tallied!==s.rev){
      this.tallied=s.rev
      const list=duties(s),mask=list.reduce((n,g,i)=>n|(g.done?1<<i:0),0),fresh=mask&~(this.marks??mask)
      if(fresh&&v[S.PHASE]!==PH.closed)this.notice('Goal: '+list.find((_,i)=>fresh&(1<<i)).text)
      this.marks=mask
    }
    if(v[S.PHASE]!==this.phase){
      this.phase=v[S.PHASE]
      if(this.phase===PH.report){if(v[S.MODE]!==M.training)this.show('report')}
      else if([PH.close,PH.receipt].includes(this.phase)&&['change','sale','kitchen','fuel','lottery','incident'].includes(this.page))this.show('')
    }
    if(this.toast&&performance.now()>this.noticeEnd){
      this.toast=''
      this.version++
    }
    // Captions have their own lifetime. A simultaneous goal or warning
    // stays readable, and an XR transition never brings an old line back.
    const caption=r.audio.caption
    if(this.lastCaption!==caption||this.lastToast!==this.toast||this.dirty||this.lastAlert!==this.alert){
      if(r.vr)r.textures.notice(this.toast,this.alert,caption)
      else this.hud.notify([caption&&'Manager / '+caption,this.toast].filter(Boolean).join('\n'),this.toast&&this.alert)
      if(r.vr&&this.lastCaption!==caption)this.dirty=true
      this.lastCaption=caption
      this.lastAlert=this.alert
    }
    if(!r.vr)this.hud.pointer()
    const live=this.page==='camera'?r.textures.security.rendered:0
    const pointing=r.vr&&this.page&&this.ledger.hover!==this.ledger.focus()
    if(!pointing&&!this.dirty&&this.seenRev===s.rev&&this.seenFlights===s.flights&&this.seenVersion===this.version&&this.seenFeed===live)return
    this.seenRev=s.rev;this.seenVersion=this.version;this.seenFlights=s.flights;this.seenFeed=live
    const data=this.page?page(this):null
    const key=data?JSON.stringify(data):''
    const changed=this.dirty||this.last!==key||this.lastPage!==this.page
    this.dirty=false
    this.last=key;this.lastPage=this.page
    if(r.vr){
      if(this.page&&(pointing||changed||this.page==='camera'||this.lastToast!==this.toast))this.ledger.draw(data)
    }else this.hud.update(data,changed)
    this.lastToast=this.toast
  }
}
