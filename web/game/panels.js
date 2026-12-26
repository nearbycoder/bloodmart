import {lane} from './express.js'
// Every physical panel can also be reached from the shift book. Headset and
// flat displays render the same rows of controls and send the same commands.
import {S,A,M,O,L,I,PH,PAY,EV,T,HEAD,SPAN} from './ids.js'
import {guide,brand,description,stale,cart,request,tenderTypes,nextDenomination,chatter,challenge,stockFor,prepareAction} from './guide.js'
import {people} from '../content/people.mjs'
import {modes,locations,upgrades,careers,staff,labels,decorations,uniforms,events} from '../content/world.mjs'
import {products,departments,stations} from '../content/catalog.mjs'
import {denominations,zones} from '../content/rules.mjs'
import {money,timeText} from './ink.js'
import {cameraNames} from './screens.js'
import {duties,occasion} from './keepsakes.js'
import {stations as radio} from './synth.js'

const item=(label,cmd=null,sub='',style='',icon='')=>({label,cmd,sub,style,icon})
const link=(text,id,sub='',icon='')=>item(text,['ui',id],sub,'',icon)
const act=(label,cmd,sub='')=>item(label,cmd,sub,'primary')
const metric=(text,value,tone='')=>item(value,null,text,'metric '+tone)
const tip=(label,sub='')=>item(label,null,sub,'tip')
const go=(id,verb=zones[id])=>item(verb,[A.teleport,id],'','travel','pin')
const close=(text='Back to work')=>act(text,['close'])
const choose=(label,cmd,flag,sub='')=>item(label,cmd,sub,flag?'chosen':'')
const more=(prev,label,next)=>[item('‹  Prev',prev),tip(label),item('Next  ›',next)]
const cycle=(name,at,total,readout,prev='‹',next='›')=>[item(prev,['set',name,(at+total-1)%total]),tip(readout),item(next,['set',name,(at+1)%total])]
const pairs=(items,n=2)=>Array.from({length:Math.ceil(items.length/n)},(_,i)=>items.slice(i*n,i*n+n))
const progress=(s,total)=>s+(total?' / '+total:'')
const plural=(n,thing)=>n+' '+thing+(n===1?'':'s')
export const siteDefault=mode=>[0,0,11,0,2,0,1,0,4,3,0,11][mode]||0
export const cashName=cents=>cents>=100?'$'+cents/100:cents+'¢'
export const access=(mode)=>mode!==M.career&&mode!==M.hardcore&&mode!==M.daily
export const anchors=[7,8,2,0,1,3,5,1,0,8,0,5,8,6,9,4,8]
export const openPages=['home','sale','change','camera','stock','stockItem','aisles','order','price','manager','contract','staff','style','layout','locations','upgrade','labels','report','fuel','kitchen','incident','chores','kiosk','drive','events','lottery','career','challenge','modes','options','settings','audio','pause','help','help2','save']
export function shiftNumber(v){
  return String(v[S.DAY]).padStart(2,'0')
}
export function remainingTime(v) {
  const seconds=Math.ceil(v[S.CLOCK]/10)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function taskButtons(task) {
  const ready=task.kind!=='loading'&&task.verb!=='Preparing…'
  const main=item(task.verb,ready?task.cmd:null,'',ready?'primary':'waiting')
  if(task.secondary)return [main,item(task.secondary[0],task.secondary.slice(1))]
  return [main]
}
export function page(d){
  const s=d.s,v=s.v,h=s.base,phase=v[S.PHASE],mode=v[S.MODE],site=v[S.SITE],shop=locations[site]
  const person=people[v[S.SHOPPER]],offer=guide(s),goal=challenge(s)
  const isOwner=!!s.local(L.OWNED),sandbox=mode===M.sandbox
  const funds=sandbox?'Unlimited':money(v[S.CASH])
  const rank=careers[v[S.RANK]],event=events[v[S.INCIDENT]]
  const stage=phase===PH.closed||phase===PH.report
  const hint=shop.name+'   /   Shift '+shiftNumber(v)
  const ui=(title,sub,...rows)=>({title,sub,rows:rows.filter(r=>r?.length),hint,kind:d.page})
  const launch=phase===PH.closed?act('Open store',[A.open]):phase===PH.report?act('Shift report',['ui','report']):close()
  const pay=money(v[S.TOTAL])
  const id=v[S.SELECTED],p=products[id],shelf=s.local(I.SHELF,id),stock=s.local(I.BACK,id),sellBy=s.local(I.EXPIRES,id)
  const price=s.local(I.PRICE,id),promo=s.local(I.PROMO,id)
  const pump=s.local(L.PUMPS),fuel=s.local(L.PRICE_GAS)
  const old=()=>stale(s)
  const aims=duties(s),aim=aims.length?aims.filter(g=>g.done).length+' of '+aims.length+' goals done':goal.description
  const goto=(opt,step)=>['set',opt,d[opt]+step]
  switch(d.page){
  case 'home':
    if(s.hands)return ui('Shift book',modes[mode].name+'   /   '+rank.name+'   /   '+funds,
      [mode===M.training&&phase!==PH.report?act('Back to training',['close']):launch.cmd[0]===A.open?close('Back to the counter'):launch],
      [item('What do I do?',['nudge'],'The coach will point','','help'),mode===M.training?item('Skip training',['graduate'],'','','right'):item('Training',['train'],'Learn it by hand','','star')],
      [link('Office','manager',isOwner?'Owner':'Prices, staff & upgrades','chart'),link('Tonight','challenge',aim,'star')],
      [link('How to play','help'),link('Game modes','modes')],
      [link('Take a break','pause'),link('Settings','settings')])
    return ui('Shift book',modes[mode].name+'   /   '+rank.name+'   /   '+funds,
      [launch,link('Move around','aisles',zones[v[S.ZONE]],'pin')],
      [link('Register','sale',person?.name||'No customer','register'),link('Stockroom','stock',plural(old(),'expired unit'),'box')],
      [link('Office','manager',isOwner?'Owner':'Manage store','chart'),link('Kitchen','kitchen','Drinks & food','cup')],
      [link('Fuel pumps','fuel',plural(pump,'pump'),'pump'),link('Security','camera','Camera '+(v[S.CAMERA]),'camera')],
      [link('Chores','chores',v[S.TRASH]+' / 6 trash','broom'),event?link(event.name,'incident','Incident','bolt'):link('Tonight','challenge',aim,'star')],
      [link('How to play','help'),link('Modes','modes'),link('Pause','pause'),link('Settings','settings')])
  case 'sale': {
    const alert=request(s),order=cart(s)
    if(phase===PH.closed||phase===PH.report||phase===PH.close||phase===PH.empty||mode===M.stock)
      return ui('Register',offer.title,[tip(offer.detail)],taskButtons(offer),[go(0),link('Ledger','career'),link('Stock','stock')])
    if(offer.kind==='verify'){
      return ui('Check identification','Store policy   /   Age 21 or older',
        [item(person.name,null,'State of Bellwether','idCard')],
        [metric('Age',v[S.AGE]+' years'),metric('Status',v[S.CARD_EXPIRED]?'Expired':'Current',v[S.CARD_EXPIRED]?'warn':'')],
        [tip('Approve a current ID for ages 21+. Refuse an invalid ID.')],taskButtons(offer))
    }
    if(alert&&offer.kind==='problem')return ui(alert[0],person.name+'   /   '+person.job,
      [tip(chatter(s)||person.name)],[tip(alert[1])],
      ...(v[S.PROBLEM]===T.suspect?[[link('Security camera','camera','Review aisle 2')]]:[]),taskButtons(offer))
    const cells=order.map(l=>{
      const prepare=[A.prepare,l.row,l.product.station]
      const cmd=l.bagged||l.flying||phase!==PH.open?null:!l.cooked?prepare:[l.scanned?A.bag:A.scan,l.row]
      const verb=l.price===0?'Refused':l.bagged?'Bagged':l.flying?'Moving':!l.cooked?'Prepare':v[S.BASKET]&(1<<l.row)?(l.scanned?'Bag from basket':'Scan from basket'):l.scanned?'Bag':'Scan'
      const card=item(l.name+'  '+money(l.price),cmd,verb+'  /  '+l.product.flavor,l.bagged?'done':'')
      card.sku=l.id
      return card
    })
    const extra=[v[S.FUEL]?'Pump '+v[S.PUMP]+' '+money(v[S.FUEL]):'',v[S.LOTTO]?'Ticket $2.00':'',v[S.DISCOUNT]?'Discount '+money(-v[S.DISCOUNT]):'','Tax '+money(v[S.TAX])].filter(Boolean)
    return ui(person?.name||'Register',tenderTypes[v[S.METHOD]]+' payment   /   '+pay,
      ...pairs(cells),[tip(extra.join('   •   '))],
      [tip(offer.title,offer.detail)],taskButtons(offer),
      [link('Lottery','lottery'),link('Prepare','kitchen'),link('Fuel','fuel'),item(v[S.BASKET]?'Unload basket':'Use basket',[A.basket])])
  }
  case 'change': {
    const suggest=s.has(8)?nextDenomination(s):-1,amount=v[S.CHANGE],given=v[S.GIVEN]
    const buttons=denominations.map((n,i)=>{
      const count=v[O.CENTS+i],available=v[O.DRAWER+i]
      const b=item(cashName(n),available&&given+n<=amount?[A.denom,i]:null,
        count?count+' taken':available+' left',suggest===i?'chosen':'cash')
      b.denom=i
      return b
    })
    const undo=d.history.at(-1)??denominations.findIndex((n,i)=>v[O.CENTS+i]>0)
    return ui('Count change','Cash tendered   '+money(v[S.TENDER])+'   /   Total   '+pay,
      [metric('Change due',money(amount)),metric('Counted',money(given)),metric('Remaining',money(amount-given),amount===given?'good':'')],
      ...pairs(buttons,4),
      [item('Undo',undo>=0?[A.undo,undo]:null),item('Clear',[A.clear]),act('Give change',[A.give])],
      [tip('Choose bills and coins, then return the exact amount.')])
  }
  case 'camera': {
    const alarm=v[S.PROBLEM]===T.suspect&&v[S.CAMERA]===2
    const unusual=event?.id===EV.ghost&&v[S.CAMERA]===3
    return ui('Security office','Closed-circuit monitor   /   '+timeText(v[S.TIME_OF_DAY]),
      [item('Security feed',null,'','feed')],
      cameraNames.map((name,i)=>choose(i+'  '+name,[A.feed,i],v[S.CAMERA]===i)),
      [alarm?tip(v[S.FLAGGED]===2?'The item still has a security tag.':'Camera shows a receipt.'):unusual?tip('The timestamp is tomorrow.'):tip('Switch feeds to review the store.')],
      [alarm?link('Handle request','sale'):unusual?act('Clear signal',[A.fix,EV.ghost]):go(6),close()])
  }
  case 'lottery':
    return ui('Lucky Lung','Scratch cards   /   $2.00 per ticket',
      [tip('Tonight’s jackpot is $20,000.','Your odds of finding a pen are a little better.')],
      [metric('Request',v[S.LOTTO]===1?'One ticket':v[S.LOTTO]===2?'Printed':'None'),metric('Age check',v[S.VERIFIED]===1?'Approved':'Required')],
      [v[S.LOTTO]===1&&v[S.VERIFIED]!==1?act('Check ID',[A.id]):item('Print ticket',v[S.LOTTO]===1?[A.lotto]:null,'','primary'),go(0)])
  case 'fuel': {
    const request=v[S.PUMP]>0&&phase===PH.open
    const pumps=Array.from({length:pump},(_,i)=>item('Pump '+(i+1),request&&!v[S.PRICE_LOCK]?[A.pump,i+1]:null,
      v[S.PRICE_LOCK]&&v[S.PUMP]===i+1?'Authorized':'Unleaded'))
    return ui('Fuel register',request?v[S.GALLONS]+' gal at pump '+v[S.PUMP]+'   /   '+money(v[S.FUEL]):'Forecourt   /   '+plural(pump,'pump'),
      ...pairs(pumps,3),!pump&&[tip('No pumps here yet. A store owner can install the first.')],
      pump>0&&[item('− 5¢',[A.fuelprice,fuel-5]),metric('Per gallon',money(fuel)),item('+ 5¢',[A.fuelprice,fuel+5])],
      [item('Install pump',[A.install],sandbox?'Free':'$120.00'),go(5),go(0)])
  }
  case 'kitchen': {
    const order=cart(s),machine=v[S.MACHINE],line=order.find(l=>!l.cooked)
    const controls=stations.slice(3).map((name,j)=>{
      const i=j+3,match=order.find(l=>!l.cooked&&l.product.station===i)
      const action=prepareAction(s,i)
      const taste=action?.[0]===A.prepare&&action[1]<0
      return item(name,machine<0?action:null,match?match.product.flavor:taste?'Staff sample':'Standby',match?'chosen':'')
    })
    const cooking=machine>=0
    return ui('Kitchen',cooking?'Preparing '+stations[machine]:line?line.name+'   /   '+line.product.flavor:'No open tickets',
      ...pairs(controls,3),
      [tip(cooking?offer.title:'Order rail',cooking?offer.detail:line?'Use the matching machine to start.':sandbox||mode===M.asmr?'Pull a tap to try a free sample. Samples never change the bill.':'Customers order hot food and drinks at the till.')],
      cooking&&taskButtons(offer),[item('Coffee',[A.teleport,4,3],'','travel','pin'),item('Cold drinks',[A.teleport,4,5],'','travel','pin'),item('Hot food',[A.teleport,4,6],'','travel','pin')],[go(0),link('Register','sale')])
  }
  case 'aisles':
    return ui('Move around','Pick a station to teleport. You can play entirely seated.',
      ...pairs(zones.map((name,i)=>choose(name,[A.teleport,i],v[S.ZONE]===i)),3),
      [item('Reset items',[A.recover]),act('Return to till',[A.home])])
  case 'chores':
    return ui('Closing checklist','Store condition   /   '+plural(v[S.TIDIED],'task')+' done',
      [item('Mop floor',[A.mop],v[S.SPILL]?plural(v[S.SPILL],'pass')+' left':'Clean'),item('Take out trash',[A.trash],v[S.TRASH]+' / 6')],
      [item('Discard expired stock',[A.discard],plural(old(),'unit'))],
      [go(8),go(3),go(0)],event&&[link(event.name,'incident')],[phase===PH.close||sandbox||mode===M.asmr?act('Close store',[A.close]):close()])
  case 'incident':
    if(!event)return ui('All clear','The building has stopped making that noise.',[close()],[go(0),link('Chores','chores')])
    return ui(event.name,'Incident on shift '+shiftNumber(v),[tip(event.description)],
      [tip(event.id===EV.visitor?progress(v[S.KNOCKS],3)+' knocks':offer.title,offer.detail!==event.description?offer.detail:'')],
      [act(offer.verb,offer.kind==='incident'?offer.cmd:[A.fix,event.id]),go(anchors[event.id])],
      [link('Cameras','camera'),link('Chores','chores'),go(0)])
  case 'events':
    return ui('Incident desk','Sandbox   /   Trigger an encounter to rehearse it.',
      ...pairs(events.map(e=>item(e.name,['event',e.id],e.paranormal?'Supernatural':'')),3))
  case 'kiosk':
  case 'drive': {
    const drive=d.page==='drive',window=lane(s,drive)
    const info=item(window.name,null,window.flavor,'product')
    info.sku=window.sku
    return ui(window.lane,window.state,
      window.p&&[info,metric('Total with tax',money(window.total))],
      [metric('Lane orders',window.n),metric('All assisted sales',v[S.ASSIST_SALES]),metric('Store sales',money(v[S.SALES]))],
      [tip(window.installed?(drive?'Pack the order and hand it through the window.':'Move the item to the scale, then take the card.'):'Upgrade this branch to open the lane.',
        window.installed?'Unattended orders can also be served automatically.':'The office handles installation.')],
      [window.installed?item(window.action||window.state,window.cmd,'','primary'):link('Upgrades','upgrade'),go(drive?10:7),go(0)],
      [drive?link('Self-checkout','kiosk'):link('Drive-through','drive'),link('Back to office','manager')])
  }
  default:
    return office(d,{ui,s,v,h,phase,mode,site,shop,person,offer,goal,isOwner,sandbox,funds,rank,event,stage,hint,launch,id,p,shelf,stock,sellBy,price,promo,pump,fuel,old,goto})
  }
}

function office(d,ctx) {
  const {ui,s,v,h,phase,mode,site,shop,offer,goal,isOwner,sandbox,funds,rank,stage,launch,id,p,shelf,stock,sellBy,price,promo,old}=ctx
  const quote=s.quote(id)
  const next=careers[v[S.RANK]+1]
  const stockLine=plural(shelf,'unit')+' on shelf   /   '+stock+' in storage'
  const shelfType=p.station>2?0:p.station
  const wanted=v[S.STOCK_TASK]
  const here=phase===PH.report
  switch(d.page){
  case 'stock': {
    const choices=products.filter(p=>d.dept<0||p.dept===d.dept)
    const slices=Math.ceil(choices.length/9)
    const sheet=d.book%slices
    const chunk=choices.slice(sheet*9,sheet*9+9).map(p=>{
      const n=p.id
      const info=brand(s,n)+'  '+money(s.local(I.PRICE,n))
      const sub=(s.fresh(n)?s.local(I.SHELF,n)+' · ':'OLD · ')+p.flavor
      const b=choose(info,['focus',n],n===wanted||n===id,sub)
      b.sku=n
      return b
    })
    return ui('Stockroom','On shelf  ·  Item   /   '+plural(old(),'expired unit'),
      [item('Departments',['ui','department'],departments[d.dept]||'All 360 items','chosen'),
       wanted>=0?act('Find task',['focus',wanted],brand(s,wanted)):item('Find low stock',['low'],'Next empty facing')],
      ...pairs(chunk,3),
      more(['set','book',(sheet+slices-1)%slices],(sheet+1)+' / '+slices,['set','book',(sheet+1)%slices]),
      [item('Clear expired',[A.discard]),go(3),go(0)])
  }
  case 'department':
    return ui('Departments','Browse by aisle',
      [choose('All products',['department',-1],d.dept<0)],
      ...pairs(departments.map((name,i)=>choose(name,['department',i],d.dept===i)),3))
  case 'stockItem': {
    const sell=!sellBy?'Not in stock':s.fresh(id)?'Sell by shift '+sellBy:'Expired'
    const box=v[S.BOX_ID]===id&&v[S.BOX_QTY]>0
    const b=item(brand(s,id),null,p.flavor+'   /   '+sell,'product')
    b.sku=id
    return ui('Inventory',departments[p.dept]+'   /   '+stockLine,[b],
      [metric('Price',money(quote.price)),metric('Cost',money(quote.cost)),metric('Margin',Math.round((1-quote.cost/quote.price)*100)+'%')],
      [tip(quote.listed?(quote.available?'Available today':'Supplier sold out'):'Department locked',
        'Demand '+quote.demand+'   /   '+s.local(I.SOLD,id)+' sold   /   '+stations[shelfType]+' '+shelf+' of '+quote.limit)],
      [link('Order case','order'),!s.fresh(id)?act('Discard old stock',[A.discard]):
        box?act('Stock '+stations[shelfType],[A.stock,id,shelfType]):item('Unpack case',stock?[A.unpack,id]:null,'','primary')],
      [link('Price & promo','price'),link('Private label','labels')],
      [link('Catalog','stock'),go(3),go([1,2,9][shelfType])])
  }
  case 'order':
    return ui('Place an order',description(s,id),[tip(quote.listed?(quote.available?'Delivery available':'This lot sold out today'):'Unlock this department in Upgrades',stockLine)],
      [metric('Each',money(quote.cost)),metric(isOwner?'Budget':'Store till',isOwner?funds:money(s.local(L.TILL)))],
      [2,4,8,16].map(qty=>item(qty+' units',quote.listed&&quote.available?[A.order,id,qty]:null,money(qty*quote.cost))),
      [tip(v[S.SHORTAGE]?'Shortage in effect. Half orders only.':'The van delivers straight to storage.','Open a case before putting goods on the shelf.')],
      [link('Suppliers','contract'),link('View item','stockItem')])
  case 'price': {
    const pct=Math.round((quote.price-quote.cost)/quote.price*100)
    return ui('Price gun',description(s,id),[metric('Unit cost',money(quote.cost)),metric('Sell price',money(quote.price)),metric('Margin',pct+'%',pct<0?'warn':'good')],
      [item('− 25¢',[A.price,id,price-25]),item('− 5¢',[A.price,id,price-5]),item('+ 5¢',[A.price,id,price+5]),item('+ 25¢',[A.price,id,price+25])],
      [tip('List price '+money(price)+'   /   Promo '+promo+'% off','Today’s demand index is '+quote.demand+'. A lower price can bring in more shoppers.')],
      [0,10,20,30,50].map(n=>choose(n?'−'+n+'%':'No sale',[A.promo,id,n],promo===n)),
      [item('Reset to '+money(p.price),[A.price,id,p.price]),link('View item','stockItem')])
  }
  case 'manager':
    return ui('Back office',rank.name+'   /   '+funds,
      [link('Career','career',v[S.XP]+' XP','star'),link('Locations','locations',plural(v[S.SITES],'store')+' owned','pin')],
      [link('Upgrades','upgrade','Equipment & permits','bolt'),link('Employees','staff','Hire & schedule','person')],
      [link('Suppliers','contract','Set terms','box'),link('Pricing','stock','Price & promote','tag')],
      [link('Interior','style','Signs & uniforms','paint'),link('Floor plan','layout','Arrange aisles','map')],
      [link('Self-checkout','kiosk'),link('Drive-through','drive'),link('Fuel','fuel'),link('Private label','labels')],
      [sandbox?link('Trigger incident','events'):link('Tonight','challenge'),launch])
  case 'career':
    return ui('Career ledger',rank.name+'   /   '+v[S.XP]+' XP',
      [metric('Balance',funds),metric('Reputation',v[S.REPUTATION]+'%'),metric('Shops',v[S.SITES]+' / 12')],
      [metric('Sales',money(v[S.SALES])),metric('Tips',money(v[S.TIPS])),metric('Streak',v[S.STREAK])],
      [tip(next?'Next up • '+next.name:'Convenience Store Mogul',next?(v[S.RANK]===4?'Buy the Maple & Third deed for $250 between shifts.':next.xp+' XP'+(v[S.RANK]===5?' and two stores':v[S.RANK]===6?' and four stores':'')):'You have outlasted every supervisor.')],
      [tip(isOwner?'Owner earnings • net store income':'Wage • '+money(rank.wage)+' per hour','Close a shift to bank earnings, tips and bonuses.')],
      [link('Locations','locations'),link('Tonight','challenge'),here?link('Report','report'):close()])
  case 'locations': {
    const location=locations[d.place]
    const base=HEAD+d.place*SPAN
    const owned=v[base+L.OWNED]===1
    const initial=site===d.place
    const canVisit=sandbox||mode===M.gas||mode===M.career||mode===M.hardcore
    const label=owned?'Visit store':'Buy '+money(location.cost)
    const byDeed=owned||sandbox
    let command=byDeed?[A.visit,d.place]:[A.buy,d.place]
    if(!stage||!canVisit)command=null
    const lead=item(location.name,null,location.town,'branch');lead.site=d.place
    return ui('Store directory',funds+'   /   '+plural(v[S.SITES],'deed'),[lead],[tip(location.description)],
      [metric('Rent',money(location.rent)),metric('Traffic',location.traffic+'%'),metric('Revenue',money(v[base+L.REVENUE]))],
      cycle('place',d.place,locations.length,(d.place+1)+' / '+locations.length,'‹  Prev','Next  ›'),
      [item(owned||sandbox||byDeed?initial?'Here now':'Visit store':label,initial&&byDeed?null:command,owned?'Owned':stage?canVisit?'':'Career or Sandbox':'Between shifts','primary'),
        initial&&!owned||!canVisit?link('Career','career'):link('Renovate','upgrade')],
      [link('Back office','manager'),launch])
  }
  case 'upgrade': {
    const list=upgrades.slice(d.up*5,d.up*5+5)
    return ui('Improvements',funds+'   /   '+shop.name,
      ...list.map(u=>[item(u.name,null,u.effect,'tip'),s.has(u.id)?item('Installed',null,'','done'):item(sandbox?'Install':money(u.cost),[A.upgrade,u.id],'','primary')]),
      cycle('up',d.up,2,(d.up+1)+' / 2','‹  Prev','Next  ›'))
  }
  case 'staff':
    return ui('Staff roster',isOwner?'Half a shift’s wage to hire. Full wages at close.':'You can hire staff after buying your store.',
      ...staff.map(p=>{
        const busy=!!(s.local(L.STAFF)&(1<<p.id))
        return [tip(p.name+'   /   '+p.job,p.effect),item(busy?'Off duty':'Hire '+p.name,[A.hire,p.id],money(p.pay)+' per shift',busy?'chosen':'')]
      }),[link('Uniforms','style'),link('Office','manager')])
  case 'contract': {
    const at=s.local(L.TERMS)
    return ui('Supply contract',funds+'   /   Reputation '+v[S.REPUTATION]+'%',
      [metric('Discount',s.local(L.CONTRACT)+'%'),metric('Shifts left',at)],
      [tip('Five shifts at a lower wholesale price.','Asking too much costs one point of reputation. Better service earns better terms.')],
      [5,10,15,20,25].map(n=>item(n+'%',!at&&stage?[A.contract,n]:null,money(100+n*25))),
      [tip(!stage?'Come back between shifts.':at?'Finish the current contract first.':'Choose an offer. The fee below each rate is charged once.')],
      [link('Inventory','stock'),link('Office','manager')])
  }
  case 'style': {
    const current=s.local(L.DECOR),uniform=s.local(L.UNIFORM)
    const opts=(source,command,field,swatch)=>source.map((entry,i)=>({...choose(entry[0],[command,i],i===field),swatch:entry[swatch]}))
    return ui('Store colors','Seasonal signs and staff uniforms',
      [tip('Interior')],...pairs(opts(decorations,A.decor,current,2),3),[tip('Uniforms')],...pairs(opts(uniforms,A.uniform,uniform,1),3))
  }
  case 'layout':
    return ui('Floor plan',sandbox?'Unlimited renovations':'$15 per rearrangement   /   Between shifts',
      ...pairs(['Parallel','Staggered','Cross aisles','Mixed'].map((name,i)=>choose(name,stage?[A.layout,i]:null,i===s.local(L.FLOOR)))),
      [tip('Moving the fixtures preserves all stock.','Add floor space with the Extra aisle upgrade.')],
      [link('Improvements','upgrade'),go(1)])
  case 'labels':
    return ui('House brand','Launch a private label   /   '+(sandbox?'Free':'$25'),
      [tip(description(s,id),'Reduce unit costs by 12% and get a demand boost. One featured product per location.')],
      ...pairs(labels.map((name,i)=>choose(name,[A.label,id,i],s.local(L.LABEL)===id+1&&s.local(L.LABEL_NAME)===i))),
      [link('Pick a product','stock'),link('View item','stockItem')])
  case 'challenge': {
    const marks=duties(s),night=occasion(s)
    if(marks.length)return ui(night.name,night.detail,
      ...marks.map(g=>[tip((g.done?'✓  ':'')+g.text,g.count)]),
      [link('Chores','chores'),link('Stock','stock'),launch])
    return ui('Shift goal',modes[mode].name,
      [tip(goal.name,goal.description)],
      [metric('Progress',goal.stat===4?money(goal.value):goal.value),metric('Target',goal.stat===4?money(goal.target):goal.target),metric('Bonus','$2.50')],
      [tip(goal.done?'Goal reached!':'In progress',goal.done?'Finish your shift to claim the bonus.':'This is an optional goal. Serve the line to finish work.')],
      [link('Chores','chores'),link('Stock','stock'),launch])
  }
  case 'report': {
    if(mode===M.stock)return ui('Shift '+shiftNumber(v)+' report','★'.repeat(v[S.STARS])+'   /   '+shop.name+'   /   Stockroom',
      [metric('Items stocked',v[S.STOCKED],'good'),metric('Case orders',v[S.ORDERS]),metric('Tidy-ups',v[S.TIDIED])],
      [tip('Fully stocked', 'Last item   /   '+description(s,v[S.LAST_SKU]))],
      [metric('Wages',money(v[S.WAGES])),metric('Goal bonus',money(v[S.BONUS])),metric('Bank',funds)],
      [link('Stockroom','stock'),link('Modes','modes')],[act('Next shift',[A.start])])
    const promotion=v[S.RANK]>v[S.LAST_RANK],marks=duties(s)
    let friends=0
    for(let i=0;i<people.length;i++)friends+=v[S.PHOTOS]>>i&1
    return ui('Shift '+shiftNumber(v)+' report','★'.repeat(v[S.STARS])+'   /   '+shop.name+'   /   '+v[S.SERVED]+' served',
      isOwner?[metric('Sales',money(v[S.SALES])),metric('Profit',money(v[S.PROFIT])),metric('Other stores',money(v[S.PASSIVE]))]:
        [metric('Served',v[S.SERVED]+' / '+v[S.ARRIVALS]),metric('Best streak',v[S.BEST_STREAK]),metric('With time to spare',v[S.BRISK])],
      ...marks.length?[marks.map(g=>metric(g.brief,g.done?'✓ '+g.count.split(' ')[0]:g.count,g.done?'good':''))]:[],
      [metric('Wages',money(v[S.WAGES])),metric('Bonus',money(v[S.BONUS])),metric('Tips',money(v[S.TIPS]))],
      [tip(promotion?'Promoted to '+rank.name:rank.name+'   /   '+v[S.XP]+' XP',funds+' in the bank   •   '+'Regulars won over '+friends+' of '+people.length)],
      [link('Office','manager'),link('Locations','locations'),link('Modes','modes')],
      [act('Next shift',[A.start])])
  }
  default:return systemPages(d,ctx)
  }
}

function systemPages(d,ctx){
  const {ui,s,v,mode,shop,rank}=ctx
  const vr=d.r.vr
  const selected=modes[d.mode]
  const setting=(label,field,id,values)=>{
    const index=v[field]
    return [tip(label),...values.map((name,i)=>choose(name,[A.settings,id,i],i===index))]
  }
  const exit=vr?item('Leave VR',['vr']):item('Title screen',['site'])
  const headset=vr?'Leave VR':'Enter VR'
  switch(d.page){
  case 'settings':
    return ui('Settings','Comfort   /   Applies to every mode',
      setting('Hand',S.LEFT,0,['Right','Left']),
      setting('Posture',S.SEATED,5,['Standing','Seated']),
      [item('− 5 cm',[A.settings,3,v[S.HEIGHT]-5]),metric('Counter',(v[S.HEIGHT]>0?'+':'')+v[S.HEIGHT]+' cm'),item('+ 5 cm',[A.settings,3,v[S.HEIGHT]+5])],
      [item('Shorter',[A.settings,9,v[S.ARMS]-10]),metric('Arm length','+'+v[S.ARMS]+'%'),item('Longer',[A.settings,9,v[S.ARMS]+10]),...vr?[item('Measure',['measure'])]:[]],
      setting('Grab range',S.REACH,1,['Near','Short','Long','Assist']),
      setting('Hints',S.COACH,8,['If stuck','Always','Off']),
      setting('Turn',S.TURN,2,['30°','45°','Smooth']),
      setting('Walking',S.MOVE,4,['Teleport only','Soft edges','Full view']),
      [act('Recenter',[A.home]),link('Sound & play','audio'),link('Controls','help')])
  case 'audio': {
    const mix=(label,key)=>[tip(label),...[0,50,100].map(n=>
      choose(n?n+'%':'Off',['mix',key,n],d.r.audio.mix[key]===n))]
    return ui('Sound & play','Preferences',
      [item('Softer',[A.settings,6,v[S.VOLUME]-10]),metric('Volume',v[S.VOLUME]+'%'),item('Louder',[A.settings,6,v[S.VOLUME]+10])],
      [item(v[S.VOLUME]?'Mute':'Unmute',[A.settings,6,v[S.VOLUME]?0:75]),item('Test scanner',['sound']),
        item('Radio · '+radio[v[S.STATION]].name,[A.settings,10,(v[S.STATION]+1)%radio.length])],
      mix('Music','music'),mix('Voices','voice'),mix('Effects','effects'),
      setting('Dialogue',S.QUIET,7,['On','Quiet']),
      [tip('Strange events',mode===M.horror?'Always on in Retail Horror.':'Allow ghosts and knocks in eligible shifts.')],
      [choose('Supernatural on',[A.paranormal,1],!!v[S.PARANORMAL]),choose('Off',mode===M.horror?null:[A.paranormal,0],!v[S.PARANORMAL])],
      [link('Comfort','settings'),link('My shift','save')])
  }
  case 'pause':
    return ui('On break','Shift '+shiftNumber(v)+'   /   '+shop.name,
      [tip('The clock is stopped.','Nothing in the store will catch fire until you get back.')],
      [close('Resume shift')],
      [link('Controls','help'),link('Settings','settings')],[link('Game modes','modes'),link('Save shift','save')],
      [item(headset,d.r.supported?['vr']:null,d.r.supported?'':'WebXR headset required'),vr?link('Shift book','home'):exit])
  case 'help':
    return ui('How to play','Checkout   /   1 of 2',
      [tip('1. Open the store',vr?'Push the neon sign or the green button. Customers’ questions appear on the little screen by the belt.':'Flip the sign or select Open store. Read the customer’s request and check for a red alert.')],
      [tip('2. Scan & bag',vr?'Grab an item from anywhere and keep holding. Sweep it over the red glass and let go above the bag.':'Drag a product across the red glass to the bag. Or tap once to scan, once more to bag.')],
      [tip('3. Take payment',vr?'Touch the card to the reader, or bring cash to the drawer. Drop each coin of change on the counter, then push the drawer shut.':'Use the card pad or take the cash. Count exact change, give it back and print a receipt.')],
      [tip('4. Finish up',vr?'Tear off the receipt and hold it out to the customer. After the last one, push the sign again to close.':'Close after the last customer. Clear spills and trash for a better rating. Check the office between shifts.')],
      [act('Controls  ›',['ui','help2']),item('Training',['train'],'','','star'),close()])
  case 'help2':
    return ui('Controls',vr?'Hands & controllers   /   2 of 2':'Pointer, touch & keys   /   2 of 2',
      [tip('Grab & turn',vr?'Pinch, or squeeze the trigger or grip. Things fly to your hand and stay while you hold. Buttons are pressed with a fingertip.':'Drag to carry. Wheel or R rotates a held item. Right-drag or swipe with two fingers to look.')],
      [tip('Travel',vr?'Pinch or hold the trigger in empty air. Signs appear. Point at one and let go. The left stick walks, the right stick turns or teleports. With bare hands, swing your arms to walk.':'Walk with WASD or the arrow keys. Use Move around to jump to any station. H returns to the till.')],
      [tip('Shift book',vr?'Hold an open palm to your face, or press B or Y. A or X shows you what to do next.':'Q opens the shift book. Space performs the suggested action. Esc closes a panel or pauses the game.')],
      [tip('Drop something?','Use Reset items on the register to recover loose goods. Grab the yellow knob on the counter to change its height.')],
      [link('Settings','settings'),item('Reset items',[A.recover]),close()])
  case 'save':
    return ui('Save shift',modes[mode].name+'   /   '+rank.name,
      [tip('One automatic save per mode.','Progress stays in this browser. The daily shift has its own save each UTC day.')],
      [act('Save now',['save']),link('Game modes','modes')],
      vr?[tip('Leave VR to import or export a file.')]:[item('Export file',['export']),item('Import file',['import'])],
      [item('Restart mode',['restart',mode]),close()])
  case 'modes':
    return ui('Pick a shift','Each mode keeps its own save.',
      ...pairs(modes.map(m=>choose(m.name,m.id===M.training?['train']:['choose',m.id],m.id===mode,m.tag)),3),[close()])
  case 'options': {
    const save=d.saved
    const location=locations[d.startSite]
    const canMove=access(d.mode)
    return ui(selected.name,selected.tag,[tip(selected.description)],
      save&&[tip('Saved shift '+shiftNumber(save),locations[save[S.SITE]].name+'   •   '+plural(save[S.SERVED],'shopper')+' served')],
      canMove&&[tip('Starting location',location.name+'   /   '+location.town)],
      canMove&&cycle('startSite',d.startSite,locations.length,(d.startSite+1)+' / '+locations.length,'‹  Prev','Next  ›'),
      [save?act('Continue',['load',d.mode,save[S.SITE],0]):act('Start shift',['load',d.mode,d.startSite,1]),
          save?item('New game',['restart',d.mode]):link('Modes','modes')])
  }
  case 'confirm':
    return ui('Start again?',selected.name,
      [tip('Replace the save for '+selected.name+'?','This erases progress in this mode. Your other shifts are safe.')],
      [item('Go back',['back']),item('Start fresh',['load',d.mode,d.startSite,1],'','danger')])
  case 'import':
    return ui('Import shift',modes[d.imported[S.MODE]].name,
      [tip('Replace this mode’s save?','Shift '+shiftNumber(d.imported)+'   /   '+locations[d.imported[S.SITE]].name)],
      [item('Cancel',['back']),act('Load file',['restore'])])
  default:return ui('Shift book','Return to the floor.',[link('Main menu','home'),close()])
  }
}
