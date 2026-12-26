import {workGlove} from './cloth.js'
import {laneScreens} from './express.js'
import {cardboard,deliveryLabels} from './freight.js'
import {Security} from './security.js'
import {switches,lcd,padHint} from './keycaps.js'
import {S,L,O,I} from './ids.js'
import {products} from '../content/catalog.mjs'
import {labels,locations,decorations} from '../content/world.mjs'
import {loadArt,surface} from './ink.js'
import {clipboard,duties,occasion,polaroids,trinkets} from './keepsakes.js'
import {drawCell} from './wrappers.js'
import {fascia,stamps} from './signage.js'
import {falloff,glazing,material,skyline} from './surfaces.js'
import {pointOfSale,talk,idCard,printReceipt,lotteryTicket} from './screens.js'
import {details,reflectedFacade,brickwork,sidewalk,channelLetters,pumpMeters,pegboard,tagSheet,kraft,grilled,sevenSegment} from './details.js'
import {chatter} from './guide.js'
import {verdict,lesson,drawVerdict,drawLesson,placeSigns} from './coach.js'

export async function makeTextures(renderer,store){
  const [logo,ads,regulars]=await Promise.all([loadArt('drop.svg'),loadArt('ads.webp'),loadArt('regulars.webp'),
    ...['16px anton','16px archivo-black','800 16px barlow-condensed','600 16px ibm-plex-mono','16px shrikhand','700 16px barlow'].map(font=>document.fonts.load(font))])
  const art=await Promise.all([0,1,2,3].map(i=>loadArt('labels-'+i+'.webp')))
  const set=(id,source)=>renderer.setTexture(id,source)
  const low=navigator.deviceMemory<=4||navigator.hardwareConcurrency<5
  // Big enough to read a flavour from an arm's length, small enough to fit 4096.
  const W=low?96:200,H=low?80:176
  const shelves=surface(W*20,H*18),groceries=surface(800*4,448*2)
  const paint=(id,name)=>drawCell(shelves,id,20,W,H,id,logo,false,name,art)
  for(const p of products)paint(p.id,'')
  set(2,shelves.canvas)
  set(4,fascia(logo))
  set(5,stamps(logo))
  set(6,ads)
  set(21,details(logo))
  set(23,brickwork())
  const letters=channelLetters(logo)
  set(24,letters)
  set(25,sidewalk())
  set(28,pegboard())
  set(29,kraft(logo))
  set(30,switches())
  set(33,grilled())
  set(34,sevenSegment())
  set(35,cardboard())
  set(38,workGlove(logo))
  const ruckus=surface(640,360)
  drawCell(ruckus,0,1,640,360,10,logo,true,'',art)
  set(39,ruckus.canvas)
  set(41,placeSigns())
  set(44,trinkets())
  set(45,polaroids(regulars))
  const board=surface(768,416)
  let listed=''
  const answers=surface(1024,320),tutor=surface(1120,600)
  let asked='',taught='',handed=null
  drawLesson(tutor,{tag:'',title:'',body:'',stage:-1},logo)
  set(42,tutor.canvas)
  const devices=surface(352,544),ticket=surface(336,476)
  let deviceState=null
  set(7,falloff())
  set(8,glazing())
  for(let i=9;i<=12;i++)set(i,material(i))
  const pos=surface(768,576),dialogue=surface(1120,300),menu=surface(1024,824)
  const live=surface(512,384),card=surface(608,368),tape=surface(360,648)
  const security=new Security(store,renderer,live)
  const redraw=(index,fn,c,s,arg=logo)=>{fn(c,s,arg);set(index,c.canvas)}
  const ids=Array(8).fill(-2)
  let last=-1,motion=-1,weather=-1,clock=-1,person=-1,tid=-1,text=null,serial=-1,priv=-1,name=''
  let shipment=null,lanes=null
  const costs=new Int32Array(products.length*2)
  let pricePlace=-1,rival=-1,meter=null,exterior=-1,layout=-1,epoch=-1,notice='',warn=false,caption=''
  const api={
    logo,menu,live,pos,art,card,tape,security,
    notice(message,alert=false,line=''){notice=message;warn=alert;caption=line;last=-1},
    updateMenu:()=>set(15,menu.canvas),
    update(s,t){
      s.view()
      const hint=lesson(s),words42=hint?JSON.stringify(hint):''
      if(hint&&words42!==taught){taught=words42;drawLesson(tutor,hint,logo);set(42,tutor.canvas)}
      if(handed!==s.hands){handed=s.hands;last=-1}
      if(s.epoch!==epoch){last=-1;epoch=s.epoch;tid=serial=-1}
      const plan=((s.v[S.SITE]*4+s.local(L.FLOOR))*2+s.v[S.LEFT])*16+(s.local(L.UPGRADES)&15)
      if(plan!==layout){s.bake(renderer);layout=plan}
      const {v}=s // baking may have grown the Wasm heap
      if(last===s.rev&&motion===s.flights)return
      last=s.rev;motion=s.flights
      const time=v[S.TIME_OF_DAY],minute=time<270?0:time<370?1:time<1060?2:time<1230?3:0
      const city=v[S.SITE]*4+minute
      const street=(city*16+s.local(L.DECOR))*2+Number(s.has(1))
      if(weather!==v[S.WEATHER]||exterior!==street){
        const site=locations[v[S.SITE]],decor=s.local(L.DECOR)
        const tint=decor?decorations[decor][2]:site.color
        if(street!==exterior)set(22,reflectedFacade(letters,site,tint))
        renderer.setNeighborhood(-site.plan[0]/2-Number(s.has(1)),site.plan[1],[.06,.77,1][v[S.WEATHER]],minute===2?1:minute===0?0:.39,parseInt(tint.slice(1),16),site.id)
        exterior=street
      }
      if(weather!==v[S.WEATHER]||clock!==city){
        weather=v[S.WEATHER];clock=city
        set(19,skyline(v[S.SITE],time,weather))
      }
      const pad=padHint(s)
      const dev=[pad,v[S.PHASE],v[S.PAID],v[S.TOTAL],v[S.CHANGE],v[S.GIVEN],v[S.BLACKOUT],v[S.OUTAGE],v[S.PUMP],v[S.PRICE_LOCK],v[S.FUEL],v[S.LOTTO],v[S.VIEW_ID],v[S.VERIFIED],v[S.LOOKUP],v[S.CODE],s.local(L.PUMPS),s.local(L.PRICE_GAS)]
      if(!deviceState||dev.some((t,i)=>t!==deviceState[i])){
        deviceState=dev
        redraw(31,lcd,devices,s,pad)
      }
      if(s.local(L.PUMPS)>0) {
        const meters=[s.local(L.PRICE_GAS),v[S.PUMP],v[S.GALLONS],v[S.FUEL],v[S.PRICE_LOCK],v[S.BLACKOUT]]
        if(!meter||meters.some((item,index)=>item!==meter[index])) {
          meter=meters
          set(26,pumpMeters(...meter))
        }
      }
      let touched=false
      const sku=s.local(L.LABEL)-1,brand=labels[s.local(L.LABEL_NAME)]
      const changed=priv!==sku||sku>=0&&brand!==name
      let priced=changed||pricePlace!==v[S.SITE]||rival!==v[S.RIVAL]
      const offset=s.base
      for(let i=0;i<products.length;i++){
        if(costs[i]!==v[offset+I.PRICE+i]||costs[i+products.length]!==v[offset+I.PROMO+i]){priced=true;break}
      }
      if(priced){
        costs.set(v.subarray(offset+I.PRICE,offset+I.PRICE+products.length))
        costs.set(v.subarray(offset+I.PROMO,offset+I.PROMO+products.length),products.length)
        pricePlace=v[S.SITE];rival=v[S.RIVAL]
        set(27,tagSheet(products,s,{local:I,brandId:sku,brand,rival}))
      }
      if(changed){
        if(priv>=0)paint(priv,'')
        priv=sku;name=brand
        if(priv>=0)paint(priv,name)
        set(2,shelves.canvas)
        ids.fill(-2)
      }
      const bins=s.cases()
      const crates=[v[S.SITE],v[S.DAY],v[S.STOCK_TASK],v[S.SELECTED],v[S.BOX_ID],v[S.BOX_QTY],sku,name]
      for(const id of bins)if(id>=0)crates.push(id,s.local(I.BACK,id),s.local(I.EXPIRES,id))
      if(!shipment||shipment.length!==crates.length||crates.some((value,i)=>value!==shipment[i])){
        shipment=crates
        set(36,deliveryLabels(s,bins,logo))
      }
      const liveState=[v[S.LANE],v[S.LANE_PRICE],v[S.LANE_STAGE],v[S.LANE_SALES],v[S.DRIVE],v[S.DRIVE_PRICE],
        v[S.WINDOW_SALES],v[S.WINDOW_STAGE],s.local(L.UPGRADES),sku,name,v[S.SITE],v[S.PHASE],v[S.BLACKOUT],v[S.OUTAGE],
        Math.max(0,Math.ceil((v[S.READY_TIME]-v[S.ELAPSED])/10)),Math.max(0,Math.ceil((v[S.WINDOW_TIME]-v[S.ELAPSED])/10))]
      if(!lanes||liveState.some((value,i)=>value!==lanes[i])){
        lanes=liveState
        set(37,laneScreens(s,logo))
      }
      for(let i=0;i<8;i++){
        const id=i===7?v[S.DRIVE]-1:i===6?v[S.LANE]-1:i===5?v[S.SAMPLE]-1:i===4?v[S.BOX_ID]:v[O.SKU+i]
        if(id!==ids[i]) {
          drawCell(groceries,i,4,800,448,id,logo,true,id===priv?name:'',art)
          ids[i]=id;touched=true
        }
      }
      if(touched)set(3,groceries.canvas)
      const question=verdict(s),posed=JSON.stringify(question)+v[S.LEFT]
      if(posed!==asked){asked=posed;drawVerdict(answers,s,question);set(40,answers.canvas)}
      const plan43=JSON.stringify([duties(s),occasion(s).name,v[S.DAY]])
      if(plan43!==listed){listed=plan43;redraw(43,clipboard,board,s)}
      pointOfSale(pos,s,logo,notice,warn,caption)
      set(13,pos.canvas)
      const words=chatter(s)
      if(words!==text||person!==v[S.SHOPPER]){
        text=words;person=v[S.SHOPPER];redraw(14,talk,dialogue,s)
      }
      const number=v[S.SERIAL]*100+v[S.SHOPPER]
      if(tid!==number){tid=number;redraw(17,idCard,card,s);redraw(32,lotteryTicket,ticket,s)}
      const printed=v[S.RECEIPT]===1&&v[S.PAID]?number:-2
      if(serial!==printed){
        serial=printed
        redraw(18,printReceipt,tape,s)
      }
    }
  }
  api.update(store,0)
  return api
}
