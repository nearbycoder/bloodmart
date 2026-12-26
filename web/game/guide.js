// Views consume this common next-step description. Blood rechecks every
// command, whether it came from a physical object, controller or touchscreen.
import {S,L,I,O,A,M,LS,PH,T,EV,PAY,N} from './ids.js'
import {stations,products} from '../content/catalog.mjs'
import {people} from '../content/people.mjs'
import {events,locations,modes,labels,challenges} from '../content/world.mjs'
import {notes,denominations} from '../content/rules.mjs'
import {money} from './ink.js'

export const noteNames=Object.values(notes)
export const tenderTypes=['Cash','Card','Pennies']
export const stationNames=['shelf','cooler','freezer','coffee machine','fountain','slush machine','roller','microwave']
export function brand(store,id){
  return store.local(L.LABEL)===id+1?labels[store.local(L.LABEL_NAME)]:products[id]?.brand||'Item'
}
export function description(store,id){
  return brand(store,id)+' · '+products[id].flavor
}
export function cart(store){
  const {v}=store
  return Array.from({length:v[S.LINES]},(_,row)=>{
    const id=v[O.SKU+row]
    return {row,id,product:products[id],name:brand(store,id),price:v[O.AMOUNT+row],cooked:v[O.COOKED+row],
      scanned:v[O.SCANNED+row],bagged:v[O.BAGGED+row],flying:!!(store.flights&(1<<row))}
  })
}
export function chatter(store){
  const {v}=store,who=people[v[S.SHOPPER]],p=products[v[O.SKU]]
  if(!who||v[S.QUIET])return ''
  if(v[S.PAID])return who.farewells[v[S.FAREWELL]%who.farewells.length]
  if(v[S.MAX_WAIT]>0&&v[S.PATIENCE]<v[S.MAX_WAIT]*.22){
    return ['I’ve aged since I joined this line.','Is this a line or a lease?','I parked in a two-minute spot. Yesterday.'][v[S.GREETING]%3]
  }
  if(v[S.RESPONSE]<0)return ['I have some very strong feelings about that.','I’ll be filing a complaint with the moon.','Wow. And I dressed up for this.'][v[S.GREETING]%3]
  if(v[S.RESPONSE]>0)return ['Okay, I can live with that.','I like a clerk with a little backbone.','Thanks. I’ll tell the group chat.'][v[S.GREETING]%3]
  if(v[S.PUMP]&&!v[S.PRICE_LOCK])return v[S.GALLONS]+' gallons on pump '+v[S.PUMP]+', please. I’m running on fumes.'
  if(v[S.ACCEPTED])return 'I’m trusting you with my '+money(v[S.CHANGE])+'. No pressure.'
  let line=who.greetings[v[S.GREETING]%who.greetings.length]
  if(line.includes('{pump}'))line=v[S.PUMP]?line.replaceAll('{pump}',v[S.PUMP]):'No fuel tonight. The truck is full. I’m not.'
  if(v[S.PROBLEM]!==-1||!p||v[S.DAY]===1&&v[S.MODE]===M.career)return line
  if(v[S.GREETING]%8<5)return line
  const loc=locations[v[S.SITE]].town.split(',')[0]
  return ['Is '+p.flavor+' always that color?','First time in '+loc+'. Is the coffee supposed to move?',
    'One '+brand(store,p.id)+' for the road. The road knows what it did.','Still open? Good. My fridge just quit.',
    'I would like a bag and, if you have one, a plan.','Do you have '+p.flavor+' in a less threatening size?'][v[S.FAREWELL]%6]
}
export function request(store) {
  const {v}=store
  const flagged=v[S.FLAGGED]
  const req={
    [T.coupon]:['Member coupon','10% off • Valid through tonight.','Honor 10%','Decline'],
    [T.expired]:['Old promotion','10% off • Expired last Tuesday.','Honor anyway','Decline'],
    [T.returns]:['Refund request',flagged===1?'The receipt matches this unopened purchase.':'This is a used snow globe from another store.','Refund $2.99','Decline'],
    [T.suspect]:['A pocket mystery',v[S.CAMERA]!==2?'Check camera 2 before deciding.':flagged===2?'Camera 2 shows unpaid goods entering a pocket.':'Camera 2 shows a paid item and a receipt.','Ask for it back','Let it go'],
    [T.cutter]:['Line cutter','They want to skip the queue. Six people suddenly have opinions.','Let them cut','Send to back'],
    [T.influencer]:['On camera','They want to film a register tour.','Wave hello','Decline'],
    [T.critic]:['Store check','They want to see the store. Check the floor and empty the bin.','Show them','Decline']
  }[v[S.PROBLEM]]
  return req||null
}
export function stale(store){
  let sum=0
  for(let i=0;i<products.length;i++)if(!store.fresh(i))sum+=store.local(I.SHELF,i)+store.local(I.BACK,i)
  return sum
}
export function challenge(store){
  const {v}=store,goal=challenges[v[S.CHALLENGE]]
  const n=v[[S.SERVED,S.PRINTED,S.TIDIED,S.STOCKED,S.SALES,S.CARDS][goal.stat]]
  return {...goal,value:n,done:n>=goal.target}
}
export function stockFor(store,id) {
  const p=products[id],where=p.station<3?p.station:0
  if(!store.fresh(id))return [A.discard]
  if(!store.local(I.BACK,id))return [A.order,id,4]
  if(store.v[S.BOX_ID]!==id || !store.v[S.BOX_QTY])return [A.unpack,id]
  return [A.stock,id,where]
}
export function nextDenomination(store){
  const {v}=store,rest=v[S.CHANGE]-v[S.GIVEN]
  return denominations.findIndex((n,i)=>n<=rest && v[O.DRAWER+i]>0)
}
function task(kind,verb,title,detail,cmd,secondary=null){
  return {kind,verb,title,detail,cmd,secondary}
}
export function guide(store) {
  const {v}=store,mode=v[S.MODE],phase=v[S.PHASE],m=modes[mode]
  const goal=v[S.GOAL],event=events[v[S.INCIDENT]],training=mode===M.training
  if(training&&phase===PH.closed&&v[S.LESSON]<LS.sign)return task('open',v[S.LESSON]?'Continue':'Start training','Training',m.description,[A.lesson,1,store.vr?0:1],['Skip','graduate'])
  if(training&&phase===PH.report)return task('report','Start career','You’re hired','That’s the whole job.',['graduate'],['Train again','train'])
  if(training&&phase===PH.empty&&v[S.SPILL])return task('incident','Mop floor','Clean up','Something spilled by the counter. '+v[S.SPILL]+' passes left.',[A.mop],['Go to cleaning',A.teleport,8])
  if(phase===PH.closed)return task('open','Open store',locations[v[S.SITE]].name,
    mode===M.daily?challenge(store).description:m.description,[A.open])
  if(phase===PH.report)return task('report','Next shift','Shift complete','See how you did.',['ui','report'])
  if(phase===PH.close)return task('close','Close store','Last call',event?'One incident remains. Resolve it to protect your rating.':'Flip the sign and cash out.',[A.close])
  const empty=phase===PH.empty&&!training
  if(empty&&v[S.STOCK_TASK]<0)return task('empty','Call shopper','Back in stock','A fresh item is on the shelf.',[A.next],['Stockroom','ui','stock'])
  if(mode===M.stock||phase===PH.empty){
    const id=v[S.BOX_ID]>=0&&v[S.BOX_QTY]?v[S.BOX_ID]:v[S.STOCK_TASK]
    if(id<0)return task('stock','Stockroom','Shelf check','Replenish empty shelves.',['ui','stock'])
    const cmd=stockFor(store,id),station=products[id].station
    if(cmd[0]===A.discard)return task('stock','Discard stale','Out of fresh stock','Remove '+stale(store)+' expired units.',cmd)
    if(cmd[0]===A.order){
      if(!empty)return task('stock','Order case',brand(store,id),'No cases left. Order four more units.',cmd)
      const free=mode===M.sandbox||mode===M.asmr,cost=free?0:store.quote(id).cost
      const balance=store.local(L.OWNED)?v[S.CASH]:store.local(L.TILL)
      if(cost>balance)return task('empty','Close store','No stock left','Short on funds. Close and settle this shift.',[A.close],['Stockroom','ui','stock'])
      return task('stock','Order one',brand(store,id),'Empty shelves. One unit costs '+money(cost)+'.',[A.order,id,1],['Stockroom','ui','stock'])
    }
    const verb=cmd[0]===A.unpack?'Unpack case':'Stock '+stationNames[station<3?station:0]
    const zone=cmd[0]===A.stock?([1,2,9][station]??1):3
    return task('stock',verb,brand(store,id),products[id].flavor+' · '+(empty?'Stock one to reopen':v[S.STOCKED]+' of '+(training?2:goal)+' units'),cmd,
      zone===v[S.ZONE]?null:[zone===3?'Go to stockroom':'Move case',A.teleport,zone])
  }
  if(phase===PH.receipt){
    const late=v[S.RECEIPT]===-1,printed=v[S.RECEIPT]===1
    const next=goal>0&&v[S.ARRIVALS]>=goal?'End line':'Next shopper'
    if(late)return task('late',next,'They walked out','No charge. Items returned to stock.',[A.next])
    const tip=v[S.LAST_TIP],label=tip?'Tip +'+money(tip)+' · Streak '+v[S.STREAK]:'Thank you for shopping'
    return task('paid',printed?next:'Print receipt',money(v[S.LAST_SALE])+' paid',label,
      [printed?A.next:A.print],printed?null:[next,A.next])
  }
  if(v[S.MACHINE]>=0) {
    const running=v[S.MACHINE],left=(v[S.PROCESS_TIME]-v[S.PROGRESS])/10
    const product=products[v[S.SAMPLE]?v[S.SAMPLE]-1:v[O.SKU+v[S.PROCESS]]]
    const what=v[S.SAMPLE]?'Staff sample • '+product.flavor:product.flavor
    return task('cooking',left>0?'Preparing…':'Collect',what,left>0?stations[running]+' · '+left.toFixed(1)+' s to go':'Ready! Collect it now.',[A.stop])
  }
  if(event){
    const ev=event.id,click=['ui','incident']
    if(ev===EV.inspection){
      if(v[S.SPILL])return task('incident','Mop floor','Inspection','Mop the puddle. '+v[S.SPILL]+' passes left.',[A.mop])
      const expired=stale(store)
      if(expired)return task('incident','Discard stale','Inspection','Remove '+expired+' expired units.',[A.discard])
      if(v[S.TRASH])return task('incident','Empty bin','Inspection','Take out the trash.',[A.trash])
    }
    if(ev===EV.ghost&&v[S.CAMERA]!==3)return task('incident','Open cameras',event.name,event.description,['camera',3])
    return task('incident',event.action,event.name,event.description,[A.fix,ev],ev===EV.spill||ev===EV.trash?['Go to cleaning',A.teleport,8]:['Details',...click])
  }
  const issue=request(store)
  if(issue){
    if(v[S.PROBLEM]===T.suspect&&v[S.CAMERA]!==2)return task('problem','Check camera 2',issue[0],issue[1],['camera',2])
    return task('problem',issue[2],issue[0],issue[1],[A.respond,1],[issue[3],A.respond,0])
  }
  if(v[S.RESTRICTED]&&!v[S.VERIFIED]){
    if(!v[S.VIEW_ID])return task('id','Check ID','Age check','Age 21+ and a current ID required.',[A.id])
    return task('verify','Approve ID','Age '+v[S.AGE],v[S.CARD_EXPIRED]?'ID expired last month':'ID valid through next year',[A.check],['Refuse sale',A.reject])
  }
  if(v[S.LOTTO]===1)return task('lotto','Print ticket','Lucky Lung','One $2 lottery ticket.',[A.lotto])
  if(v[S.PUMP]&&!v[S.PRICE_LOCK])return task('fuel','Fuel register','Pump '+v[S.PUMP],v[S.GALLONS]+' gal • '+money(v[S.FUEL]),['ui','fuel'])
  const lines=cart(store)
  const order=lines.find(l=>!l.cooked)
  if(order)return task('prep','Start '+stations[order.product.station].toLowerCase(),order.name,order.product.flavor,[A.prepare,order.row,order.product.station],['Go to kitchen',A.teleport,4,order.product.station])
  const loose=lines.filter(l=>!l.bagged)
  const line=loose.find(l=>!l.flying&&l.scanned)||loose.find(l=>!l.flying)||loose[0]
  if(line){
    const bag=!!line.scanned
    return task(line.flying?'loading':bag?'bag':'scan',line.flying?'Moving…':(bag?'Bag ':'Scan ')+line.name,line.product.flavor,
      bag?'Drop it into the paper bag.':'Pass it over the red scanner.',[bag?A.bag:A.scan,line.row])
  }
  if(v[S.TOTAL]===0)return task('free','Finish sale','No charge','Only refused items remain.',[A.cash])
  if(v[S.METHOD]===PAY.card)return task('card','Tap card','Card payment',money(v[S.TOTAL])+' due',[A.tap])
  if(v[S.METHOD]===PAY.coins){
    const left=v[S.TOTAL]-v[S.PENNIES]
    return task('coins','Count '+Math.min(50,left)+'¢','Penny pile',money(left)+' left to count',[A.pennies,50],['Count 1¢',A.pennies,1])
  }
  if(!v[S.ACCEPTED])return task('cash','Take '+money(v[S.TENDER]),'Cash payment',money(v[S.CHANGE])+' change due',[A.cash])
  if(v[S.GIVEN]===v[S.CHANGE])return task('give','Give change',money(v[S.GIVEN])+' ready','Hand it back on the tray.',[A.give])
  return task('change','Count change','Return '+money(v[S.CHANGE]),money(v[S.CHANGE]-v[S.GIVEN])+' left to count',['ui','change'])
}

// The first waiting ticket has priority. With no orders, the actual tap
// chooses a practice flavour in relaxed play. Negative rows reserve no goods.
export function prepareAction(s,station,option=0) {
  const {v}=s
  if(v[S.PHASE]!==PH.open)return null
  if(v[S.MACHINE]>=0)return station===v[S.MACHINE]?[A.stop]:null
  const line=cart(s).find(l=>!l.cooked&&l.product.station===station)
  if(line)return [A.prepare,line.row,station]
  if(v[S.ACCEPTED]||![M.sandbox,M.asmr].includes(v[S.MODE]))return null
  const choices=products.filter(p=>p.station===station)
  const pick=station===3&&option===2?4:Math.max(0,option-1)
  return choices.length?[A.prepare,-1-choices[pick%choices.length].id,station]:null
}
