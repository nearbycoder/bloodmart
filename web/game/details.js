import {receivingSigns} from './freight.js'
import {surface,grid,polygon,panel,dot,type,random,milk,red,dark,yellow,aqua,display,slab,condensed,mono} from './ink.js'
export function details(logo){
  return grid(4,8,384,202,32,(c,i,w,h)=>{
    receivingSigns(c,i)
    const mid=w/2
    const line=(words,y,size,color=milk,font=display,width=w-35)=>type(c,words,mid,y,size,color,font,width)
    const fill=color=>{c.fillStyle=color;c.fillRect(0,0,w,h)}
    if(i===0){
      fill('#e4d5a7')
      panel(c,13,11,358,181,14,milk,'#571b2a',6)
      line('BELLWETHER',37,29,'#bd1e32',slab)
      line('N T  •  1 0 4',102,78,'#182946')
      line('THE LATE STATE',169,24,'#bd1e32',condensed)
      for(const x of [32,352])for(const y of [29,175])dot(c,x,y,7,'#51403a')
    }
    if(i===1||i===2) {
      fill('#efe9d4')
      if(i===1){
        for(let j=0;j<9;j++) {
          const x=j*60-62
          const y=137+(j%3)*19
          polygon(c,[[x-55,h],[x+22,y],[x+62,h]],'#84c3dc')
          polygon(c,[[x-7,y+22],[x+22,y],[x+43,y+29],[x+26,y+23],[x+19,y+34]],'#f1ffff')
        }
        polygon(c,[[0,182],[39,155],[117,178],[178,151],[243,179],[340,163],[384,181],[384,202],[0,202]],'#47769f')
        c.save();c.translate(185,80);c.transform(1,0,-.19,1,0,0)
        type(c,'ICE',3,4,140,'#82b4cc',slab,283)
        type(c,'ICE',0,0,139,'#254e88',slab,283)
        c.restore()
        line('PURIFIED   •   10 LB BAGS',136,17,'#2e5791',condensed)
      }else{
        for(let x=19;x<375;x+=22)for(let row=0;row<2;row++){
          panel(c,x,26+row*84,10,63,5,'#fff8d9')
          panel(c,x,22+row*84,10,63,5,'#473a36')
        }
      }
      const r=random(1741+i)
      for(let j=0;j<620;j++){
        const x=r()*w,y=r()>.78?r()*h:j%2?r()*12:h-r()*24
        dot(c,x,y,r()*3.3,'#913e2344',r()*4)
      }
      grit(c,24,r,i*w,0,w,h)
    }
    if(i===3){
      fill('#243044')
      panel(c,5,5,374,192,11,'','#fff6d6',5)
      line('OPEN',76,123,'#ffd061',display)
      line('24 HOURS  •  7 DAYS',158,46,milk,condensed)
    }
    if(i===4){
      fill('#b91f33')
      line('AUTOMATIC DOOR',64,71,milk,condensed)
      line('KEEP CLEAR',138,58,milk,slab)
      for(const y of [11,184]){c.fillStyle=yellow;c.fillRect(9,y,366,7)}
    }
    if(i===5){
      fill('#f5eac9')
      line('NO SMOKING',61,89,'#b82539',display)
      line('SHUT OFF ENGINE',125,46,dark,slab)
      line('KEEP NOZZLE ATTENDED',170,29,dark,condensed)
    }
    if(i===6){
      fill('#16352e')
      line('24 HR',78,124,milk,display)
      line('FUEL SERVICE',165,43,yellow,slab)
    }
    if(i===7){
      fill('#c92335')
      c.drawImage(logo,12,8,143,169)
      type(c,'RED',246,67,107,'#fff0bd',slab,189)
      type(c,'LINE',246,141,87,'#fff0bd',slab,194)
      c.fillStyle='#fac346';c.fillRect(0,179,w,10)
    }
    if(i===8){
      fill('#241f28')
      line('UNLEADED',47,62,milk,condensed)
      panel(c,23,88,338,94,8,'#f5be38','#ffe8a7',4)
      type(c,'87',108,132,76,'#171927',slab,116)
      type(c,'REGULAR',261,119,31,'#212433',slab,137)
      type(c,'OCTANE RATING',261,153,23,'#212433',condensed,142)
    }
    if(i===9){
      fill('#e9d7b2')
      panel(c,7,7,370,188,8,'',dark,5)
      line('SNAPSHOT',52,60,dark,slab)
      line('FASTER THAN COFFEE',116,45,'#aa1631',condensed)
      line('NEWS • SPORTS • LOCAL CRYPTIDS',166,20,dark,mono)
    }
    if(i===10){
      fill('#ecdbc3')
      c.fillStyle='#b6192c';c.fillRect(0,0,384,77)
      line('NIGHT BEAT',37,67,milk,condensed)
      type(c,'MAYOR',101,111,49,dark,display,164)
      type(c,'STILL MISSING',101,162,40,dark,display,164)
      c.fillStyle='#473e43';c.fillRect(198,94,166,90)
      c.drawImage(logo,241,91,81,90)
      for(const y of [22,36,50])for(const x of [10,340]){c.fillStyle=milk;c.fillRect(x,y,34,5)}
    }
    if(i===11){
      fill('#343641')
      for(let j=0;j<7;j++){
        const y=14+j*26
        panel(c,13,y,358,12,4,'#13141b')
        panel(c,12,y+9,359,6,3,'#716963')
      }
    }
    if(i===28){
      fill('#ffd022')
      c.scale(1,.36)
      panel(c,6,5,372,548,9,'',dark,9)
      type(c,'CAUTION',192,67,84,dark,display,327)
      polygon(c,[[192,124],[33,386],[351,386]],null,dark,14)
      dot(c,223,218,23,dark)
      c.strokeStyle=dark;c.lineWidth=17;c.lineCap='round'
      for(const [x,y,x2,y2] of [[211,242,161,303],[202,250,245,271],[203,251,148,241],
        [159,302,201,312],[201,312,232,349],[159,302,126,295],[126,295,106,263],[120,350,193,350]]){
        c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
      }
      type(c,'WET FLOOR',192,449,77,dark,display,333)
      type(c,'PISO MOJADO',192,512,35,dark,slab,307)
    }
    if(i===12||i===13) {
      fill(i===12?'#381b1c':'#89291d')
      panel(c,7,7,370,188,23,'','#fcc467',6)
      line('•   DRIP SHIFT   •',52,37,'#ffc983',slab)
      line(i===12?'MIDNIGHT':'DAYBREAK',118,84,milk,display,305)
      line(i===12?'FRESH BREW   /   DARK ROAST':'DECAF   /   MEDIUM ROAST',171,22,'#fbbb76',condensed)
    }
    if(i===14){
      fill('#1bb9db')
      const r=random(642)
      for(let j=0;j<88;j++){
        let x=r()*w,y=r()*h,s=1+r()*11
        dot(c,x,y,s,'#ebfff986');dot(c,x+1,y-2,s*.82,'#0d74ba72')
      }
      for(const [x,y,sz] of [[20,60,44],[335,169,51],[374,-9,50]]){
        dot(c,x,y,sz,'#36833a');dot(c,x,y,sz*.91,'#e8ff9a')
        for(let j=0;j<8;j++){
          c.beginPath();c.moveTo(x,y);c.arc(x,y,sz*.84,j*.785,j*.785+.71);c.fillStyle='#b4df2b';c.fill()
        }
      }
      c.save();c.translate(191,99);c.transform(1,-.069,-.17,1,0,0)
      type(c,'Fizzical!',0,6,119,'#08498d','shrikhand',300,'center','#08386b',11)
      type(c,'Fizzical!',0,-4,116,'#fffbe2','shrikhand',300,'center','#0757aa',8)
      c.restore()
      line('ICE COLD   •   EXTRA FIZZ',177,26,'#053069',slab,246)
    }
    if(i>=15&&i<=19){
      const n=i-15
      const colors=['#a22541','#a21c23','#e36408','#502a1f','#3157b4']
      fill(colors[n])
      panel(c,8,8,368,186,30,'',milk,8)
      type(c,['Cherry','Curbside','Orange','Root','Cream'][n],191,71,96,milk,'shrikhand',323)
      line(['LIME','COLA','FLOAT','BEER','SODA'][n],148,70,'#ffe079',slab,286)
    }
    if(i===20||i===21){
      const blue=i===20
      fill(blue?'#092e71':'#ab1740')
      const ice=blue?'#51c9f4':'#ff718a'
      for(let j=-1;j<6;j++){
        const x=96*j
        polygon(c,[[x-29,0],[x+10,8],[x+16,57],[x+31,18],[x+62,15],[x+68,37],[x+74,16],[x+97,6],[x+110,0]],ice)
      }
      line('BRAIN DRIFT',64,43,ice,slab,270)
      line(blue?'BLUE RAZZ':'CHERRY',126,86,'#fffded',display,317)
      line('FROZEN   /   24 OZ',183,20,ice,mono)
    }
    if(i===22){
      fill('#271e20')
      line('HEAT TICKET',41,56,'#ffce4c',condensed)
      for(const x of [57,132,210,285]){
        for(let j=0;j<8;j++)dot(c,x+j*6,98,4,'#aaa59a')
      }
      line('1100 W   /   EXPRESS COOK',154,33,'#eee5d6',mono)
    }
    if(i===23){
      fill('#fbae28')
      line('LONG ODDS',79,120,'#a81323',display,352)
      line('ALL BEEF  •  ALL NIGHT',164,35,'#6f1e19',slab,345)
    }
  }).canvas
}

