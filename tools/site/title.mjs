// Draw the two-color poster logotype from the OFL-licensed Anton outlines.
// Short ink gaps are seeded for consistent small imperfections at every export.
import opentype from 'opentype.js'
import {readFileSync,writeFileSync} from 'node:fs'
const font=opentype.parse(new Uint8Array(readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff')).buffer)
let seed=1116
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const f=n=>Number(n.toFixed(2))
function type(word,y,tone,shadow){
  const p=font.getPath(word,0,0,200,{kerning:true}),bb=p.getBoundingBox()
  const k=438/(bb.x2-bb.x1),v=163/(bb.y2-bb.y1)
  const data=p.toPathData(2)
  return '<g transform="translate('+f(-bb.x1*k)+' '+f(y-bb.y1*v)+') scale('+f(k)+' '+f(v)+')"><path id="'+word+'" stroke="none" d="'+data+'"/></g>'
}
const art=type('NIGHT',0)+type('SHIFT',173)
const make=(x,y,color,fill='',w=0)=>'<use href="#text" x="'+x+'" y="'+y+'" fill="'+color+'" '+(w?'stroke="'+fill+'" stroke-width="'+w+'"':'')+'/>'
const dust=(n,scale)=>{
  let path=''
  for(let i=0;i<n;i++){
    const size=(random()**4*2+.31)*scale
    const x=Math.round(random()*444),y=Math.round(random()*341)
    path+='M'+x+' '+y+'l'+f(size)+' '+f(-size*.44)+'v'+f(.34+size*.4)+'l'+f(-size*.94)+' '+f(.52*size)+'z'
  }
  return path
}
const line=(id,color,dy=0)=>'<g transform="translate(0 '+dy+')" fill="'+color+'">'+art.split('</g>')[id].replace(' id="NIGHT"','').replace(' id="SHIFT"','').replace('stroke="none"','stroke="'+color+'" stroke-width="1.5" stroke-linejoin="round"')+'</g></g>'
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 534 398" role="img" aria-label="Night Shift">'+
  '<defs><g id="text">'+art+'</g><clipPath id="letters"><path d="'+[0,1].map((i)=>{
    const p=font.getPath(i?'SHIFT':'NIGHT',0,0,200),b=p.getBoundingBox()
    for(const c of p.commands)for(const k of ['','1','2']){
      if(!('x'+k in c))continue
      c['x'+k]=f((c['x'+k]-b.x1)*438/(b.x2-b.x1))
      c['y'+k]=f((c['y'+k]-b.y1)*163/(b.y2-b.y1)+i*173)
    }
    return p.toPathData(2)
  }).join('')+'"/></clipPath></defs>'+
  '<g transform="matrix(1 -.078 -.206 1 84 40)" stroke-linejoin="round">'+
  make(-1,7,'#130f1c','#130f1c',13)+make(0,0,'#180d15','#180d15',9)+
  line(0,'#ce9e77',5)+line(1,'#960e2a',6)+line(0,'#fff0ca')+line(1,'#fe2d3c')+
  '<g clip-path="url(#letters)"><path d="'+dust(1819,1)+'" fill="#190f19" opacity=".5"/>'+
  '<path d="'+dust(534,2)+'" fill="#190f19" opacity=".19"/>'+
  '<path d="M30 71l98-1 -48 .8zM293 224l53-3 -31 2zM10 270l134-4 -40 2zM199 35l46-.5 -14 .6zM360 161l75 -3 -8 4zM115 11l86-5 -8 2z" fill="#19121a" opacity=".48"/></g></g></svg>'
writeFileSync('web/art/night-shift.svg',svg+'\n')
