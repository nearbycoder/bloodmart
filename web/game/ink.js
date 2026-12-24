// Small vector drawing vocabulary shared by the register, wrappers and printed goods.
export const milk='#fff0c8', red='#ed2037', dark='#201829', yellow='#ffbd32', aqua='#54f2d5'
export const display='anton', slab='archivo-black', condensed='barlow-condensed', mono='ibm-plex-mono'
export const money=cents=>(cents<0?'−':'')+'$'+(Math.abs(cents)/100).toFixed(2)
export const timeText=m=>((Math.floor(m/60)+11)%12+1)+':'+String(m%60).padStart(2,'0')+' '+(m>=720?'PM':'AM')
export const clock24=m=>('0'+Math.floor(m/60)).slice(-2)+':'+('0'+(m%60)).slice(-2)
export function surface(w,h=w) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
export async function loadArt(path) {
  const img=new Image()
  img.src=new URL('../art/'+path,import.meta.url)
  await img.decode()
  return img
}
export function random(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function panel(c,x,y,w,h,r,fill,stroke='',line=1){
  c.beginPath();c.roundRect(x,y,w,h,r)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
export function dot(c,x,y,r,fill,h=r){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,r,h,0,0,2*Math.PI);c.fill()
}
export function polygon(c,points,fill,stroke='',width=2) {
  c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p)
  c.closePath()
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
export function burst(c,x,y,r,fill,count=12,inner=.68,twist=-Math.PI*.50){
  polygon(c,Array.from({length:count*2},(_,n)=>{
    const a=Math.PI*n/count+twist,R=n%2?inner*r:r
    return [x+Math.cos(a)*R,y+Math.sin(a)*R]
  }),fill)
}
export function type(c,text,x,y,size,fill=milk,font=display,width=1e4,align='center',stroke='',line=1){
  c.fillStyle=fill;c.textAlign=align;c.textBaseline='middle'
  const weight=font===mono?'600 ':font===condensed?'800 ':font==='barlow'?'700 ':''
  c.font=weight+size+'px '+font+', sans-serif'
  if(stroke){c.lineJoin='round';c.lineWidth=line;c.strokeStyle=stroke;c.strokeText(text,x,y,width)}
  c.fillText(text,x,y,width)
}
export function barcode(c,x,y,w,h,code,show=false) {
  const rng=random(Number(code.slice(-6))+33)
  c.fillStyle='#fffbdf';c.fillRect(x,y,w,h)
  c.fillStyle='#12111b'
  let i=0
  while(i<111) {
    const width=1+Math.floor(rng()*3)
    c.fillRect(x+(i+6)*w/124,y+.06*h,width*w/124,(show?.65:.88)*h)
    i+=width+1+Math.floor(rng()*3)
  }
  if(show)type(c,code,x+w*.5,y+h*.827,h*.177,dark,mono,w*.92)
}
export function grid(cols,rows,w,h,count,paint) {
  const c=surface(cols*w,rows*h)
  for(let i=0;i<count;i++){
    c.save();c.translate(i%cols*w,Math.floor(i/cols)*h)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    paint(c,i,w,h)
    c.restore()
  }
  return c
}
