import {keyboard,keypad,forecourt,operatorKeys} from '../content/caps.mjs'
import {HIT,S,L,O,A,PH,PAY} from './ids.js'
import {display,condensed,mono,panel,dot,grid,money,type,red,yellow,milk} from './ink.js'

export function keyLabel(s,key,option){
  if(!option)return ''
  const n=option-1
  if(key===HIT.keyboard)return keyboard[n]
  if(key===HIT.fuel)return n<6?'Pump '+option:forecourt[n]
  if(key===HIT.card){
    if(n===11)return 'Enter shelf code'
    if(n===3)return 'Cancel lookup'
    if(n===7)return 'Delete digit'
    if(n===15||n===14)return s.v[S.LOOKUP]?'Find product':'Tap card'
    return keypad[n]
  }
  return ''
}
export function keyAction(s,key,option,task){
  const {v}=s
  const n=option-1
  const sale=['ui','sale'],fuel=['ui','fuel']
  if(key===HIT.keyboard&&option){
    const amount=[0,1,2,3,0,4,5,6,7]
    if(n>=5&&n<=13&&n!==9)return [A.denom,amount[n-5]]
    return [
      [A.id],['ui','lottery'],fuel,['ui','kitchen'],['ui','home'],
      null,null,null,null,task.kind==='coins'?[A.pennies,50]:[A.cash],
      null,null,null,null,[A.tap],
      [A.clear],['ui','change'],[A.give],[A.print],sale
    ][n]
  }
  if(key===HIT.fuel&&option){
    if(n<6)return pendingFuel(s)?[A.pump,option]:fuel
    return n===7||!s.local(L.PUMPS)?fuel:[A.fuelprice,s.local(L.PRICE_GAS)+(n===6?-5:5)]
  }
  if(key===HIT.card&&option) {
    if(n===11)return [A.lookup,10]
    if(n===3)return [A.lookup,11]
    if(n===7)return [A.lookup,12]
    if(n===12)return v[S.LOOKUP]?[A.lookup,10]:['ui','stock']
    if(n===15||n===14)return v[S.LOOKUP]?[A.lookup,13]:[A.tap]
    return [A.lookup,Number(keypad[n])]
  }
  return null
}

export function pendingFuel({v}){
  return v[S.PHASE]===PH.open&&v[S.PUMP]>0&&!v[S.PRICE_LOCK]
}

export function switches(){
  return grid(5,9,112,78,45,(c,i,w,h)=>{
    const label=operatorKeys[i],light=i<15&&![4,9,14].includes(i)
    const fill=light?'#eee4d2':i===23||i===15||i===42?'#dc3541':i===27||i===16||i===4?'#f5bd47':
      [9,17,19,35,44].includes(i)?'#158970':[41,40,39,38,37,36,43].includes(i)?'#993143':'#3d3d47'
    c.fillStyle=fill;c.fillRect(0,0,w,h)
    const sheen=c.createLinearGradient(0,0,0,h)
    sheen.addColorStop(0,'#ffffff42');sheen.addColorStop(.4,'#ffffff05');sheen.addColorStop(1,'#25102040')
    c.fillStyle=sheen;c.fillRect(0,0,w,h)
    const color=light||fill==='#f5bd47'?'#332534':'#fff1ce'
    type(c,label,56,39,label.length<=2?53:40,color,label.length>2?condensed:mono,94)
  }).canvas
}

// The display follows the cart even if the coach is handling an incident.
export function padHint({v}){
  if(v[S.LOOKUP])return (v[S.LOOKUP]===1?'':String(v[S.CODE]).padStart(v[S.LOOKUP]-1,'0')).padEnd(4,'_')
  if(v[S.PAID]&&v[S.PHASE]===PH.receipt)return 'THANK YOU'
  if(v[S.OUTAGE])return 'CASH ONLY'
  if(v[S.PHASE]!==PH.open||!v[S.LINES])return 'WELCOME'
  if(v[S.RESTRICTED]&&!v[S.VERIFIED])return 'CHECK ID'
  if(pendingFuel({v}))return 'PUMP '+v[S.PUMP]
  if(v[S.LOTTO]===1)return 'TICKET'
  let items=0,scans=0,bags=0
  for(let i=0;i<v[S.LINES];i++)if(v[O.AMOUNT+i]){
    items++
    scans+=v[O.SCANNED+i]
    bags+=v[O.BAGGED+i]
  }
  if(scans<items)return 'SCAN '+scans+'/'+items
  if(bags<items)return 'BAG '+bags+'/'+items
  if(!v[S.TOTAL])return 'NO CHARGE'
  if(v[S.ACCEPTED])return 'CHANGE'
  return v[S.METHOD]===PAY.card?'TAP CARD':v[S.METHOD]===PAY.coins?'PENNIES':'CASH DUE'
}

export function lcd(c,store,hint=padHint(store)){
  const {v}=store
  const busy=v[S.PHASE]===PH.open,approved=v[S.PAID]&&v[S.PHASE]===PH.receipt
  const has=store.local(L.PUMPS)>0,request=has&&busy&&v[S.PUMP]>0
  const amount=money(v[S.ACCEPTED]&&!approved?v[S.CHANGE]-v[S.GIVEN]:v[S.TOTAL])
  const title=v[S.LOOKUP]?'SHELF CODE':approved?'APPROVED':v[S.OUTAGE]?'OFFLINE':busy&&v[S.LINES]?amount:'READY'
  const data=[
    [title,hint,approved?'#88efb6':'#b8dcc0'],
    [request?'PUMP '+v[S.PUMP]:has?'REGULAR':'FUEL',request?v[S.PRICE_LOCK]?'AUTHORIZED':money(v[S.FUEL]):has?money(store.local(L.PRICE_GAS))+' / GAL':'NO PUMPS','#f6c969'],
    [v[S.LOTTO]===2?'PRINTED':'JACKPOT',v[S.LOTTO]?'$2.00':'$20,000','#7df1bd'],
    [v[S.VIEW_ID]?'CHECK ID':v[S.VERIFIED]===1?'ID VALID':'SHOW ID',v[S.VERIFIED]===2?'REFUSED':'21+ ONLY','#dcdfb7']
  ]
  data.forEach(([a,b,bg],i)=>{
    const y=i*136
    c.fillStyle=v[S.BLACKOUT]?'#222531':bg;c.fillRect(0,y,352,136)
    if(v[S.BLACKOUT])return
    type(c,a,176,y+39,59,'#1c3236',mono,311)
    type(c,b,176,y+100,53,'#1c3236',mono,313)
    for(let row=4;row<136;row+=5){
      c.fillStyle='#04081812';c.fillRect(0,y+row,352,2)
    }
  })
}
