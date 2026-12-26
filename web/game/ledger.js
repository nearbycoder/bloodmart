// A single world-anchored clipboard, with the same actions as the flat UI.
// Hits use the local UV from Blood XR, including near contact with fingertips.
import {S,HIT} from './ids.js'
import {products} from '../content/catalog.mjs'
import {type,panel,condensed,milk,dark,red,yellow,mono,slab,timeText} from './ink.js'
import {printFace} from './print.js'

const paper='#faeed6',wine='#bd1832',border='#281e26',on='#126254',inactive='#71685e'
const width=1024,height=824,gap=11
function lines(c,text,w,n=2,size=26){
  c.font='700 '+size+'px barlow, sans-serif'
  const parts=['']
  for(const word of text.split(' ')){
    const current=parts.at(-1)
    const next=current?(current+' '+word):word
    if(current&&parts.length<n&&c.measureText(next).width>w)parts.push(word)
    else parts[parts.length-1]=next
  }
  return parts
}

export class Ledger {
  rects=[]
  constructor(d){
    this.d=d
    this.c=d.r.textures.menu
  }
  at(u,v){
    const a=width*u,b=height*v
    return this.rects.find(({x,y,w,h})=>a>=x&&a<=x+w&&b>=y&&b<=y+h)?.cmd
  }
  focus(){
    const a=this.d.s.aim
    if(a[0]!==HIT.panel)return -1
    const u=a[3]*width,v=a[4]*height
    return this.rects.findIndex(({x,y,w,h})=>u>=x&&u<x+w&&v>=y&&v<y+h)
  }
  add(cmd,x,y,w,h) {
    if(cmd)this.rects.push({cmd,x,y,w,h})
  }
  cell(b,x,y,w,h){
    const c=this.c,t=this.d.r.textures
    const {cmd,label,sub,style,sku}=b
    if(style==='feed'||style==='idCard'){
      const source=(style==='feed'?t.live:t.card).canvas
      const f=Math.min(h/source.height,w/source.width),pw=source.width*f
      panel(c,x,y,w,h,9,dark)
      c.drawImage(source,x+(w-pw)/2,y,pw,h)
      return
    }
    const simple=style==='tip'||style.startsWith('metric')||style==='product'||style==='branch'
    const hot=style==='primary'&&cmd,selected=style==='chosen',bad=style==='danger'
    const hidden=!simple&&!cmd&&!selected
    const bg=bad?wine:hot?yellow:selected?on:simple?'#eedfc4':hidden?'#e6dbc8':'#fffaf0'
    const ink=bad||selected?'#fff9de':hidden?inactive:style.includes('warn')?wine:style.includes('good')?on:dark
    const tone=selected?'#ddffea':hot?dark:cmd?wine:'#594d4c'
    panel(c,x,y,w,h,9,bg,simple?'':cmd?border:'#d4c6b0',cmd?3:1)
    this.add(cmd,x,y,w,h)
    let offset=0
    if(sku!==undefined){
      const p=products[sku],iw=Math.min(104,(h-12)*.724,w*.21)
      printFace(c,t.art,p,x+9,y+h/2-iw*.66,iw,iw*1.32,p.ink)
      offset=iw+10
    }
    if(b.swatch){
      panel(c,x+14,y+h/2-17,34,34,4,b.swatch,dark,2)
      offset=42
    }
    const cx=x+w/2+offset/2,cy=y+h/2,free=w-26-offset
    const details=sub?lines(c,String(sub),free,h>=116?2:1):[]
    const span=details.length*28
    const top=(span?cy-span/2-3:cy)+1
    const heading=(style==='tip'&&!sub&&w>458)?lines(c,String(label),free,h>=98?3:2,29):[String(label)]
    const size=style.startsWith('metric')?40:hot?41:style==='tip'?31:36
    heading.forEach((text,i)=>type(c,text,cx,top-(heading.length-1)*16+i*32,Math.min(size,h*.45),ink,condensed,free))
    details.forEach((text,i)=>type(c,text,cx,cy-span/2+32+i*28,25,tone,'barlow',free))
  }
  draw(data){
    const {c,d}=this
    this.rects.length=0
    c.fillStyle=border;c.fillRect(0,0,width,height)
    panel(c,7,7,1010,810,15,paper)
    panel(c,12,10,1000,118,10,wine)
    const back=!!d.stack.length
    if(back) {
      panel(c,27,26,91,84,10,'#85142b')
      type(c,'‹',72,57,89,milk,slab,56)
      this.add(['back'],22,17,101,102)
    }else c.drawImage(d.r.textures.logo,22,15,93,107)
    type(c,data.title.toUpperCase(),142,49,54,paper,condensed,723,'left')
    const caption=d.r.audio.caption
    type(c,caption?'Manager / '+caption:data.sub,143,97,26,'#ffe7a4','barlow',733,'left')
    panel(c,900,26,94,84,8,'#84172b')
    type(c,'×',947,65,65,paper,slab,80)
    this.add(['close'],892,17,116,102)
    const {rows}=data
    const scale=rows.map(row=>row[0].style==='feed'?3.83:row[0].style==='idCard'?2.58:row[0].style==='product'?1.4:1)
    const unit=(601-gap*(scale.length-1))/scale.reduce((a,b)=>a+b,0)
    let y=144
    for(let i=0;i<rows.length;i++){
      const row=rows[i],h=unit*scale[i]
      const w=(968-gap*(row.length-1))/row.length
      row.forEach((b,j)=>this.cell(b,28+j*(w+gap),y,w,h))
      y+=h+gap
    }
    panel(c,12,760,1000,51,7,d.toast?(d.alert?wine:on):dark)
    type(c,d.toast||data.hint,32,786,27,milk,'barlow',735,'left')
    type(c,d.s.v[S.PAUSE]?'PAUSED':timeText(d.s.v[S.TIME_OF_DAY]),988,786,27,yellow,mono,189,'right')
    this.hover=this.focus()
    const button=this.rects[this.hover]
    if(button){
      const {x,y,w,h}=button
      panel(c,x+2,y+2,w-4,h-4,9,'','#211525',10)
      panel(c,x+2,y+2,w-4,h-4,9,'','#55ffe4',6)
    }
    d.r.textures.updateMenu()
  }
}
