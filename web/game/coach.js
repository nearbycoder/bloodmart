// The three pieces of print that replace menus in a headset: the verdict box
// beside the belt, the place signs, and the coach card. Blood decides what is
// shown and where. This file only chooses the words and letters them.
import {S,A,M,Q,LS,PH,EV,T} from './ids.js'
import {guide,brand,request} from './guide.js'
import {products} from '../content/catalog.mjs'
import {events} from '../content/world.mjs'
import {prompts as names,lessons as stages,denominations} from '../content/rules.mjs'
import {prompts,lessons} from '../content/lessons.mjs'
import {money,milk,red,dark,yellow,condensed,slab,display,type,panel,dot,polygon,grid} from './ink.js'

const green='#1fc37f',night='#17141f',wine='#8f1527',cream='#fff3d6'
// Incidents with no fixture of their own are settled at the counter.
export const counterEvents=[EV.rush,EV.shortage,EV.weather,EV.promo,EV.mystery,EV.rival]

// One question, up to two answers. The physical buttons, their lights and the
// little screen all come from this description, in every display mode.
export function verdict(s){
  const {v}=s,phase=v[S.PHASE],task=guide(s),training=v[S.MODE]===M.training
  const ask=(title,detail,yes=null,no=null)=>({title,detail,yes,no})
  if(s.aim[12]===Q.reach)return ask('Both arms out',['Hold, then squeeze both hands','Hold it…','Nearly there…'][Math.min(2,Math.ceil(s.aim[13]/2.5))],
    ['Skip this',A.lesson,...(training?[1]:[4,0])])
  if(training&&phase===PH.closed&&v[S.LESSON]===LS.fit)return ask('Counter '+(v[S.HEIGHT]>0?'+':'')+v[S.HEIGHT]+' cm','Lift or push the yellow knob',['Feels good',A.lesson,1])
  if(training&&phase===PH.closed&&!v[S.LESSON])return ask('First shift?','Five minutes, all by hand',['Show me',A.lesson,1],['Skip','graduate'])
  if(training&&phase===PH.report)return ask('You’re hired!',v[S.SERVED]+' happy customers',['Start career','graduate'],['Again','train'])
  if(phase===PH.closed)return ask('Ready?',task.title,['Open store',A.open])
  if(phase===PH.report)return ask('Shift complete','The report is in your shift book',['Next shift',A.start])
  if(phase===PH.close)return ask('Last call','Flip the sign and cash out',['Close store',A.close])
  if(phase===PH.empty||v[S.MODE]===M.stock){
    const confirm=[A.next,A.order,A.discard,A.close].includes(task.cmd[0])
    return ask(task.title,task.detail,confirm?[task.verb,...task.cmd]:null)
  }
  if(phase===PH.receipt)return task.kind==='late'?ask('They walked out','Nothing was paid',['Next person',A.next]):
    ask('Paid '+money(v[S.LAST_SALE]),'Hand over the receipt',s.hands?null:['Next person',A.next])
  const ev=v[S.INCIDENT]
  if(ev>=0){
    if(ev===EV.inspection&&task.cmd[0]===A.discard)return ask(events[ev].name,task.detail,[task.verb,A.discard])
    if(ev===EV.ghost)return v[S.CAMERA]===3?ask(events[ev].name,'The date says tomorrow',['Clear signal',A.fix,ev]):ask(events[ev].name,'Something is on camera 3',['Camera 3',A.feed,3])
    if(counterEvents.includes(ev)||ev===EV.inspection&&task.cmd[0]===A.fix)return ask(events[ev].name,'',[events[ev].action,A.fix,ev])
    return ask(events[ev].name,task.verb)
  }
  const issue=request(s)
  if(issue){
    if(v[S.PROBLEM]===T.suspect&&v[S.CAMERA]!==2)return ask(issue[0],'Something went in a pocket',['Camera 2',A.feed,2])
    return ask(issue[0],issue[1],[issue[2],A.respond,1],[issue[3],A.respond,0])
  }
  if(task.kind==='id')return ask('Age check','Pick up the ID')
  if(task.kind==='verify')return ask('21 or older?','And not expired',['Approve',A.check],['Refuse',A.reject])
  if(task.kind==='fuel')return ask('Pump '+v[S.PUMP],task.detail,['Start pump',A.pump,v[S.PUMP]])
  if(task.kind==='free')return ask('No charge',task.detail,['Finish sale',A.cash])
  if(task.kind==='change'||task.kind==='give'){
    const exact=v[S.GIVEN]===v[S.CHANGE]
    return ask(exact?'Exact change!':money(v[S.CHANGE]-v[S.GIVEN])+' to give',money(v[S.GIVEN])+' of '+money(v[S.CHANGE])+' counted',
      exact?['Hand it over',A.give]:null,v[S.GIVEN]?['Start over',A.clear]:null)
  }
  if(task.kind==='card'||task.kind==='cash'||task.kind==='coins')return ask('Total '+money(v[S.TOTAL]),task.title)
  return ask('Total '+money(v[S.TOTAL]),task.verb)
}
export const lights=q=>Number(!!q.yes)+2*Number(!!q.no)

