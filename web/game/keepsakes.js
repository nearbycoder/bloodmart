// The printed side of the clerk's own things: the clipboard, the radio's face,
// the tip jar's label. The same words are read out in the shift report.
import {S,M,PH} from './ids.js'
import {goals as kinds} from '../content/rules.mjs'
import {nights,modes} from '../content/world.mjs'
import {people} from '../content/people.mjs'
import {stations} from './synth.js'
import {money,milk,red,dark,yellow,condensed,slab,display,type,panel,dot,polygon,grid,burst} from './ink.js'

const briefs={line:'Everyone served',brisk:'Quick service',streak:'Perfect run',tips:'Tip jar',scans:'Items scanned',stock:'Shelved',tidy:'Cleaned up'}
const asks={
  line:n=>'Serve all '+n+' with no walkouts',
  brisk:n=>'Serve '+n+' with time to spare',
  streak:n=>n+' perfect orders in a row',
  tips:n=>'Fill the tip jar to '+money(n),
  scans:n=>'Ring up '+n+' items',
  stock:n=>'Put '+n+' units on the shelves',
  tidy:n=>n===1?'Mop a spill or empty the bin':'Mop up or empty the bin, '+n+' times'
}
// Every row as data, so the report, the clipboard and the tests agree.
export function duties(s){
  return s.goals().map(({kind,target,value})=>{
    const key=kinds[kind],cash=key==='tips',shown=Math.min(value,target)
    const missed=key==='line'&&s.v[S.ARRIVALS]-value>Number(s.v[S.PHASE]===PH.open)
    return {key,brief:briefs[key],text:asks[key](target),target,value,done:value>=target,count:missed?'Missed':cash?money(value):shown+' / '+target}
  })
}
export function occasion(s){
  const {v}=s,night=nights[v[S.TONIGHT]]
  if(night?.id)return night
  if(v[S.MODE]===M.training)return {name:'Training shift',detail:'Follow the card. Nobody is in a hurry.'}
  if(v[S.MODE]===M.career&&v[S.DAY]===1)return {name:'First night',detail:'Learn the counter. Make some friends.'}
  return {name:modes[v[S.MODE]].name,detail:modes[v[S.MODE]].tag}
}
export function clipboard(c,s){
  const W=768,H=416,list=duties(s),what=occasion(s)
  c.fillStyle='#fbf3dc';c.fillRect(0,0,W,H)
  c.fillStyle='#b9d4dd';for(let y=151;y<H;y+=86)c.fillRect(0,y,W,3)
  c.fillStyle=red;c.fillRect(0,0,W,96)
  type(c,what.name.toUpperCase(),28,52,72,milk,condensed,500,'left')
  type(c,'NIGHT '+s.v[S.DAY],W-26,52,54,yellow,condensed,200,'right')
  type(c,what.detail,28,125,36,'#54435a','barlow',W-56,'left')
  if(!list.length){
    const tips=s.v[S.MODE]===M.stock?['Follow the green box.','Read the label, find the shelf.']:['Take all the time you like.','There is no score tonight.']
    tips.forEach((line,i)=>type(c,line,34,222+i*82,52,dark,condensed,W-68,'left'))
    return
  }
  list.forEach((goal,i)=>{
    const y=196+i*86
    panel(c,26,y-27,54,54,8,goal.done?'#12915c':'#fffaf0',goal.done?'#0c6b43':'#7a6a70',5)
    if(goal.done){c.beginPath();c.moveTo(37,y);c.lineTo(49,y+13);c.lineTo(70,y-15);c.lineWidth=10;c.lineCap=c.lineJoin='round';c.strokeStyle='#fff';c.stroke()}
    type(c,goal.text,98,y+2,48,goal.done?'#0c6b43':dark,condensed,468,'left')
    type(c,goal.count,W-26,y+2,52,goal.done?'#12915c':'#b1152c',condensed,176,'right')
  })
}
// Instant photographs with the name in the margin. The last cell is the blank
// that waits on the board.
export function polaroids(photos){
  return grid(5,5,206,236,25,(c,i)=>{
    c.fillStyle=i===24?'#a9784a':'#fbf6ea';c.fillRect(0,0,206,236)
    if(i===24){
      panel(c,9,9,188,218,6,'#ffffff16','#fdf0cf88',3)
      type(c,'?',103,118,104,'#fdf0cf77',display)
      return
    }
    c.drawImage(photos,i%6*192,Math.floor(i/6)*192,192,192,12,12,182,182)
    c.strokeStyle='#0003';c.lineWidth=2;c.strokeRect(12,12,182,182)
    type(c,people[i].name,103,215,26,'#33293a','shrikhand',184)
  }).canvas
}
export function trinkets(){
  return grid(4,2,256,128,8,(c,i,w,h)=>{
    if(i<4){
      const {name,band,style}=stations[i],off=i===3
      c.fillStyle=off?'#231c22':'#2b1406';c.fillRect(0,0,w,h)
      if(!off){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffb347');g.addColorStop(1,'#ff7a2a');c.fillStyle=g;c.fillRect(4,4,w-8,h-8)}
      const ink=off?'#5c4a50':'#3a1405'
      for(let j=0;j<=20;j++){c.fillStyle=ink;c.fillRect(20+j*10.8,98,2,j%5?9:17)}
      if(!off){c.fillStyle='#c4102b';c.fillRect(20+(Number(band)-86)*10.6,82,4,40)}
      type(c,name,w/2,38,42,ink,condensed,w-22)
      if(style)type(c,band+'  '+style,w/2,71,24,ink,'barlow',w-24)
    }
    if(i===4){
      c.fillStyle='#fdf0cf';c.fillRect(0,0,w,h);panel(c,7,7,w-14,h-14,14,'',red,7)
      c.save();c.translate(w/2,h/2);c.rotate(-.05);type(c,'TIPS',-6,4,98,red,display,190);c.restore()
      dot(c,215,31,12,yellow);type(c,'¢',215,32,19,dark,slab)
    }
    if(i===5){
      c.fillStyle='#e9d6ae';c.fillRect(0,0,w,h)
      for(let y=0;y<11;y++)for(let x=0;x<21;x++)dot(c,14+x*11.4,10+y*10.8,5.2,'#3a2620',4.6)
    }
    if(i===6){
      c.fillStyle='#7d1323';c.fillRect(0,0,w,h);panel(c,6,6,w-12,h-12,10,'',yellow,5)
      type(c,'OUR',w/2,37,34,yellow,condensed);type(c,'REGULARS',w/2,83,62,milk,display,w-32)
    }
    if(i===7){c.fillStyle='#fdf0cf';c.fillRect(0,0,w,h);burst(c,w/2,h/2,55,yellow,11,.7);polygon(c,[[120,40],[136,40],[132,90],[124,90]],red)}
  }).canvas
}
