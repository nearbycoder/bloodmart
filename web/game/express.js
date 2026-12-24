// The same data drives the in-world screens and the accessible shift book.
import {A,S,PH,M} from './ids.js'
import {products} from '../content/catalog.mjs'
import {brand} from './guide.js'
import {grid,display,slab,mono,condensed,panel,type,money,dot,milk,yellow,aqua,dark} from './ink.js'

export function lane(s,drive=false) {
  const {v}=s,sku=v[drive?S.DRIVE:S.LANE]-1,p=products[sku]
  const installed=s.has(drive?4:5),live=v[S.PHASE]===PH.open&&v[S.MODE]!==M.stock
  const amount=v[drive?S.DRIVE_PRICE:S.LANE_PRICE]
  const total=amount+Math.floor((amount*625+5000)/10000)
  const n=v[drive?S.WINDOW_SALES:S.LANE_SALES],stage=v[drive?S.WINDOW_STAGE:S.LANE_STAGE]
  const delay=Math.max(0,Math.ceil((v[drive?S.WINDOW_TIME:S.READY_TIME]-v[S.ELAPSED])/10))
  const ok=!!p&&installed&&live&&!v[S.BLACKOUT]&&!v[S.OUTAGE]&&!delay
  const state=!installed?'Upgrade required':!live?(v[S.PHASE]===PH.receipt?'Finish receipt':'Lane closed'):v[S.BLACKOUT]?'No power':v[S.OUTAGE]?'Connection lost':
    !p?'Restock shelves':delay?'New order in '+delay+'s':stage===1?drive?'Handoff ready':'Weight verified':drive?'Order waiting':'Basket ready'
  const action=ok?(stage===1?(drive?'Hand over bag':'Accept card'):(drive?'Bag order':'Scan item')):null
  return {state,installed,action,sku,p,stage,delay,total,n,cmd:ok?[drive?A.serve:A.kiosk]:null,
    name:!p?'No orders':brand(s,sku),flavor:p?.flavor||'',lane:drive?'Drive-through':'Self-checkout'}
}

export function laneScreens(s,logo) {
  return grid(1,2,640,480,2,(c,i,w,h)=>{
    const d=lane(s,!!i)
    c.fillStyle='#122530';c.fillRect(0,0,w,h)
    if(s.v[S.BLACKOUT])return
    c.fillStyle=i?'#116c6b':'#ae142c';c.fillRect(0,0,w,86)
    c.drawImage(logo,20,4,72,78)
    type(c,d.lane.toUpperCase(),109,43,42,milk,slab,388,'left')
    type(c,i?'D/T':'02',582,42,53,yellow,display,74)
    type(c,d.state.toUpperCase(),36,131,35,d.delay||!d.installed?yellow:aqua,mono,489,'left')
    for(let k=0;k<3;k++)dot(c,537+29*k,131,9,d.installed&&d.p&&d.stage>=k?aqua:'#3d535a')
    if(d.p){
      type(c,d.name,33,212,61,milk,display,354,'left')
      type(c,d.flavor,33,273,36,'#97b9c0',condensed,327,'left')
      type(c,money(d.total),609,211,70,yellow,slab,211,'right')
      type(c,'TAX INCL.',603,273,25,'#98b6be',mono,193,'right')
    }else{
      type(c,d.installed?'CHECK THE AISLES':'LANE OFFLINE',320,215,65,milk,display,484)
      type(c,d.installed?'The snacks have left the building.':'See the shift book for upgrades.',320,283,30,'#9bb9c4',mono,505)
    }
    panel(c,28,325,584,96,12,d.action?yellow:d.delay?'#126451':'#435960')
    type(c,(d.action|| (d.delay?'Thank you!':'Shift book')).toUpperCase(),320,374,47,d.action?dark:milk,slab,521)
    type(c,'BLOODMART    •    '+d.n+' SOLD THIS SHIFT',320,451,20,'#89b4c0',mono,549)
    c.fillStyle='#0a112316'
    for(let h=0;h<480;h+=5)c.fillRect(0,h,640,1.4)
  }).canvas
}