export function drawVerdict(c,s,q){
  const W=1024,H=320
  c.fillStyle=night;c.fillRect(0,0,W,H)
  c.fillStyle='#241f30';c.fillRect(0,0,W,186)
  type(c,q.title.toUpperCase(),W/2,q.detail?62:93,86,yellow,condensed,960)
  if(q.detail)type(c,q.detail,W/2,q.detail.length>44?141:138,50,cream,'barlow',976)
  // The yes button is the one nearer the scanner on either side of the till.
  const flip=s.v[S.LEFT]===1
  for(const [answer,color,right] of [[q.yes,green,!flip],[q.no,red,flip]]){
    const x=right?522:10
    panel(c,x,197,492,113,14,answer?color:'#2c2738')
    if(answer)type(c,answer[0].toUpperCase(),x+246,256,70,color===green?'#062a1b':milk,condensed,462)
  }
}

const places=[['Register','till'],['Aisles','shelf'],['Coolers','cold'],['Stockroom','box'],['Kitchen','cup'],['Forecourt','pump'],['Security','eye'],['Self-checkout','till'],['Cleaning','mop'],['Freezers','cold'],['Drive-through','car']]
const article=['the register','the aisles','the coolers','the stockroom','the kitchen','the pumps','the security desk','self-checkout','the mop bucket','the freezers','the drive-through']
function glyph(c,kind,x,y){
  c.strokeStyle=milk;c.lineWidth=8;c.lineJoin=c.lineCap='round'
  const line=(...p)=>{c.beginPath();p.forEach(([a,b],i)=>i?c.lineTo(x+a,y+b):c.moveTo(x+a,y+b));c.stroke()}
  if(kind==='till'){line([-28,2],[-22,-28],[22,-28],[28,2],[28,30],[-28,30],[-28,2],[28,2])}
  if(kind==='shelf'){line([-30,-28],[-30,32]);line([30,-28],[30,32]);line([-30,-6],[30,-6]);line([-30,22],[30,22])}
  if(kind==='cold')for(const a of [0,1,2]){const t=a*Math.PI/3;line([Math.cos(t)*32,Math.sin(t)*32],[-Math.cos(t)*32,-Math.sin(t)*32])}
  if(kind==='box'){line([-30,-20],[30,-20],[30,30],[-30,30],[-30,-20]);line([-8,-20],[-8,0],[8,0],[8,-20])}
  if(kind==='cup'){line([-24,-26],[-18,30],[18,30],[24,-26],[-24,-26]);line([-22,-6],[22,-6])}
  if(kind==='pump'){line([-24,30],[-24,-28],[10,-28],[10,30],[-30,30]);line([10,0],[24,0],[24,-20])}
  if(kind==='eye'){c.beginPath();c.ellipse(x,y,33,20,0,0,7);c.stroke();dot(c,x,y,9,milk)}
  if(kind==='mop'){line([14,-34],[-4,10]);line([-26,30],[-14,10],[8,10],[18,30],[-26,30])}
  if(kind==='car'){line([-34,16],[-34,-2],[-20,-6],[-10,-24],[16,-24],[26,-4],[34,0],[34,16],[-34,16]);dot(c,-18,18,9,milk);dot(c,18,18,9,milk)}
}
export function placeSigns(){
  return grid(2,6,512,160,places.length,(c,i)=>{
    c.clearRect(0,0,512,160)
    panel(c,8,8,496,144,30,'#1d1828f7','#ffbd32',7)
    panel(c,22,22,116,116,20,'#b71831')
    glyph(c,places[i][1],80,80)
    type(c,places[i][0].toUpperCase(),158,84,76,milk,condensed,328,'left')
  }).canvas
}

