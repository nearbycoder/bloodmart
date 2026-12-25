import {lane} from './express.js'
import {S,A,O,M,PH,PAY,T,HIT,EV} from './ids.js'
import {brand,description,guide,cart,stockFor,prepareAction} from './guide.js'
import {products,stations} from '../content/catalog.mjs'
import {denominations} from '../content/rules.mjs'
import {events} from '../content/world.mjs'
import {money} from './ink.js'
import {keyLabel,keyAction,pendingFuel} from './keycaps.js'
import {posClick} from './screens.js'
import {verdict} from './coach.js'

const titles=['','Register','Shift book','ID checker','Bag groceries','Stockroom','Scanner','Cash drawer','Office','Print receipt','Card reader','Lucky Lung','Coffee','Fountain','Slush machine','Roller','Microwave','Refrigerator','Freezer','Cameras','Mop','Shopping basket','Self-checkout','Fuel register','Empty trash','Unpack case','Store sign','Payment','Ticket','Receipt','Shut valve','Breaker','Router','Mop spill','Shift book','Exit','Shelf','Stock','Pump','Drive-through','Knock','Security','Customer','Settings','Safe','Change tray','Hand scanner','Register','Recycling','Coffee','Keypad','Tap card','Bags','Door','Shopping cart','Lights','Offer Ruckus to Deputy Crumbs','Yes','No','Go here','Counter height','Change station']
const hardware=[HIT.spill,HIT.breaker,HIT.cooler,HIT.scanner,HIT.sign,HIT.stock,HIT.door,HIT.basket,HIT.pos,HIT.router,HIT.person,HIT.manage,HIT.mop,HIT.camera,HIT.freezer,HIT.valve,HIT.trash]
export function hitLabel(s,key,option){
  const {v}=s
  if(!key)return ''
  if(key===HIT.yes||key===HIT.no)return verdict(s)[key===HIT.yes?'yes':'no']?.[0]||''
  if((key===HIT.kiosk||key===HIT.window)&&option>0){
    const order=lane(s,key===HIT.window)
    return order.action||order.state
  }
  if(key===HIT.mop)return 'Drag across the spill'
  if(key===HIT.trash&&v[S.TRASH])return 'Lift trash bag'
  const cap=keyLabel(s,key,option)
  if(cap)return cap
  if(key>=200&&key<=207)return 'Take '+money(denominations[key-200])
  if(key>=100&&key<=104){
    const i=key-100,id=i===4?v[S.BOX_ID]:v[O.SKU+i]
    if(!products[id])return ''
    return (i===4?'Stock ':v[O.SCANNED+i]?'Bag ':'Scan ')+brand(s,id)
  }
  const ev=v[S.INCIDENT]
  if(hardware[ev]===key)return events[ev].action
  if(key===HIT.basket)return v[S.BASKET]?'Unload basket':'Park loose items'
  if(key===HIT.cash)return v[S.RESTRICTED]&&!v[S.VERIFIED]?'Check ID':v[S.METHOD]===PAY.card?'Tap card':v[S.METHOD]===PAY.coins?'Count pennies':'Take '+money(v[S.TENDER])
  if(key===HIT.shelf&&option>=0)return description(s,option)
  if(key===HIT.restock){
    if(option===-2)return 'Previous cases'
    if(option===-3)return 'Next cases'
    if(option>=0)return (s.fresh(option)?'Unpack ':'Discard stale ')+description(s,option)
  }
  if(key===HIT.box&&v[S.BOX_ID]>=0)return 'Move case to '+stations[products[v[S.BOX_ID]].station>2?0:products[v[S.BOX_ID]].station]
  if(key===HIT.sign)return v[S.PHASE]===PH.closed?'Open store':'Close store'
  if(key>=HIT.coffee&&key<=HIT.oven){
    const action=prepareAction(s,3+key-HIT.coffee,option)
    if(action?.[0]===A.stop)return v[S.PROGRESS]>=v[S.PROCESS_TIME]?'Collect order':'Preparing…'
    if(action?.[0]===A.prepare) {
      const row=action[1]
      return (row<0?'Try ':'Make ')+products[row<0?-1-row:v[O.SKU+row]].flavor
    }
  }
  if(key===HIT.pump)return 'Pump '+option
  return titles[key]||''
}
// Pages that stay on paper. Everything else a hand touches in the headset
// either does its job or shows how the job is done.
const books=new Set(['home','manager','report'])
export function hitAction(s,key,option,u,y){
  if(key===HIT.pin)return option>0?[A.teleport,option-1]:null
  if(key===HIT.yes||key===HIT.no)return verdict(s)[key===HIT.yes?'yes':'no']?.slice(1)??null
  const cmd=press(s,key,option,u,y)
  if(!cmd||!s.hands)return cmd
  if(key===HIT.camera&&cmd[0]==='ui')return [A.feed,(s.v[S.CAMERA]+1)%4]
  if(cmd[0]==='ui')return books.has(cmd[1])?cmd:['nudge']
  if([HIT.scanner,HIT.bag,HIT.card,HIT.print,HIT.keyboard].includes(key)&&[A.scan,A.bag,A.tap,A.next,A.cash,A.give].includes(cmd[0]))return ['nudge']
  if(cmd[0]===A.stock&&key!==104)return ['nudge']
  return cmd
}
function press(s,key,option,u,y) {
  const {v}=s,phase=v[S.PHASE],task=guide(s),ev=v[S.INCIDENT]
  const current=v[S.BOX_ID],id=v[S.SELECTED]
  if(key>=200&&key<208)return [A.denom,key-200]
  if(key===104)return current>=0?[A.stock,current,Math.min(2,products[current].station)===products[current].station?products[current].station:0]:['ui','stock']
  if(key===HIT.animal&&ev===EV.animal)return [A.fix,ev]
  if(key===HIT.menu)return ['toggle']
  if(key===HIT.radio)return [A.settings,10,(v[S.STATION]+1)%4]
  if(key===HIT.terminal)return ['ui','sale']
  if(key===HIT.pos)return posClick(s,u,y)
  if(ev>=0&&key===hardware[ev]&&(key!==HIT.camera||v[S.CAMERA]===3)&&ev!==EV.inspection)return [A.fix,ev]
  if(key===HIT.basket&&phase===PH.open&&cart(s).some(l=>l.cooked&&!l.bagged))return [A.basket]
  if(key===HIT.scanner){
    const line=cart(s).find(l=>l.cooked&&!l.scanned&&!l.flying)
    return line?[A.scan,line.row]:['ui','sale']
  }
  if(key===HIT.bag){
    const line=cart(s).find(l=>l.scanned&&!l.bagged&&!l.flying)
    return line?[A.bag,line.row]:['ui','sale']
  }
  // Every key on the till, the card pad and the fuel desk does what it says.
  const cap=keyAction(s,key,option,task)
  if(cap)return cap
  if(key===HIT.id)return task.kind==='id'?[A.id]:['ui','sale']
  if(key===HIT.sign)return phase===PH.closed?[A.open]:phase===PH.report?['ui','report']:[A.close]
  if(key===HIT.receipt)return [A.next]
  if(key===HIT.print)return phase===PH.receipt&&v[S.RECEIPT]!==0?[A.next]:[A.print]
  if(key===HIT.card||key===HIT.cardSlot)return [A.tap]
  if(key===HIT.cash)return task.kind==='coins'?[A.pennies,option||50]:task.kind==='id'?[A.id]:[A.cash]
  if(key===HIT.drawer||key===HIT.change)return v[S.ACCEPTED]&&phase===PH.open?
    (task.kind==='give'?[A.give]:['ui','change']):task.kind==='cash'?[A.cash]:['ui','sale']
  if(key===HIT.lotto)return task.kind==='lotto'?[A.lotto]:['ui','lottery']
  if(key===HIT.restock){
    if(option===-2||option===-3)return [A.rack,option===-2?-1:1]
    if(option>=0)return s.fresh(option)?[A.unpack,option]:[A.discard]
  }
  if(key===HIT.box)return current>=0?[A.teleport,[1,2,9][products[current].station]??1]:stockFor(s,id)
  if(key===HIT.cooler||key===HIT.freezer||key===HIT.shelf){
    const station=key===HIT.shelf?0:key===HIT.cooler?1:2
    if(current>=0&&v[S.BOX_QTY]>0)return [A.stock,current,station]
    return option>=0?['focus',option]:['ui','stock']
  }
  if(key>=HIT.coffee&&key<=HIT.oven){
    const station=3+key-HIT.coffee
    return prepareAction(s,station,option)??['ui','kitchen']
  }
  if((key===HIT.kiosk||key===HIT.window)&&option>0){
    const order=lane(s,key===HIT.window)
    return order.cmd??['ui',key===HIT.kiosk?'kiosk':'drive']
  }
  if(key===HIT.pump)return pendingFuel(s)?[A.pump,option]:['ui','fuel']
  if(key===HIT.mop||key===HIT.spill)return [A.mop]
  if(key===HIT.trash)return [A.trash]
  if(key===HIT.door)return [A.teleport,v[S.ZONE]===5?1:5]
  if(key===HIT.person&&phase===PH.receipt)return [A.next]
  const section={
    [HIT.fuel]:'fuel',[HIT.manage]:'manager',[HIT.stock]:'stock',[HIT.camera]:'camera',
    [HIT.kiosk]:'kiosk',[HIT.window]:'drive',[HIT.router]:'incident',[HIT.valve]:'incident',
    [HIT.breaker]:'incident',[HIT.basket]:'sale',[HIT.person]:'sale',[HIT.keyboard]:'sale'
  }[key]
  return section?['ui',section]:null
}
