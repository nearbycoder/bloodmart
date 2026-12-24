import {signs,decals} from '../content/signs.mjs'
import {milk,red,dark,yellow,aqua,display,condensed,slab,mono,polygon,dot,type,burst,panel,barcode,grid} from './ink.js'
const blue='#006d99',pine='#07635e'
export function fascia(logo){
  return grid(4,16,384,104,signs.length,(c,i,w,h)=>{
    const s=signs[i]
    const isBrand=i===0||i===56, price=i>=32&&i<=39&&i!==34
    const ocean=[2,3,6,10,11,16,25,38,44,49,58,59].includes(i)
    const green=[5,17,21,24,27,29,42,47,52,53,55].includes(i)
    const banner=[1,20,23,28,31,45,51,54,61,63].includes(i)
    let bg=price?yellow:isBrand?'#d41129':ocean?blue:green?pine:banner?dark:'#d51d2d'
    let fg=price?'#531a1d':milk
    let trim=price?'#b3172d':ocean||green?'#7ff6e5':yellow
    if(i===18||i===19){
      c.fillStyle='#1d1830';c.fillRect(0,0,w,h)
      const color=i===18?'#ff334b':'#61ddfa'
      c.shadowBlur=9;c.shadowColor=color
      panel(c,12,8,w-24,h-16,37,'',color,4)
      c.transform(1,0,-.162,1,9,0)
      type(c,s,192,54,76,milk,display,257,'center',color,5)
      return
    }
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    const glow=c.createLinearGradient(0,0,0,h)
    glow.addColorStop(0,'#fffacf19');glow.addColorStop(.38,'#fffacf03');glow.addColorStop(1,'#16091527')
    c.fillStyle=glow;c.fillRect(0,0,w,h)
    for(const y of [5,95]){
      c.fillStyle=trim;c.fillRect(0,y,w,4)
    }
    let offset=0
    if(isBrand) {
      c.drawImage(logo,11,11,65,80)
      offset=31
    } else if(price){
      burst(c,37,51,29,'#b71321',9,.75)
      type(c,'!',37,53,36,milk)
    }else if(s.length<=9){
      for(const sign of [-1,1]) {
        c.fillStyle=trim
        for(let j=-1;j<=1;j++)c.fillRect(sign===-1?10:335,48+j*10,38,4)
      }
    }
    c.save();c.translate(w/2+offset+(price?22:0),h/2)
    if(isBrand||price||i===9||i===12)c.transform(1,0,-.181,1,0,0)
    const font=isBrand?slab:i===9?'shrikhand':display
    const text=i===9?'Drip Shift':s
    const max=isBrand?292:price?277:s.length<=9?263:351
    type(c,text,2,5,79,'#190d2779',font,max)
    type(c,text,0,1,79,fg,font,max)
    c.restore()
  }).canvas
}
function keypad(c,x,y,w,h,n,m,colors='') {
  const a=w/n,b=h/m
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const col=i===n-1?[red,yellow,'#179166','#398c71'][j]||blue:colors==='dark'?'#37394a':j===0?'#958171':'#eee4c7'
    panel(c,x+i*a,y+b*j,a-3,b-3,4,dark)
    panel(c,x+i*a+1,y+b*j,a-5,b-6,4,col)
    let key=String((j*(n-1)+i+1)%10)
    if(j===3&&i!==1)key='·'
    if(i===n-1)key=['×','–','+','OK'][j]||'='
    type(c,key,x+(i+.47)*a,y+(j+.426)*b,b*.51,colors==='dark'||i===n-1?milk:dark,mono,a*.74)
  }
}
export function stamps(logo){
  return grid(4,8,256,256,decals.length,(c,i)=>{
    const s=decals[i]
    c.fillStyle=[dark,pine,blue,red][i%4];c.fillRect(0,0,256,256)
    if(i===0){
      c.fillStyle='#f7cf8d';c.fillRect(0,0,256,256)
      dot(c,128,127,112,'#fde9bc')
      c.drawImage(logo,51,12,153,185)
      c.transform(1,0,-.17,1,33,0)
      type(c,'BLOODMART',128,211,37,red,slab,238,'center',milk,6)
    }else if(i===3){
      const g=c.createRadialGradient(128,128,3,128,128,188)
      g.addColorStop(0,'#ae092b');g.addColorStop(.64,'#3a0a23');g.addColorStop(1,'#160c1d')
      c.fillStyle=g;c.fillRect(0,0,256,256)
      for(let j=0;j<4;j++){
        polygon(c,[[21,83],[22,22],[94,22],[94,28],[28,28],[28,83]],'#f24557')
        c.translate(256,0);c.rotate(Math.PI/2)
      }
      for(let a=-63;a<73;a+=73)polygon(c,[[14+a,232],[178+a,24],[188+a,24],[24+a,232]],'#ffe6e00d')
      for(let j=0;j<7;j++){
        c.fillStyle='#ff3d5344';c.fillRect(16,90+j*12,224,1)
      }
    }else if(i===8||i===27){
      dot(c,125,117,111,'#037660')
      burst(c,127,125,117,'#ffb733',12,.57)
      c.translate(128,112);c.rotate(-.117)
      type(c,'LUCKY',2,-41,67,milk,slab,208,'center',dark,8)
      type(c,'LUNG',0,10,72,red,slab,203,'center',milk,7)
      panel(c,-105,58,210,63,16,'#122d32')
      if(i===27)type(c,'$20,000',0,90,47,aqua,mono,187)
    }else if(i===9||i===25){
      panel(c,4,6,248,244,13,dark)
      panel(c,21,19,214,63,7,'#89c4ae')
      type(c,i===9?'TAP CARD':'PUMP 02',128,48,34,'#173333',mono)
      keypad(c,20,93,221,147,4,4,'dark')
    }else if(i===24){
      c.fillStyle='#d7c49e';c.fillRect(0,0,256,256)
      keypad(c,8,11,247,240,7,5)
    }else if(i>=16&&i<=19){
      c.save();c.scale(1,2)
      c.fillStyle=milk;c.fillRect(0,0,256,128)
      panel(c,8,8,240,112,2,'#b2c799','#235840',3)
      panel(c,14,13,228,102,11,'','#235840',1.75)
      for(let j=0;j<6;j++){
        c.beginPath();c.ellipse(128,64,47+j*3,30+j*.63,j*.21,0,Math.PI*2)
        c.strokeStyle='#5c8050';c.lineWidth=.77;c.stroke()
      }
      for(const [x,y] of [[31,34],[225,34],[31,96],[225,96]])type(c,s,x,y,24,'#214a36')
      type(c,'THE BANK OF BELLWETHER',128,23,11,'#214a36',mono)
      type(c,'$'+s,128,67,61,'#1c4c3d',display,104,'center',milk,2.75)
      type(c,'BLOODMART  •  STORE CASH',128,103,9,'#214a36',mono)
      c.restore()
    }else if(i>=20&&i<=23){
      const copper=i===23
      c.fillStyle=copper?'#c38050':'#bdb8af';c.fillRect(0,0,256,256)
      dot(c,128,128,122,copper?'#f5b372':'#fff3d5')
      dot(c,128,128,115,copper?'#8a482c':'#817365')
      dot(c,128,128,108,copper?'#df965e':'#c8bfb2')
      type(c,s,128,121,102,'#453c37',display,190,'center',milk,6)
      type(c,'B E L L W E T H E R',128,196,16,'#433647',condensed,144)
    }else if(i===29){
      dot(c,128,128,122,milk)
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6
        type(c,String(j||12),128+Math.sin(a)*95,128-Math.cos(a)*95,27,dark)
      }
      c.translate(128,128);c.rotate(-1.05);c.fillStyle=dark;c.fillRect(-6,-73,12,80)
      c.rotate(1.05);c.fillRect(-4,-91,8,101);dot(c,0,0,11,red)
    }else if(i===31){
      c.fillStyle='#1b3d83';c.fillRect(0,0,256,256)
      polygon(c,[[0,179],[256,31],[256,73],[0,231]],'#a2dfff36')
      type(c,'OVERTIME',23,49,44,milk,slab,184,'left')
      panel(c,20,90,43,53,8,'#e6ac53','#935a27',3)
      type(c,'0034  1290  9947  2067',126,178,24,milk,mono,220)
      dot(c,197,214,21,'#fb3634',27);dot(c,216,214,21,'#ffb82e',27)
    }else{
      const caution=i===28||i===26
      if(caution){c.fillStyle=yellow;c.fillRect(0,0,256,256)}
      panel(c,13,12,230,232,12,'',caution?dark:milk,6)
      if(caution){
        polygon(c,[[127,32],[46,159],[209,159]],dark)
        type(c,'!',127,111,75,yellow)
      }else {
        c.drawImage(logo,83,26,90,113)
      }
      type(c,s.toUpperCase(),128,caution?195:184,52,caution?dark:milk,display,203)
    }
  }).canvas
}