const coins=['$20 bill','$10 bill','$5 bill','$1 bill','quarter','dime','nickel','penny']
// Everything on the card, as data, so tests can read what a player reads.
export function lesson(s){
  const [,,,,,,,,,,,,id,row,zone,bare]=s.aim,{v}=s
  const key=names[id]
  if(!key||key==='none')return null
  const text=prompts[key],training=v[S.MODE]===M.training
  const alone=training&&v[S.LESSON]===stages.indexOf('solo')&&key!=='solo'
  const sku=key==='showId'?row-1:row
  const thing=products[sku]
  const event=events[v[S.INCIDENT]]
  const step=key==='fix'&&(!event||event.id===EV.inspection)?guide(s):null
  const fields={
    item:key==='prepare'?thing?.flavor:key==='showId'&&sku<0?'A lottery ticket':thing?brand(s,sku):'item',
    left:money(v[S.CHANGE]-v[S.GIVEN]),coin:coins[row]||'coin',place:article[zone]||'the register',
    pump:v[S.PUMP],event:step?.title||event?.name||'Trouble',fix:step?step.verb+'.':event?event.action+'.':'',
    count:key==='stock'?(row===1?'Last one.':row+' to go.'):''
  }
  const fill=line=>line.replace(/\{(\w+)\}/g,(_,name)=>fields[name]??'')
  const stage=v[S.LESSON]
  return {key,title:fill(text.title),body:fill(bare?text.hands:text.pads),
    tag:training&&!alone?lessons[stages[stage]]:key==='travel'?guide(s).title:'Need a hand?',
    stage:training&&!alone?stage:-1,total:stages.length-1}
}

function wrap(c,text,width,size,limit){
  for(;;size-=3){
    c.font='700 '+size+'px barlow, sans-serif'
    const lines=['']
    for(const word of text.split(' ')){
      const next=lines.at(-1)?lines.at(-1)+' '+word:word
      if(lines.at(-1)&&c.measureText(next).width>width)lines.push(word)
      else lines[lines.length-1]=next
    }
    if(lines.length<=limit||size<34)return [lines,size]
  }
}
export function drawLesson(c,card,logo){
  const W=1120,H=600
  c.clearRect(0,0,W,H)
  panel(c,8,8,W-16,H-16,38,cream,dark,12)
  c.save();c.beginPath();c.roundRect(14,14,W-28,112,[32,32,0,0]);c.clip()
  c.fillStyle=red;c.fillRect(0,0,W,130);c.restore()
  c.drawImage(logo,34,20,78,96)
  type(c,card.tag.toUpperCase(),130,73,62,milk,condensed,card.stage<0?880:560,'left')
  if(card.stage>=0)for(let i=0;i<card.total;i++){
    const x=W-48-(card.total-1-i)*42
    dot(c,x,71,14,i<card.stage?yellow:i===card.stage?milk:'#8f1527')
    if(i===card.stage)dot(c,x,71,7,red)
  }
  type(c,card.title,48,205,94,dark,condensed,W-96,'left')
  const [lines,size]=wrap(c,card.body,W-100,57,4)
  lines.forEach((line,i)=>type(c,line,50,300+i*(size+13),size,'#3b2f3a','barlow',W-96,'left'))
}
