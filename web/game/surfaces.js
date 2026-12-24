import {random,surface,dot,polygon,red,yellow,milk,type,display} from './ink.js'

export function falloff() {
  const c=surface(128)
  const g=c.createRadialGradient(64,64,0,64,64,64)
  ;[1,.95,.71,.34,.085,0].forEach((a,i)=>g.addColorStop(i*.2,'rgba(255,255,255,'+a+')'))
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return c.canvas
}
export function glazing() {
  const c=surface(384,512)
  const r=random(232)
  const g=c.createLinearGradient(0,0,230,495)
  ;['#479ccc75','#c4c0e714','#79a5e130','#3a70aa22','#a3ebe9a1'].forEach((col,i)=>g.addColorStop(i*.25,col))
  c.fillStyle=g;c.fillRect(0,0,384,512)
  for(let i=0;i<810;i++){
    const x=384*r(),y=512*r(),s=.26+Math.pow(r(),3)*2.9
    if(i%7===1) {
      c.strokeStyle='#c0edff3a';c.lineWidth=.6*s
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+3,y-26,x-3,y-44,x+2,y-92*r());c.stroke()
    }
    dot(c,x,y,s,'#1543859e',s*1.7)
    dot(c,x-s*.3,y+s*.62,s*.64,'#e7fffbac',s*.96)
    dot(c,x+s*.08,y-s*.64,s*.48,'#fff6cdd9',s*.53)
  }
  return c.canvas
}

export function material(kind){
  const c=surface(512)
  const tile=kind===9,ceiling=kind===11,asphalt=kind===10,laminate=kind===12
  const r=random(11*kind)
  c.fillStyle=tile?'#dbccbd':asphalt?'#4b5264':ceiling?'#e4dccd':'#d1b996';c.fillRect(0,0,512,512)
  const image=c.getImageData(0,0,512,512)
  for(let p=0;p<image.data.length;p+=4){
    const noise=(r()-.48)*(asphalt?120:ceiling?32:laminate?14:21)
    for(let i=0;i<3;i++)image.data[p+i]+=noise
  }
  c.putImageData(image,0,0)
  for(let i=0;i<(ceiling?7602:3555);i++){
    const x=r()*512,y=r()*512,size=r()*1.413
    if(laminate){
      c.fillStyle=i%3?'#62392f0b':'#fff6d722';c.fillRect(x,y,29*r(),.5+r()*.87)
    }else dot(c,x,y,size,i%3?'#241c3a1d':'#ffffed36',.81*r())
  }
  if(tile||ceiling){
    const d=tile?64:128
    for(let i=0;i<512/d;i++)for(let j=0;j<512/d;j++){
      const x=i*d,y=j*d
      if(tile&&((i+j)%2)) {c.fillStyle=i%3===2?'#ae83512a':'#b8835626';c.fillRect(x,y,d,d)}
      if(tile&&((i+j*2)%7===3)){c.fillStyle='#db685628';c.fillRect(x,y,d,d)}
      c.strokeStyle='#53484990';c.lineWidth=ceiling?3:1.7;c.strokeRect(x,y,d,d)
      c.strokeStyle='#ffefb553';c.lineWidth=1;c.strokeRect(x+2,y+2,d-4,d-4)
    }
  }
  if(asphalt){
    for(let j=0;j<37;j++) {
      const x=512*r(),y=512*r()
      c.strokeStyle='#6d91d730';c.lineWidth=.77+r()
      c.beginPath();c.ellipse(x,y,6+24*r(),3.1,0,0,Math.PI*2);c.stroke()
    }
  }
  return c.canvas
}

