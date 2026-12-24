// Photograph the shipped game for the website: every store as a still and a
// panorama. Run with: node tools/site/capture.mjs [stills] [panos]
import {studio} from './studio.mjs'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
const pick=process.argv.slice(2),run=k=>!pick.length||pick.includes(k)
mkdirSync('web/media',{recursive:true})
const times=[1395,330,1290,1410,1080,1335,1180,390,1260,1440-20,1130,150]
const setup=id=>({time:times[id],weather:[0,2,5,8,11].includes(id)?1:0,frames:150})

if(run('stills')){
  const rig=await studio(1440,810)
  for(let id=0;id<12;id++){
    await rig.location(id,setup(id))
    await sharp(await rig.frame([1.15,1.62,-1.95,-1.6,1.12,-5.4,1.1],0,'image/png')).webp({quality:82}).toFile('web/media/store-'+id+'.webp')
  }
  await rig.close()
}

// One frame that says what each mode is about. [store, camera, setup]
const scenes={
  career:[0,[0,1.6,.52,0,1.15,-.9,1.2],{guest:4,time:1320,weather:1}],
  night:[5,[0,1.6,.52,0,1.15,-.9,1.2],{mode:2,guest:3,time:150,weather:1}],
  rush:[2,[-.15,1.62,.5,.1,1.15,-.9,1.2],{mode:4,guest:12,time:1020}],
  chaos:[7,[.1,1.62,.5,0,1.1,-.9,1.2],{mode:9,guest:8,incident:7,frames:200}],
  stock:[8,[1.3,1.62,-1.8,-1.6,1.15,-5.4,1.1],{mode:5,time:560}],
  horror:[11,[0,1.6,.5,0,1.2,-1,1.15],{mode:11,time:180,weather:1,incident:1,frames:160}],
  gas:[10,[-4.4,1.7,-.4,-7.6,1.2,-4.6,1.15],{mode:6,time:1230}],
  sandbox:[4,[1.3,1.62,-1.8,-1.6,1.15,-5.4,1.1],{time:1080}],
  asmr:[6,[.45,1.5,.35,-.1,.95,-.65,1.05],{mode:8,guest:9,time:1380,weather:1}],
  daily:[1,[-.3,1.62,.5,.15,1.15,-.9,1.2],{mode:10,guest:16,time:420}]
}
if(run('modes')){
  const rig=await studio(1280,720)
  for(const [key,[id,view,o]] of Object.entries(scenes)){
    await rig.location(id,{frames:150,...o})
    await sharp(await rig.frame(view,0,'image/png')).webp({quality:82}).toFile('web/media/mode-'+key+'.webp')
  }
  await rig.close()
}

if(run('panos')){
  const size=1024,W=3072,H=1536,eye=[.35,1.58,-2.35],D=Math.PI/2
  // Four walls and near-vertical caps. The camera stops just short of straight up.
  const views=[[0,0],[D,0],[2*D,0],[3*D,0],[0,1.5],[0,-1.5]]
  const rig=await studio(size,size)
  for(let id=0;id<12;id++){
    await rig.location(id,setup(id))
    const faces=[]
    for(const [yaw,p] of views){
      const d=[Math.sin(yaw)*Math.cos(p),Math.sin(p),-Math.cos(yaw)*Math.cos(p)]
      const {data}=await sharp(await rig.frame([...eye,...d.map((k,i)=>k+eye[i]),D],0,'image/png')).removeAlpha().raw().toBuffer({resolveWithObject:true})
      faces.push({d,data,r:[Math.cos(yaw),0,Math.sin(yaw)],u:[-Math.sin(yaw)*Math.sin(p),Math.cos(p),Math.cos(yaw)*Math.sin(p)]})
    }
    const out=Buffer.alloc(W*H*3)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const a=(x+.5)/W*2*Math.PI-Math.PI,b=Math.PI/2-(y+.5)/H*Math.PI
      const v=[Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)]
      let best=null,most=-1
      for(const f of faces){const n=v[0]*f.d[0]+v[1]*f.d[1]+v[2]*f.d[2];if(n>most){most=n;best=f}}
      const u=(v[0]*best.r[0]+v[2]*best.r[2])/most,t=(v[0]*best.u[0]+v[1]*best.u[1]+v[2]*best.u[2])/most
      const px=Math.max(0,Math.min(size-1.001,(u*.5+.5)*size-.5)),py=Math.max(0,Math.min(size-1.001,(.5-t*.5)*size-.5))
      const i=Math.floor(px),j=Math.floor(py),fx=px-i,fy=py-j,k=(j*size+i)*3,o=(y*W+x)*3,s=best.data
      for(let c=0;c<3;c++)out[o+c]=(s[k+c]*(1-fx)+s[k+3+c]*fx)*(1-fy)+(s[k+size*3+c]*(1-fx)+s[k+size*3+3+c]*fx)*fy
    }
    await sharp(out,{raw:{width:W,height:H,channels:3}}).webp({quality:74}).toFile('web/media/pano-'+id+'.webp')
  }
  await rig.close()
}