// Low-frequency sign and window colors for the pavement's reflection.
// The road shader projects this once per fragment and perturbs the footprint.
export function reflectedFacade(letters,site,tint){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=384
  const c=canvas.getContext('2d'),r=random(site.id+186)
  // wetRoad projects a four-metre wall, with 21 cm beyond each corner.
  // The canopy is centred, but the entrance is fixed relative to the till.
  const depth=site.plan[1],scale=1024/(depth+.42)
  const across=z=>1024-(2.46-z)*scale
  const y=h=>384-h*96
  const bar=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  bar(0,0,1024,384,'#0f1425')
  bar(0,52,1024,79,tint)
  bar(0,103,1024,5,'#fff4bf')
  bar(0,114,1024,4,'#faa642')
  bar(0,131,1024,11,'#71141d')
  bar(0,142,1024,183,'#ce8859')
  for(let i=0;i<23;i++){
    const x=46*i
    const cold=i<9
    bar(x,169,45,147,cold?'#82bde2':'#693849')
    bar(x+8,146,24,7,milk)
    bar(x+4,172,17+r()*23,7+r()*5,cold?'#f0ffff':'#ffd79d')
    for(let j=0;j<4;j++)for(let k=0;k<3;k++){
      bar(x+k*13,199+j*30,11,23,['#fb1a39','#f7bd39','#ba9fce','#194061','#2d183a'][Math.floor(r()*5)])
      bar(x+k*13,214+j*30,13,3,milk)
    }
    if(i%3===0)bar(x,137,8,200,'#142033')
  }
  bar(0,y(.46),1024,.46*96,'#64262b')
  const door=across(-.72)-.85*scale
  bar(door,y(2.31),1.7*scale,2.31*96,dark)
  bar(door+.07*scale,y(2.21),1.56*scale,2.04*96,'#87595a')
  bar(door,y(1.03),1.7*scale,9,dark)
  bar(door+.15*scale,y(1.38),.04*scale,41,milk)
  const neon=across(-2.56)
  bar(neon-.56*scale,y(2.13),1.12*scale,40,dark)
  c.shadowColor='#ff281c';c.shadowBlur=17
  type(c,'OPEN',neon,y(1.92),34,'#ff5837',condensed,.94*scale)
  c.shadowBlur=0
  c.drawImage(letters,(1024-4.99*scale)/2,y(3.139+.477),4.99*scale,.954*96)
  return canvas
}

