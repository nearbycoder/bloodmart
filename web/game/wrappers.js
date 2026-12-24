import {printFace} from './print.js'
import {products,departments} from '../content/catalog.mjs'
import {milk,red,dark,yellow,aqua,display,condensed,slab,mono,polygon,dot,type,burst,panel,barcode} from './ink.js'

const flavors=['#ffcd36','#3bc49a','#e22456','#378cee','#ff9251','#fd3459','#634fb9','#90cc21','#ffaa16','#914acf']
const silhouettes={
  bolt:[[1,-.98],[-.42,-.98],[-.92,.25],[-.14,.21],[-.41,1.03],[1,-.3],[.26,-.3]],
  mountain:[[-1,.78],[-.29,-.76],[.06,-.22],[.5,-.88],[1,.78]],
  flame:[[-.05,1],[-.78,.55],[-.89,-.52],[-.44,-.1],[-.24,-.95],[.16,-.37],[.62,-.73],[.84,.47],[.43,.9]],
  plug:[[-.28,1],[-.25,.46],[-.8,.2],[-.8,-.43],[-.52,-.43],[-.52,-.95],[-.25,-.95],[-.25,-.43],[.24,-.43],[.24,-.95],[.5,-.95],[.5,-.43],[.77,-.43],[.77,.2],[.22,.46],[.23,1]]
}
function emblem(c,kind,ink,base,logo){
  c.save();c.scale(67,67);c.lineJoin='round'
  if(kind==='raccoon') {
    for(const s of [-1,1]){
      dot(c,s*.68,-.56,.415,dark)
      dot(c,s*.68,-.56,.265,'#f4886c')
    }
    dot(c,0,0,1.03,dark,.85)
    dot(c,0,.013,.95,milk,.78)
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      polygon(c,[[.04,-.1],[.31,-.36],[1,-.11],[.78,.34],[.25,.28]],dark)
      dot(c,.4,-.04,.117,'#fff')
      dot(c,.4,.015,.059,dark)
      c.restore()
    }
    dot(c,0,.17,.198,dark,.132)
    dot(c,0,.5,.24,dark,.145)
    dot(c,.01,.57,.157,'#ff7f69',.079)
  }else if(kind==='moon'){
    dot(c,0,0,.97,ink);dot(c,.27,-.27,.79,base)
    burst(c,.31,-.2,.53,ink,4,.27)
    burst(c,.77,.27,.24,milk,4,.27)
  }else if(kind==='drop') {
    c.drawImage(logo,-.79,-1.035,1.58,2)
  }else if(kind==='skull'){
    dot(c,0,-.15,.94,ink,.78)
    for(const s of [-1,0,1])panel(c,.3*s-.122,.25,.244,.53,.024,ink)
    for(const s of [-1,1])dot(c,.354*s,-.069,.258,dark)
  }else if(kind==='dog'){
    c.rotate(-.57);panel(c,-1.2,-.55,2.4,1.1,.43,milk,dark,.06)
    panel(c,-1.24,-.27,2.48,.54,.23,'#b73225')
    c.beginPath();for(let i=0;i<=6;i++)c.lineTo(-.85+i*.285,i%2?.113:-.14)
    c.strokeStyle=yellow;c.lineWidth=.13;c.stroke()
  }else if(silhouettes[kind]){
    polygon(c,silhouettes[kind],ink,dark,.064)
    if(kind==='bolt')burst(c,.92,.72,.247,milk,4,.2)
    if(kind==='flame')dot(c,-.12,.48,.26,red,.43)
  }else if(kind==='snow'){
    for(let i=0;i<3;i++){panel(c,-.091,-1,.182,2,.07,ink);c.rotate(Math.PI/3)}
  }else if(kind==='mystery'){
    burst(c,0,0,1.2,ink)
    c.scale(.01,.01);type(c,'?',0,3,143,dark)
  }else{
    burst(c,0,0,1,ink,5,.5)
    dot(c,-.13,-.01,.067,dark,.11);dot(c,.13,-.01,.067,dark,.11)
  }
  c.restore()
}
export function drawWrap(ctx,p,logo,hi=true,privateName='',art=null) {
  const c=ctx
  const {brand,variant,id,graphic,shape,flavor,baseColor:base,ink}=p
  const flat=['carton','tray','bar','box'].includes(shape)
  const squat=['tray','bar'].includes(shape), pouch=shape==='pouch'
  const narrow=['bottle','jug'].includes(shape)
  const accent=variant?flavors[variant]:ink
  const tone=variant?(variant%3===1?'99':'5f'):'00'
  c.save()
  c.fillStyle=base;c.fillRect(0,0,800,448)
  c.fillStyle=accent+tone;c.fillRect(0,0,800,448)
  const gradient=c.createLinearGradient(0,0,0,448)
  gradient.addColorStop(0,base);gradient.addColorStop(.29,base+'1a')
  gradient.addColorStop(.52,'#fffca40b');gradient.addColorStop(.77,'#06051949');gradient.addColorStop(1,base)
  c.fillStyle=gradient;c.fillRect(0,0,800,448)
  if(id%4===0||pouch){
    c.save();c.translate(403,227);c.scale(1.85,1.0)
    c.globalAlpha=.121;burst(c,0,0,331,ink,27,.17);c.restore()
  }else{
    for(let a=-100;a<833;a+=51)polygon(c,[[a,0],[a+16,0],[a+207,448],[a+194,448]],ink+'1d')
  }
  polygon(c,[[0,302],[200,311],[539,263],[800,310],[800,397],[0,407]],base)
  polygon(c,[[0,363],[275,379],[515,322],[800,347],[800,379],[0,428]],accent)
  const high=narrow?147:48
  if(narrow){
    c.fillStyle=ink;c.fillRect(0,0,800,44)
    c.fillStyle='#e6f8ec66';c.fillRect(0,52,800,82)
    c.fillStyle=base;c.fillRect(0,129,800,11)
  }
  if(['can','tube','jar','cup','cone'].includes(shape)){
    const rim=c.createLinearGradient(0,0,800,0)
    ;['#7c8293','#f8f3e8','#76717b','#fffefc','#a0adac','#efdbc0'].forEach((col,i)=>rim.addColorStop(i*.2,col))
    c.fillStyle=rim;c.fillRect(0,0,800,28);c.fillRect(0,423,800,25)
    c.fillStyle=ink;c.fillRect(0,32,800,9);c.fillRect(0,412,800,6)
  }else if(pouch){
    for(let i=0;i<800;i+=12){c.fillStyle='#0c031c4d';c.fillRect(i,0,4,31);c.fillRect(i,409,4,39)}
    c.fillStyle='#fed79181';c.fillRect(0,32,800,3);c.fillRect(0,405,800,3)
  }else if(shape==='carton'){
    c.fillStyle=ink;c.fillRect(0,0,800,26)
  }
  const name=privateName||brand
  const measure=flat?322:pouch?278:241
  if(privateName||!art||p.family>=36){
  c.save()
  c.translate(400,high)
  c.scale(1,(400-high)/353)
  if(squat){
    c.save();c.translate(-88,154);c.scale(.89,1.37);emblem(c,graphic,ink,base,logo);c.restore()
    c.translate(62,20);c.scale(.57,1.36)
  }else{
    c.save();c.translate(0,105)
    c.scale(pouch?1.32:1.08,1.0)
    emblem(c,graphic,ink,base,logo);c.restore()
  }
  c.save();c.translate(0,squat?81:215);c.rotate(-.103)
  c.transform(1,0,-.12,1,0,0)
  const face=graphic==='moon'||graphic==='dog'?'shrikhand':graphic==='bolt'||pouch?display:slab
  const heading=face==='shrikhand'?name:name.toUpperCase()
  type(c,heading,3,6,90,dark,face,measure,'center',dark,16)
  type(c,heading,0,-2,90,ink,face,measure,'center',dark,5)
  c.restore()
  const bandY=squat?178:297
  panel(c,-measure*.484,bandY-26,measure*.968,52,7,milk)
  type(c,flavor.toUpperCase(),0,bandY,37,dark,condensed,measure*.89)
  if(hi&&!squat)type(c,departments[p.dept].toUpperCase()+' • '+p.grams+' G',0,342,15,milk,mono,measure*.814)
  c.restore()
  }else{
    const round=!pouch&&!flat
    if(shape==='carton'){
      c.fillStyle=ink;c.fillRect(26,11,154,59)
      c.fillStyle=base;c.fillRect(27,19,153,41)
      type(c,'OPEN  ▸',106,39,30,ink,display,115)
    }
    const width=pouch?338:flat?346:narrow?275:264
    const top=pouch?47:narrow?134:flat?11:shape==='jar'?74:shape==='cup'?54:36
    const edge=pouch?351:narrow?346:round?393:425,dy=squat?80:42
    const side=400-width*.5
    // Widen the art slightly beneath the side folds so the logo holds up
    // under the foreshortening of a round can or inflated packet.
    c.fillStyle=base;c.fillRect(side-12,top-4,width+24,edge-top+8)
    const strip=shape==='bar'||p.station===6
    if(strip){
      const off=shape==='bar'?12:3
      printFace(c,art,p,side+off,top,width*.355,edge-top,accent)
      c.save();c.translate(side+off+width*.665,170);c.transform(1,0,-.068,1,0,0)
      type(c,brand.toUpperCase(),0,19,142,ink,display,width*.524,'center',dark,12)
      panel(c,-width*.266,130,width*.528,84,8,ink)
      type(c,p.flavor.toUpperCase(),0,174,59,dark,condensed,width*.45)
      c.restore()
    }else if(printFace(c,art,p,side,top,width,edge-top-dy,accent)){
      c.fillStyle=variant?accent:ink
      c.fillRect(side,edge-dy,width,dy)
      const bright=parseInt(c.fillStyle.slice(1,3),16)*.21+parseInt(c.fillStyle.slice(3,5),16)*.72+parseInt(c.fillStyle.slice(5,7),16)*.07
      type(c,flavor.toUpperCase(),400,edge-dy*.5,dy*.737,bright>137?dark:milk,condensed,width*.90)
      if(hi&&!squat&&!narrow&&shape!=='pouch')type(c,p.grams+' G  /  '+departments[p.dept].toUpperCase(),400,edge+10,13,milk,mono,width*.86)
    }
  }
  // A distinct back and a separate side panel remain legible when the item is turned.
  panel(c,31,150,155,240,3,'#fffbdf')
  type(c,'PRODUCT FACTS',108,173,28,dark,display,138)
  c.fillStyle=dark
  for(let i=0;i<7;i++)c.fillRect(42,190+i*10,i%3?131:98,i%2?2:4)
  barcode(c,39,265,140,110,p.barcode,hi)
  if(hi){
    c.fillStyle='#fffbe4';c.fillRect(36,187,145,73)
    type(c,'NET WT.        '+p.grams+'g',109,198,11,dark,mono,132)
    c.fillStyle=dark;c.fillRect(40,206,137,4)
    type(c,'BATCH     '+p.barcode.slice(-6),109,220,12,dark,mono,134)
    c.fillStyle=dark;c.fillRect(40,230,137,1.6)
    type(c,'BELLWETHER, OH',109,244,12,dark,mono,137)
    c.save();c.translate(717,218);c.rotate(-Math.PI/2)
    type(c,name.toUpperCase(),0,-31,54,ink,display,246,'center',dark,3)
    type(c,p.pitch,0,21,23,milk,condensed,242,'center',dark,3)
    type(c,'BLOODMART  /  LOT '+p.barcode.slice(-5),0,46,15,ink,mono,232)
    c.restore()
  }
  if(hi&&['can','tube','jar','cup','jug','cone','bottle'].includes(shape)){
    const plastic=['cup','jar','tube'].includes(shape)
    const cap=c.createLinearGradient(10,0,158,67)
    ;(plastic?['#98887e','#f3e9d4','#fff5e0','#ebddc7','#fffef3']:['#3d4051','#ede7d5','#9299a0','#c7bcaa','#ffe8ca']).forEach((v,i)=>cap.addColorStop(i*.25,v))
    c.fillStyle=cap;c.fillRect(20,12,141,86)
    c.fillStyle='#211829';c.fillRect(165,24,26,62)
    c.fillStyle='#ce1a30';c.fillRect(193,24,35,62)
  }
  if(p.station===6&&hi) {
    ;['#d98633','#faad54','#ac3d1e','#ffcc16'].forEach((color,i)=>{
      c.fillStyle=color;c.fillRect(50+i*31,18,29,69)
    })
  }
  if(p.age){panel(c,514,71,49,44,3,'#ffecd7');type(c,'21+',539,92,25,'#9f101c')}
  c.restore()
}

export function drawCell(c,index,cols,w,h,id,logo,hi,privateName='',art=null) {
  const item=products[id]
  if(!item)return
  c.save();c.translate(index%cols*w,Math.floor(index/cols)*h)
  c.beginPath();c.rect(0,0,w,h);c.clip();c.scale(w/800,h/448)
  drawWrap(c,item,logo,hi,privateName,art);c.restore()
}
