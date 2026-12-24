// Original screen print designs, lettered with the same bundled type as the store.
import opentype from 'opentype.js'
import {readFileSync} from 'node:fs'
function face(family){
  const bytes=readFileSync('node_modules/@fontsource/'+family+'/files/'+family+'-latin-400-normal.woff')
  return opentype.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
}
const condensed=face('anton'),wide=face('archivo-black')
const shirts={
  1:['OFF DUTY','AFTER 10 PM','stripe'],
  2:['DAD CLUB','NO SLEEP DIVISION','dawn'],
  3:['','','plain'],
  4:['GOOD LUCK','BELLWETHER  •  OH','dawn'],
  5:['99¢','PRICE CHECK','circle'],
  9:['LIVE','ON THE INTERNET','stripe'],
  11:['NIGHT SKY','ASTRONOMY CLUB','moon'],
  14:['GRAVEBOLT','POWER YOUR NIGHT','bolt'],
  15:['MILE 88','HIGHWAY CREW','dawn'],
  16:['LONG ODDS','ROLLER LEAGUE','circle'],
  18:['LAKE CITY','MOTOR WORKS','stripe'],
  19:['SLOW DOWN','SCHOOL ZONE','circle'],
  21:['VOTE DORIS','FOR EVERYTHING','stripe'],
  23:['WXFM','99.3  RADIO','moon'],
  24:['BLOODMART','STOCK CREW','stripe'],
  26:['BLOODMART','FRONT DESK','stripe']
}
function text(str,x,y,w,h,color,font=condensed){
  const p=font.getPath(str,0,0,100),b=p.getBoundingBox()
  return '<path fill="'+color+'" transform="translate('+x+' '+y+') scale('+w/(b.x2-b.x1)+' '+h/(b.y2-b.y1)+') translate('+(-b.x1)+' '+(-b.y1)+')" d="'+p.toPathData(2)+'"/>'
}
export const teeNumbers=Object.keys(shirts).map(Number)
export function screenprint(id){
  const [brand,sub,design]=shirts[id]
  const ivory='#ffeac0',blue='#1b2034',gold='#ffb52a',pink='#e84539',aqua='#99d8ce'
  let parts=''
  if(design==='stripe'){
    for(let i=0;i<3;i++)parts+='<rect x="32" y="'+(109+i*14)+'" width="192" height="12" fill="'+[gold,pink,ivory][i]+'"/>'
    parts+=text(brand,40,52,176,50,ivory,wide)+text(sub,45,163,166,15,ivory,wide)
  }else if(design==='circle'){
    parts+='<circle cx="128" cy="120" r="81" fill="'+pink+'" stroke="'+ivory+'" stroke-width="7"/><circle cx="128" cy="120" r="69" fill="'+blue+'"/>'
    parts+=text(brand,54,85,148,54,ivory)+text(sub,79,147,98,9,gold,wide)
  }else if(design==='moon'||design==='dawn'){
    parts+='<circle cx="128" cy="93" r="63" fill="'+(design==='dawn'?gold:ivory)+'"/>'
    if(design==='moon')parts+='<circle cx="149" cy="69" r="47" fill="'+blue+'"/><path d="M156 35l3 12 13 4-13 3-3 12-4-12-12-3 12-4z" fill="'+ivory+'"/>'
    else parts+='<path d="M65 90h126v24H65z" fill="'+pink+'"/><path d="M48 119l39-42 30 33 30-45 65 54z" fill="'+blue+'"/><path d="M72 97l15-20 12 13-10-3-6 6zM135 83l12-18 19 16-17-4-4 7z" fill="'+ivory+'"/>'
    parts+='<path d="M35 116h186v50H35z" fill="'+blue+'"/>'
    parts+=text(brand,43,122,170,37,ivory,wide)+text(sub,62,176,132,14,design==='dawn'?ivory:aqua,wide)
  }else if(design==='bolt'){
    parts+='<path d="M116 30h56l-38 47 31-3-65 58 15-36-32 4z" fill="#d6ff35"/>'
    parts+=text(brand,41,130,174,39,'#d6ff35')+text(sub,62,180,132,13,ivory,wide)
  }else{
    for(let i=0;i<6;i++)for(let j=0;j<7;j++)parts+='<circle cx="'+(21+43*i)+'" cy="'+(14+j*37)+'" r="2.9" fill="'+ivory+'"/>'
  }
  return Buffer.from('<svg width="256" height="256" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg"><rect width="256" height="256" fill="#222"/>'+parts+'</svg>')
}