// Channel letters and separate prismatic case logo. Empty acrylic is cut out
// by the sign shader, keeping the fluting visible through the counterforms.
export function channelLetters(logo){
  const c=surface(1536,294)
  c.shadowBlur=8;c.shadowColor='#370d22'
  c.drawImage(logo,14,6,246,280)
  c.translate(880,149);c.transform(1,0,-.262,1,0,0)
  for(let i=16;i>=0;i-=2) {
    type(c,'BLOODMART',i,i*.78,235,i?'#7f152b':'#fff5c3',slab,1183,'center',
      i?'#391327':'#e63b26',i?12:6)
  }
  return c.canvas
}

// Stretcher bond, staggered end joints, chips in the glaze and the narrow
// occluded line below each lip. The repeat is 1.20 m across and .80 m tall.
export function brickwork(){
  const c=surface(512,384),r=random(1283)
  c.fillStyle='#4c353b';c.fillRect(0,0,512,384)
  for(let j=0;j<8;j++)for(let i=-1;i<5;i++){
    const x=i*104-(j%2)*51,y=j*48
    const width=100+r()*2.8
    c.fillStyle='#34202c';c.fillRect(x+1,y+2,width,46)
    const tint=r()
    c.fillStyle='hsl('+(4+10*r())+' 39% '+(29+tint*13)+'%)'
    c.fillRect(x+1,y+1,width,44)
    c.fillStyle='#fdb18186';c.fillRect(x+2,y+1,width,2);c.fillRect(x+1,y+3,2,42)
    c.fillStyle='#4210246c';c.fillRect(x+3,y+42,width-2,3);c.fillRect(x+width-2,y+3,2,41)
    for(let k=0;k<41;k++) {
      const px=x+4+r()*93,py=y+4+r()*37
      dot(c,px,py,r()*9,k%2?'#5014212e':'#ffd59b1b',.3+r()*3)
    }
  }
  grit(c,31,r)
  return c.canvas
}

