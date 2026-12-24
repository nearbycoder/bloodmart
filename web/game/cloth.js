import {surface,milk,slab,type,panel,random} from './ink.js'

// The cuff and palm are separate materials in the same draw. The dorsal
// island spans 145 × 258 mm. Place the patch between the metacarpal heads.
export function workGlove(logo) {
  const c=surface(480,854),r=random(337171)
  const edge=c.createLinearGradient(0,265,0,690)
  edge.addColorStop(0,'#af102d')
  edge.addColorStop(.54,'#d82c3c')
  edge.addColorStop(.98,'#a81c29')
  c.fillStyle=edge
  c.fillRect(0,0,480,854)
  const seam=(stroke,w,dash=[])=>{
    c.strokeStyle=stroke;c.lineWidth=w;c.setLineDash(dash);c.stroke();c.setLineDash([])
  }
  for(let i=-2;i<=2;i++){
    const x=240+i*69
    c.beginPath()
    c.moveTo(x*.96+9,436)
    c.bezierCurveTo(x,380,x,291,x+(x-240)*.28,140)
    seam('#751128',18);seam('#c22b40',12);seam('#eb5961',3,[6,5])
    c.beginPath()
    c.moveTo(x*.931+16,446)
    c.lineTo(x+5,410)
    seam('#891522',8)
  }
  for(const s of [-1,1]){
    c.beginPath()
    c.moveTo(240+s*54,475)
    c.bezierCurveTo(240+s*123,519,240+s*64,608,240+s*68,663)
    seam('#8e162c',7);seam('#f77068',2,[6,3])
  }
  c.beginPath();c.moveTo(24,606);c.quadraticCurveTo(188,641,478,604)
  seam('#610b28',18);seam('#c32430',10);seam('#fec7a5',2,[5,4])
  panel(c,177,450,126,137,17,'#88112c','#f28758',3)
  panel(c,181,454,118,129,15,'#2e1e2b')
  c.setLineDash([6,5])
  panel(c,185,457,110,122,13,'','#c49268',2)
  c.setLineDash([])
  c.drawImage(logo,197,464,86,82)
  type(c,'BLOODMART',240,560,15,milk,slab,99)
  for(let i=0;i<49500;i++){
    c.fillStyle=r()<.45?'#27082521':'#ffdfb513'
    c.fillRect(Math.floor(r()*480),Math.floor(r()*854),1.14,1.7)
  }
  return c.canvas
}
