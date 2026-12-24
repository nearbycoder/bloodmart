import {S,A,O,M,T,PH,PAY,EV} from './ids.js'
import {people} from '../content/people.mjs'
import {locations,modes} from '../content/world.mjs'
import {guide,cart,chatter,tenderTypes,brand} from './guide.js'
import {money,timeText,clock24,milk,red,dark,yellow,aqua,display,slab,mono,condensed,type,random,panel,dot,polygon,barcode} from './ink.js'

const list='#132b36', bg='#0b1e28',mint='#9dffce',paper='#fdf2dc'
const dense='#16303d'
export function pointOfSale(c,store,logo,notice='',warn=false) {
  const {v}=store,task=guide(store),who=people[v[S.SHOPPER]],phase=v[S.PHASE]
  const closed=phase===PH.closed||phase===PH.report||phase===PH.close
  const stocked=v[S.MODE]===M.stock
  const subtitle=v[S.PAID]?'APPROVED':v[S.ACCEPTED]?'CHANGE DUE':'TOTAL'
  c.fillStyle=bg;c.fillRect(0,0,768,576)
  c.fillStyle='#bc1930';c.fillRect(0,0,768,77)
  if(notice){
    c.fillStyle=warn?'#be2031':'#086052'
    c.fillRect(0,0,768,77)
    type(c,notice.toUpperCase(),384,39,46,warn?yellow:paper,condensed,726)
  }else{
    c.drawImage(logo,16,2,61,72)
    c.save();c.transform(1,0,-.129,1,10,0);type(c,'BLOODMART',83,39,45,paper,slab,346,'left');c.restore()
    type(c,clock24(v[S.TIME_OF_DAY]),739,39,47,milk,mono,164,'right')
  }
  if(closed||stocked||phase===PH.empty) {
    c.fillStyle=list;c.fillRect(18,94,732,291)
    type(c,closed?'LANE 01':stocked?'STOCK LOG':'STOCK ALERT',384,146,48,mint,mono,659)
    type(c,closed?modes[v[S.MODE]].name.toUpperCase():task.title.toUpperCase(),384,227,79,milk,display,652)
    type(c,closed?'SHIFT '+String(v[S.DAY]).padStart(2,'0')+'   /   '+locations[v[S.SITE]].name.toUpperCase():task.detail,384,320,40,yellow,condensed,642)
  }else{
    const order=cart(store)
    c.fillStyle=list;c.fillRect(0,79,768,57)
    type(c,who?who.name.toUpperCase():'SALE',25,106,35,'#a6d6d4',mono,429,'left')
    type(c,tenderTypes[v[S.METHOD]].toUpperCase(),738,106,36,yellow,mono,195,'right')
    order.forEach((line,i)=>{
      const y=163+44*i
      const color=line.bagged?mint:line.scanned?yellow:paper
      type(c,line.bagged?'IN':line.scanned?'OK':line.cooked?'·':'…',50,y,33,color,mono)
      type(c,(line.price?line.name:'Refused').toUpperCase(),93,y,40,color,condensed,416,'left')
      type(c,money(line.price),738,y,36,color,mono,182,'right')
    })
    if(order.length<4&&v[S.FUEL])type(c,'PUMP '+v[S.PUMP]+'  '+money(v[S.FUEL]),92,301,29,aqua,mono,505,'left')
    else if(order.length<4&&v[S.LOTTO])type(c,'LUCKY LUNG  $2.00',92,301,29,aqua,mono,505,'left')
    else if(order.length<=2&&v[S.DISCOUNT])type(c,'PROMO    −'+money(v[S.DISCOUNT]),92,301,29,aqua,mono,506,'left')
    c.fillStyle='#2b5560';c.fillRect(24,332,720,3)
    type(c,subtitle,24,384,48,mint,condensed,347,'left')
    type(c,money(v[S.ACCEPTED]&&!v[S.PAID]?v[S.CHANGE]-v[S.GIVEN]:v[S.TOTAL]),737,383,67,mint,mono,342,'right')
  }
  const waiting=task.kind==='loading'||task.kind==='cooking'&&v[S.PROGRESS]<v[S.PROCESS_TIME]
  panel(c,17,450,220,107,10,'#25404e','#648690',3)
  type(c,'MENU',128,502,47,paper,condensed,177)
  panel(c,254,450,497,107,10,waiting?'#507474':task.kind==='incident'?'#e26e3c':yellow)
  type(c,task.verb.toUpperCase(),502,502,55,'#182331',condensed,459)
  c.fillStyle='#0d151f16'
  for(let y=1;y<576;y+=5)c.fillRect(0,y,768,1.3)
}
export function posClick(store,u,y){
  const task=guide(store)
  if(y<.773||u<.32)return ['ui',y<.773?'sale':'home']
  if(['problem','verify','change','fuel'].includes(task.kind))return ['ui',task.kind==='change'?'change':task.kind==='fuel'?'fuel':'sale']
  return task.cmd
}
export function talk(c,store) {
  const {v}=store
  c.clearRect(0,0,1120,300)
  const line=chatter(store),name=people[v[S.SHOPPER]]?.name
  if(!name||!line)return
  panel(c,22,32,1076,219,24,paper,dark,9)
  polygon(c,[[475,244],[510,291],[549,244]],paper)
  panel(c,44,9,360,66,8,'#be1528')
  type(c,name.toUpperCase(),223,42,41,milk,slab,312)
  const words=line.split(' ')
  let first='',last=''
  for(const word of words){
    if(first.length>0&&(first.length+word.length>42||last))last+=(last?' ':'')+word
    else first+=(first?' ':'')+word
  }
  type(c,first,562,last?124:153,55,dark,condensed,980)
  if(last)type(c,last,562,191,55,dark,condensed,980)
}
export function idCard(c,store,logo) {
  const {v}=store
  const who=people[v[S.SHOPPER]],expired=v[S.CARD_EXPIRED]
  c.fillStyle='#faebcb';c.fillRect(0,0,608,368)
  c.fillStyle='#174c63';c.fillRect(0,0,608,73)
  type(c,'STATE OF BELLWETHER',30,32,44,paper,condensed,498,'left')
  c.fillStyle='#106474';c.fillRect(0,67,608,9)
  panel(c,22,91,162,210,10,'#b4d3c9')
  c.drawImage(logo,32,105,145,173)
  type(c,who?.name.toUpperCase()||'VISITOR',212,119,45,dense,condensed,360,'left')
  type(c,'Age  '+v[S.AGE],212,189,51,dense,mono,340,'left')
  type(c,expired?'EXPIRED':'CURRENT',212,262,49,expired?'#b2132b':'#006c5c',condensed,338,'left')
  barcode(c,26,309,177,42,'18923163')
  type(c,'STORE ID   /   21+',579,333,30,dark,mono,340,'right')
}
export function printReceipt(c,store) {
  const {v}=store
  c.fillStyle='#f9f3dd';c.fillRect(0,0,360,648)
  type(c,'BLOODMART',180,64,52,dark,slab,312)
  type(c,locations[v[S.SITE]].name,180,106,22,dark,mono,284)
  type(c,'#'+String(v[S.SERIAL]).padStart(5,'0')+'     '+timeText(v[S.TIME_OF_DAY]),180,144,18,dark,mono,300)
  const rows=cart(store).map(line=>[line.name,line.price])
  if(v[S.FUEL])rows.push(['Fuel',v[S.FUEL]])
  if(v[S.LOTTO])rows.push(['Lottery',200])
  if(v[S.DISCOUNT])rows.push(['Promo',-v[S.DISCOUNT]])
  rows.push(['Tax',v[S.TAX]])
  rows.forEach(([name,due],i)=>{
    type(c,name,18,190+32*i,21,dark,mono,206,'left')
    type(c,money(due),342,190+32*i,21,dark,mono,104,'right')
  })
  c.fillStyle=dark;c.fillRect(22,447,316,3)
  type(c,'TOTAL',21,485,29,dark,mono,101,'left')
  type(c,money(v[S.TOTAL]),338,485,36,dark,mono,193,'right')
  barcode(c,49,531,262,51,'770'+v[S.SERIAL])
  type(c,'SEE YOU TOMORROW',180,610,19,dark,mono)
}
export const cameraNames=['TILL','ENTRY','AISLES','FREEZER']
export function camera(c,store,t) {
  const {v}=store,slot=v[S.CAMERA],alarm=slot===2&&v[S.PROBLEM]===T.suspect&&v[S.FLAGGED]===2,ghost=slot===3&&v[S.INCIDENT]===EV.ghost
  const rng=random(383+Math.floor(t*4))
  c.fillStyle='#092625';c.fillRect(0,0,512,384)
  const accent=alarm||ghost?'#ff5049':'#79efba'
  c.save()
  c.translate(256,187);c.scale(1,.73);c.rotate(-.235);c.translate(-256,-187)
  for(let i=0;i<14;i++)for(let j=0;j<11;j++){
    c.fillStyle=(i+j)%2?'#244341':'#213e3a';c.fillRect(i*48-88,j*48-77,47,47)
  }
  const fixture=(x,y,w,h,color='#345f58')=>{
    c.fillStyle='#163036';c.fillRect(x+7,y+12,w,h)
    c.fillStyle=color;c.fillRect(x,y,w,h)
    c.strokeStyle='#4a8e7a';c.lineWidth=3;c.strokeRect(x,y,w,h)
    for(let i=0;i<Math.floor(w/26);i++)for(let j=0;j<Math.floor(h/25);j++){
      c.fillStyle='#142a26';c.fillRect(x+i*26+4,y+j*25+4,19,17)
      c.fillStyle='#62947a';c.fillRect(x+i*26+5,y+j*25+4,17,4)
    }
  }
  if(slot===0){fixture(12,213,580,89);fixture(13,-24,113,80);fixture(385,42,98,59)}
  else if(slot===1){fixture(213,-18,255,125);fixture(-30,266,301,76)}
  else if(slot===2){for(const x of [29,339])fixture(x,-50,151,482)}
  else {fixture(-1,-114,510,218);fixture(0,312,214,91)}
  function figure(x,y,ink){
    dot(c,x+16,y+43,47,'#132d28',31);dot(c,x,y+17,38,ink,29)
    dot(c,x,y-7,25,'#132622');dot(c,x,y-11,21,ink)
    dot(c,x-30,y+48,8,ink);dot(c,x+32,y+50,9,ink)
  }
  if(v[S.SHOPPER]>=0)figure(268+6*Math.sin(2*t),168+5*Math.cos(1.6*t),ghost||alarm?accent:'#9cdebd')
  if(slot===0)figure(247,331,'#609d91')
  if(slot===1)figure(90,103+68*Math.sin(t*.6),'#87aa99')
  if(ghost)figure(127,168,'#dcfff5')
  c.restore()
  for(let i=0;i<3750;i++){c.fillStyle=i%3?'#b8ebde32':'#14233c28';c.fillRect(rng()*512,rng()*384,1+rng()*2,1)}
  c.fillStyle='#00000040';for(let y=0;y<384;y+=4)c.fillRect(0,y,512,2)
  c.fillStyle='#071c1a';c.fillRect(0,0,512,53);c.fillRect(0,318,512,66)
  dot(c,28,28,8,'#ff413d')
  type(c,'CAM 0'+slot+' / '+cameraNames[slot],49,28,26,mint,mono,303,'left')
  type(c,clock24(v[S.TIME_OF_DAY]),489,28,26,mint,mono,113,'right')
  type(c,ghost?'SIGNAL REPEATING':alarm?'UNPAID ITEM':slot===2&&v[S.PROBLEM]===T.suspect?'RECEIPT VISIBLE':'LIVE FEED',256,350,38,accent,condensed,457)
}