function grit(c,amount,r,x=0,y=0,w=c.canvas.width,h=c.canvas.height){
  const data=c.getImageData(x,y,w,h)
  for(let j=0;j<data.data.length;j+=4) {
    const g=(r()-.5)*amount
    for(let a=0;a<3;a++)data.data[j+a]+=g
  }
  c.putImageData(data,x,y)
}
export function sidewalk(){
  const c=surface(512),r=random(15640)
  c.fillStyle='#8b837b';c.fillRect(0,0,512,512)
  for(const x of [0,256])for(const y of [0,256]){
    panel(c,x,y,256,256,4,'#42363a')
    panel(c,x+2,y+2,253,253,2,'#c4b7a1')
    panel(c,x+5,y+4,249,250,3,r()<.5?'#918b86':'#9d948c')
    for(let i=0;i<220;i++) {
      const px=x+9+237*r(),py=y+9+237*r()
      dot(c,px,py,.3+r()*5,i%5?'#542a290e':'#eee0b327',.44+r()*2)
    }
  }
  for(let i=0;i<112;i++){
    const x=512*r(),y=512*r(),size=4+r()*49
    const shade=c.createRadialGradient(x,y,0,x,y,size)
    shade.addColorStop(0,'#3921301b');shade.addColorStop(1,'#39213000')
    dot(c,x,y,size,shade)
  }
  grit(c,51,r)
  return c.canvas
}

export function pumpMeters(price,pump,gallons,fuel,authorized,darkened){
  return grid(3,4,320,184,12,(c,index,w,h)=>{
    const number=index%6+1
    const busy=number===pump
    const active=busy&&authorized
    const light=active?aqua:busy?yellow:milk
    c.fillStyle=index<6?'#181d21':busy?'#9e1431':'#193537';c.fillRect(0,0,w,h)
    if(index>=6){
      panel(c,6,6,w-12,h-12,14,'',light,6)
      type(c,String(number),w*.5,91,151,light,slab,w-13)
      return
    }
    if(darkened)return
    panel(c,10,8,300,42,3,'#374539')
    type(c,'0'+number,20,29,34,light,display,42,'left')
    type(c,active?'AUTHORIZED':busy?'SEE CASHIER':'READY',77,29,27,light,condensed,114,'left')
    type(c,'$'+((busy&&gallons?fuel/gallons:price)/100).toFixed(2),297,29,28,light,mono,98,'right')
    for(let i=0;i<2;i++){
      const y=85+i*58
      panel(c,12,y-26,296,52,2,active?'#c9f3bd':'#c6c5a3')
      type(c,i?'GAL':'SALE',21,y,22,'#304235',slab,64,'left')
      const value=i?gallons:fuel/100
      type(c,(active?value:0).toFixed(i?3:2),294,y-1,47,'#14251e',mono,194,'right')
    }
  }).canvas
}

export function pegboard(){
  const c=surface(256)
  c.fillStyle='#f0edeb';c.fillRect(0,0,256,256)
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    const x=i*16+8,y=j*16+8
    dot(c,x,y+1,3.02,'#fffefa')
    dot(c,x,y,2.51,'#8c806d')
    dot(c,x,y-.64,2.09,'#453641')
  }
  return c.canvas
}

