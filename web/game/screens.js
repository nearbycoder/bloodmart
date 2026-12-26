import {S,A,O,M,T,PH,PAY,EV} from './ids.js'
import {people} from '../content/people.mjs'
import {locations,modes} from '../content/world.mjs'
import {guide,cart,chatter,tenderTypes,brand} from './guide.js'
import {money,clock24,milk,red,dark,yellow,aqua,display,slab,mono,condensed,type,random,panel,dot,polygon,barcode} from './ink.js'

const list='#132b36', bg='#0b1e28',mint='#9dffce',paper='#fdf2dc'
const dense='#16303d'
export function pointOfSale(c,store,logo,notice='',warn=false,caption='') {
  const {v}=store,task=guide(store),who=people[v[S.SHOPPER]],phase=v[S.PHASE]
  const closed=phase===PH.closed||phase===PH.report||phase===PH.close
  const stocked=v[S.MODE]===M.stock
  const subtitle=v[S.PAID]?'APPROVED':v[S.ACCEPTED]?'CHANGE DUE':'TOTAL'
  c.fillStyle=bg;c.fillRect(0,0,768,576)
  c.fillStyle='#bc1930';c.fillRect(0,0,768,77)
  if(caption){
    c.fillStyle='#086052';c.fillRect(0,0,768,77)
    if(notice&&warn){c.fillStyle='#be2031';c.fillRect(0,0,768,35)}
    type(c,notice||'MANAGER',384,18,27,yellow,condensed,726)
    type(c,caption,384,55,36,paper,condensed,726)
  }else if(notice){
    c.fillStyle=warn?'#be2031':'#086052'
    c.fillRect(0,0,768,77)
    type(c,notice.toUpperCase(),384,39,46,warn?yellow:paper,condensed,726)
  }else{
    c.drawImage(logo,16,2,61,72)
    c.save();c.transform(1,0,-.129,1,10,0);type(c,'BLOODMART',83,39,45,paper,slab,346,'left');c.restore()
    type(c,clock24(v[S.TIME_OF_DAY]),739,39,47,milk,mono,164,'right')
  }
  if(task.kind==='late'){
    c.fillStyle=list;c.fillRect(18,94,732,305)
    type(c,'ORDER '+String(v[S.SERIAL]).padStart(5,'0')+'   /   WALKOUT',384,151,42,yellow,mono,652)
    type(c,'NO CHARGE',384,237,86,milk,display,640)
    type(c,'Unpaid items returned to stock',384,333,48,mint,condensed,652)
  }else if(closed||stocked||phase===PH.empty) {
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
  type(c,(store.hands&&handwork.has(task.kind)?'Show me how':task.verb).toUpperCase(),502,502,55,'#182331',condensed,459)
  c.fillStyle='#0d151f16'
  for(let y=1;y<576;y+=5)c.fillRect(0,y,768,1.3)
}
// Jobs a pair of hands can do. In a headset the till demonstrates them
// instead of doing them for you.
export const handwork=new Set(['scan','bag','card','cash','coins','change','give','paid','id','prep','stock','problem','verify','loading','cooking','incident','fuel','lotto'])
export function posClick(store,u,y){
  const task=guide(store)
  if(store.hands)return y>=.773&&u<.32?['ui','home']:y<.773||handwork.has(task.kind)?['nudge']:task.cmd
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
  if(!v[S.PAID]||v[S.RECEIPT]!==1)return
  type(c,'BLOODMART',180,44,52,dark,slab,312)
  type(c,locations[v[S.SITE]].name,180,86,22,dark,mono,284)
  type(c,'SHIFT '+v[S.DAY]+'    #'+String(v[S.SERIAL]).padStart(5,'0'),180,119,19,dark,mono,300)
  const rows=cart(store).filter(line=>line.price>0).map(line=>[line.name,line.price])
  if(v[S.FUEL])rows.push(['Pump '+v[S.PUMP],v[S.FUEL]])
  if(v[S.LOTTO]===2)rows.push(['Lottery',200])
  if(v[S.DISCOUNT])rows.push(['Promo',-v[S.DISCOUNT]])
  rows.push(['Tax',v[S.TAX]])
  const line=(name,due,y)=>{
    type(c,name,18,y,21,dark,mono,206,'left')
    type(c,money(due),342,y,21,dark,mono,104,'right')
  }
  rows.forEach(([name,due],i)=>line(name,due,160+30*i))
  c.fillStyle=dark;c.fillRect(18,391,324,3)
  type(c,'TOTAL',18,425,29,dark,mono,101,'left')
  type(c,money(v[S.TOTAL]),342,425,36,dark,mono,193,'right')
  line(v[S.TOTAL]?tenderTypes[v[S.METHOD]].toUpperCase():'NO CHARGE',v[S.TENDER],465)
  if(v[S.METHOD]===PAY.cash&&v[S.TOTAL])line('Change',v[S.CHANGE],495)
  if(v[S.LAST_TIP])line('Service tip',v[S.LAST_TIP],525)
  barcode(c,49,553,262,43,'770'+v[S.SERIAL])
  type(c,'SEE YOU TOMORROW',180,619,19,dark,mono)
}
export const cameraNames=['TILL','ENTRY','AISLES','FREEZER']
export function camera(c,store,t,image){
  const {v}=store,slot=v[S.CAMERA],suspect=slot===2&&v[S.PROBLEM]===T.suspect
  const alarm=suspect&&v[S.FLAGGED]===2,ghost=slot===3&&v[S.INCIDENT]===EV.ghost
  const rng=random(383+Math.floor(t*6)),off=v[S.BLACKOUT]
  const accent=alarm||ghost?'#ffb64c':'#79efba'
  c.fillStyle='#051618';c.fillRect(0,0,512,384)
  if(image&&!off) {
    c.save()
    c.translate(0,352);c.scale(1,-1)
    c.filter='grayscale(92%) contrast(126%) brightness(123%)'
    c.drawImage(image,0,0,512,324)
    c.restore()
    c.globalCompositeOperation='multiply'
    c.fillStyle='#91ecdf';c.fillRect(0,0,512,384)
    c.globalCompositeOperation='source-over'
    const shade=c.createRadialGradient(256,192,68,256,192,321)
    shade.addColorStop(0,'#092c2510');shade.addColorStop(.68,'#082d301f');shade.addColorStop(1,'#041421d1')
    c.fillStyle=shade;c.fillRect(0,0,512,384)
  }
  if(!image||ghost)for(let i=0;i<1700;i++) {
    c.fillStyle=i%3?'#b8ebde32':'#14233c28';c.fillRect(rng()*512,rng()*384,rng()*(ghost?12:5),1)
  }
  c.fillStyle='#00000043'
  for(let y=0;y<384;y+=4)c.fillRect(0,y,512,1.35)
  c.fillStyle='#071c1af3';c.fillRect(0,0,512,46);c.fillRect(0,338,512,46)
  dot(c,27,24,8,off?'#7c7661':'#ff413d')
  type(c,'CAM 0'+slot+' / '+cameraNames[slot],48,23,24,mint,mono,298,'left')
  type(c,clock24(v[S.TIME_OF_DAY]),489,23,25,mint,mono,116,'right')
  if(!image)type(c,off?'NO POWER':'TUNING…',256,194,45,mint,mono,384)
  type(c,off?'OFFLINE':ghost?'SIGNAL REPEATING':alarm?'UNPAID ITEM':suspect?'RECEIPT VISIBLE':'LIVE FEED',256,360,32,accent,condensed,460)
}

// This is a fictional game prop. All of the perforations, the stock number
// and the barcode belong to one transaction in one branch.
export function lotteryTicket(c,s,logo){
  const {v}=s
  const id=v[S.SERIAL]*461+v[S.DAY]*3043+v[S.SITE]*6923
  c.fillStyle='#fff2c6';c.fillRect(0,0,336,476)
  c.fillStyle='#136a56';c.fillRect(0,0,336,142)
  c.drawImage(logo,9,19,87,104)
  c.save();c.translate(205,63);c.rotate(-.08)
  type(c,'LUCKY',0,-23,56,milk,slab,199)
  type(c,'LUNG',0,31,61,'#ffca32',slab,189)
  c.restore()
  type(c,'INSTANT WIN   •   $2',168,182,37,'#a02534',condensed,302)
  for(let j=0;j<3;j++){
    const x=64+104*j
    dot(c,x,259,48,'#ce9f32')
    dot(c,x,259,41,'#939599')
    type(c,'?',x,259,58,'#eee9db',display,73)
  }
  type(c,'DO NOT INHALE',168,337,28,dark,mono,252)
  barcode(c,16,365,304,100,String(id).padStart(12,'0'),true)
}