function horizonBand(site,time,weather,part){
  const c=surface(1536,448),r=random(site+1561+part*5747)
  const city=[2,6,8,9].includes(site),farm=site===1||site===5,beach=site===4,desert=site===10
  const dawn=time>270&&time<370,day=time>=370&&time<1060,dusk=time>=1060&&time<1230
  const g=c.createLinearGradient(0,0,0,417)
  const top=day?'#539ec5':dawn?'#543e6f':dusk?'#624ca3':site===11?'#1b1f31':'#080e28'
  const rim=day?'#fff5ca':dawn?'#f6a68a':dusk?'#fd7262':city?'#774378':desert?'#813945':weather===2?'#425072':'#243963'
  g.addColorStop(0,top);g.addColorStop(1,rim);c.fillStyle=g;c.fillRect(0,0,1536,448)
  if(!day&&weather!==2){
    for(let j=0;j<206;j++)dot(c,r()*1536,r()*290,r()+.19,'#ffeabfb4')
    if(part===0){
      const x=798+site*34
      const bloom=c.createRadialGradient(x,114,7,x,114,128)
      bloom.addColorStop(0,'#fff0c84b');bloom.addColorStop(1,'#fcf4c300')
      dot(c,x,114,128,bloom);dot(c,x,114,23,'#ffeac7',25)
    }
  }
  // Distant cloud bands with soft, broken edges above the horizon.
  c.globalAlpha=.058
  for(let j=0;j<116;j++){
    const x=r()*1536,y=90+r()*222,d=14+r()*48
    const haze=c.createRadialGradient(x,y,0,x,y,d)
    haze.addColorStop(0,day?'#ffffff':'#7d87eb');haze.addColorStop(1,'#c8cbf000')
    c.save();c.translate(x,y);c.scale(3.71,1);c.translate(-x,-y);dot(c,x,y,d,haze);c.restore()
  }
  c.globalAlpha=1
  for(let layer=0;layer<3;layer++){
    const ink=day?['#849aac','#697393','#304261'][layer]:['#211d42','#161934','#090e24'][layer]
    for(let i=-60;i<1560;i+=15+Math.round(r()*26)){
      const y=286+layer*42+r()*47
      if(city){
        const w=38+r()*66,h=r()*(site===6||site===9?241:151)
        c.fillStyle=ink;c.fillRect(i,y-h,w,370)
        if(r()>.54)c.fillRect(i+12,y-h-23,2,30)
        for(let a=0;a<(w-14)/14;a++)for(let b=0;b<(h+45)/14;b++){
          c.fillStyle=r()<.16?'#f3b46e':r()<.091?'#a7dafb':'#444067'
          c.fillRect(i+7+14*a,y-h+9+14*b,6,6)
        }
      }else if(desert||beach||farm||site===11) {
        polygon(c,[[i-197,474],[i,y-134*r()],[i+22,y-47],[i+153,489]],ink)
      } else {
        const h=52+139*r()
        c.fillStyle=ink;c.fillRect(i,y-8,8,153)
        for(let n=0;n<5;n++){
          const w=17+n*6
          polygon(c,[[i-w,y-h+42+n*34],[i+1,y-h+n*25],[i+w,y-h+42+n*34]],ink)
        }
      }
    }
  }
  c.fillStyle='#0d1223';c.fillRect(0,392,1536,56)
  if(beach||desert){
    for(let i=0;i<14;i++){
      const x=r()*1536
      c.fillStyle='#111225';c.fillRect(x,275,9,175)
      if(beach)for(let a=0;a<7;a++){
        c.save();c.translate(x,278);c.rotate(a*.9)
        polygon(c,[[0,0],[30,-12],[66,9],[34,3]],'#111225');c.restore()
      }else{c.fillRect(x-15,337,41,9);c.fillRect(x-17,307,10,38);c.fillRect(x+20,320,10,23)}
    }
  }
  for(let j=0;j<8;j++){
    const x=j*223
    c.fillStyle='#0c0e23';c.fillRect(x,189,9,269);c.fillRect(x-28,205,63,6)
    for(const d of [-16,0,16]){
      c.strokeStyle='#0b0c1f';c.lineWidth=1.7
      c.beginPath();c.moveTo(x+d,205);c.quadraticCurveTo(x+112+d,256,223+x+d,205);c.stroke()
    }
    if(j%2===1){
      c.fillStyle='#100e1d';c.fillRect(x,286,24,3);c.fillRect(x+11,287,16,5)
      dot(c,x+18,292,28,'#ff896928');dot(c,x+18,292,6,milk)
    }
  }
  if(part===0&&(farm||site===11)) {
    c.fillStyle='#101022';c.fillRect(912,161,172,263)
    type(c,site===11?'KEEP GOING':'CORN',996,212,43,yellow,display,160)
  }
  return c.canvas
}


// A single wrap is important for panoramic views. Extend each band by a
// short overlap, and dissolve across the seam behind the road.
export function skyline(site,time,weather){
  const c=surface(4096,512)
  const fog=surface(1440,448)
  const fade=fog.createLinearGradient(0,0,1440,0)
  for(const [t,a] of [[0,0],[.05,1],[1,1]])fade.addColorStop(t,'rgba(0,0,0,'+a+')')
  for(let i=0;i<4;i++){
    fog.globalCompositeOperation='copy'
    fog.drawImage(horizonBand(site,time,weather,i%3),0,0,1440,448)
    fog.globalCompositeOperation='destination-in'
    fog.fillStyle=fade
    fog.fillRect(0,0,1440,448)
    const start=i*4096/3-72
    c.drawImage(fog.canvas,start,0,4096/3+72,512)
  }
  const top=c.getImageData(1000,0,1,1).data
  const tint='rgb('+top[0]+','+top[1]+','+top[2]+')'
  const sky=c.createLinearGradient(0,0,0,80)
  sky.addColorStop(0,tint);sky.addColorStop(1,'transparent')
  c.fillStyle=sky;c.fillRect(0,0,4096,80)
  return c.canvas
}