export function tagSheet(products,s,custom){
  const {local}=custom
  return grid(20,18,128,54,products.length,(c,id,w,h)=>{
    const item=products[id]
    const {price}=s.quote(id)
    const sale=s.local(local.PROMO,id)>0||custom.rival
    c.fillStyle=sale?'#ffd451':'#f6eccd'
    c.fillRect(0,0,w,h)
    c.fillStyle=sale?'#ae1d29':'#272439';c.fillRect(0,0,128,16)
    const sku=custom.brandId===id?custom.brand:item.brand
    type(c,(sale?'SALE • ':'')+sku.toUpperCase(),64,8,13,milk,condensed,118)
    type(c,'$'+(price/100).toFixed(2),44,35,27,sale?'#9a1428':'#241c2c',display,76)
    const rng=random(id*811)
    for(let i=86;i<121;i+=1+rng()*3){
      c.fillStyle=dark;c.fillRect(i,21,.5+rng(),13)
    }
    type(c,String(id+1).padStart(4,'0'),104,43,10,dark,mono,31)
  }).canvas
}

export function kraft(logo){
  const c=surface(672,448),r=random(167)
  const gradient=c.createLinearGradient(0,0,671,0)
  for(const [x,color] of [[0,'#b38252'],[.024,'#d3a874'],[.108,'#ce995f'],[.24,'#e5b57e'],[.5,'#deae70'],[.864,'#dcaa71'],[.937,'#cb965f'],[1,'#af7442']])gradient.addColorStop(x,color)
  c.fillStyle=gradient;c.fillRect(0,0,672,448)
  for(let j=0;j<2400;j++){
    const x=r()*672,y=r()*448
    c.fillStyle=j%2?'#62311d16':'#fff0b528'
    c.fillRect(x,y,2+r()*21,.45+r()*.68)
  }
  for(let i=0;i<24;i++){
    const x=r()*672,y=r()*448
    const l=r()*76
    polygon(c,[[x,y],[x-3+r()*7,y+3],[x+l,y+26],[x+l+6,y+26]],i%2?'#ffecc120':'#773f221a')
  }
  c.globalCompositeOperation='multiply'
  c.globalAlpha=.865
  c.drawImage(logo,240,60,189,211)
  c.globalAlpha=1
  c.save();c.translate(327,301);c.transform(1,0,-.18,1,0,0)
  type(c,'BLOODMART',0,0,56,'#ad2725',slab,391)
  c.restore()
  type(c,'THANK YOU FOR SHOPPING LOCAL',336,354,24,'#9d3a27',condensed,359)
  type(c,'REUSE • RECYCLE',336,397,17,'#905336',mono,208)
  c.globalCompositeOperation='source-over'
  c.fillStyle='#a0653734';c.fillRect(0,351,672,1);c.fillRect(0,0,672,21)
  c.fillStyle='#fff1c04f';c.fillRect(0,21,672,3)
  grit(c,39,r)
  return c.canvas
}

export function grilled(){
  const c=surface(512,160),r=random(4231)
  const gradient=c.createLinearGradient(0,0,512,0)
  for(const [t,p] of [[0,'#673016'],[.062,'#913315'],[.14,'#b94c1d'],[.63,'#cf5328'],[.95,'#943317'],[1,'#472814']])gradient.addColorStop(t,p)
  c.fillStyle=gradient;c.fillRect(0,0,512,160)
  for(let i=0;i<7;i++){
    const x=i*62+78
    c.save();c.translate(x,54);c.rotate(.37)
    for(let n=0;n<11;n++)dot(c,r()*10-5,9+r()*7,1+r()*3,'#58201435',32+r()*18)
    c.restore()
  }
  for(let i=0;i<1800;i++){
    let x=r()*512,y=r()*160
    dot(c,x,y,r()*3.2,i%2?'#df915635':'#3e0e0035',r()*2.5)
  }
  return c.canvas
}

export function sevenSegment(){
  return grid(11,1,60,103,11,(c,i)=>{
    c.fillStyle='#071511';c.fillRect(0,0,60,103)
    if(i===10){dot(c,30,77,15,'#aeffca');return}
    const pattern=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][i]
    for(const [j,[x,y,w,h]] of [[9,5,42,7],[47,9,7,40],[47,53,7,40],[9,91,42,7],[5,53,7,40],[5,9,7,40],[9,48,42,7]].entries())
      panel(c,x,y,w,h,3,pattern.includes('abcdefg'[j])?'#93ffd1':'#172824')
  }).canvas
}
