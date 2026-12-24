import {S,I,L} from './ids.js'
import {products,stations} from '../content/catalog.mjs'
import {labels} from '../content/world.mjs'
import {surface,grid,dot,polygon,panel,type,milk,yellow,red,dark,slab,display,mono,condensed,barcode,random} from './ink.js'

export function cardboard(){
  const c=surface(512),rng=random(722)
  const g=c.createLinearGradient(0,0,489,512)
  for(const [t,color] of [[0,'#cf9c60'],[.036,'#e2b07a'],[.35,'#dca873'],[.73,'#d5a775'],[.976,'#c59260'],[1,'#a2734e']])g.addColorStop(t,color)
  c.fillStyle=g;c.fillRect(0,0,512,512)
  for(let i=0;i<512;i+=6){
    c.fillStyle='#51390e0b';c.fillRect(i,0,.97,512)
    c.fillStyle='#fff6e709';c.fillRect(i+1.2,0,.94,512)
  }
  for(let i=0;i<3800;i++){
    c.fillStyle=i%2?'#8b552622':'#fffde129'
    c.fillRect(rng()*512,rng()*512,rng()*8,.48+rng()*1.47)
  }
  c.fillStyle='#cf9953de';c.fillRect(207,0,97,127);c.fillRect(207,416,97,116)
  c.fillStyle='#ffd98285';c.fillRect(207,0,3,127);c.fillRect(207,416,3,116)
  c.fillStyle='#532d1d68';c.fillRect(255,0,2,26)
  for(let i=0;i<83;i++){
    const x=i%2?rng()*30:495+rng()*17,y=rng()*512
    polygon(c,[[x-4,y],[x+4,y],[x+9,y+17]],'#65341824')
  }
  for(const x of [413,457]){
    polygon(c,[[x-11,133],[x-11,74],[x-22,74],[x,33],[x+22,74],[x+11,74],[x+11,133]],'#452d22')
  }
  c.fillStyle='#48301e';c.fillRect(388,141,98,7)
  type(c,'UP',435,175,31,'#48301e',slab,93)
  for(const x of [4,510]){
    c.fillStyle='#753e1e68';c.fillRect(x,0,3,512)
    c.fillStyle='#62361441';c.fillRect(0,x,512,4)
  }
  return c.canvas
}

export function deliveryLabels(s,slots,logo){
  return grid(4,5,320,174,20,(c,i,w,h)=>{
    const id=i===18?s.v[S.BOX_ID]:slots[i]
    const p=products[id],valid=s.fresh(id)
    c.fillStyle='#fbf5de';c.fillRect(0,0,w,h)
    if(!p){
      c.drawImage(logo,19,22,102,120)
      type(c,'RECEIVING',218,54,45,dark,display,173)
      type(c,'OPEN HERE',218,109,27,'#b2232a',slab,171)
      type(c,'BLM • WH 04',217,141,18,dark,mono,173)
      return
    }
    const n=s.local(I.BACK,id),until=s.local(I.EXPIRES,id)
    const brand=s.local(L.LABEL)===id+1?labels[s.local(L.LABEL_NAME)]:p.brand
    const task=id===s.v[S.STOCK_TASK]||id===s.v[S.SELECTED]
    c.fillStyle=valid?p.baseColor:'#ac1427';c.fillRect(5,5,w-10,49)
    type(c,brand.toUpperCase(),112,28,38,p.ink,display,198)
    type(c,String(id+1).padStart(4,'0'),264,28,30,milk,mono,84)
    type(c,p.flavor,14,76,27,dark,condensed,186,'left')
    type(c,stations[Math.min(p.station,3)===3?0:p.station].toUpperCase(),14,107,17,'#63432a',slab,179,'left')
    type(c,valid?'USE BY SHIFT '+until:'EXPIRED',14,144,20,valid?dark:'#af1623',mono,176,'left')
    c.fillStyle=task?'#14473a':dark;c.fillRect(215,60,95,59)
    type(c,n+' PC',262,89,34,task?'#aeffe9':milk,display,78)
    barcode(c,215,123,98,39,p.barcode)
    if(task){
      c.strokeStyle='#00bd89';c.lineWidth=5;c.strokeRect(4,4,312,166)
    }
  }).canvas
}

export function receivingSigns(c,i){
  if(i<24||i>27)return
  if(i===24) {
    c.fillStyle='#12242a';c.fillRect(0,0,384,202)
    panel(c,7,7,370,188,12,'','#93dcaa',3)
    type(c,'STORAGE',192,59,72,'#9afaaf',display,337)
    type(c,'PICK A CASE TO UNPACK',192,120,29,milk,mono,344)
    type(c,'RACK 01   •   UP TO 18 LOTS',192,165,21,'#61e6aa',mono,347)
  }else if(i===25||i===26){
    c.fillStyle='#d5af56';c.fillRect(0,0,384,202)
    panel(c,8,9,367,184,19,'#ffda72',dark,8)
    type(c,i===25?'‹  PREV':'NEXT  ›',192,101,129,dark,condensed,298)
  }else{
    c.fillStyle='#fff2d5';c.fillRect(0,0,384,202)
    c.fillStyle='#96222b';c.fillRect(0,0,384,58)
    type(c,'RECEIVING',192,30,42,milk,slab,327)
    type(c,'1. CHECK THE DATE',24,88,27,dark,mono,332,'left')
    type(c,'2. COUNT THE GOODS',24,126,27,dark,mono,332,'left')
    type(c,'3. IGNORE THE TICKING',24,164,27,dark,mono,332,'left')
    for(const x of [11,373])dot(c,x,10,5,'#b49779')
  }
}
