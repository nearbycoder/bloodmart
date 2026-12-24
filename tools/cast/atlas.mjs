// Build the cast's material atlas in UV space. Only the face island and two
// hand islands of the MakeHuman core textures are used. The suits are fitted
// to the same vertices as the skin in build.py. Four pixels separate charts.
import {screenprint,teeNumbers} from './prints.mjs'
import sharp from 'sharp'
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {people} from '../../content/people.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../..',import.meta.url)))
const roles=JSON.parse(readFileSync('tools/cast/roles.json'))
const textures={},images=[],W=3584,H=3072
const dir='.work/sys/'
const region=(x,y,w,h)=>[x,y,x+w,y+h]
const cropFace=[.632,.139,.999,.825],cropHands=[.35,.002,.77,.208]
let count=0,smallCount=0
const base=[...new Set(roles.map(([body,age,shape])=>age+'_'+shape+'_'+body))]
function cell(size=512){
  const i=size===512?count++:smallCount++
  const x=(i%(W/size))*size,y=Math.floor(i/(W/size))*size+(size===512?0:2048)
  if(x+size>W||y+size>H||(size===512&&y>=2048))throw Error('Atlas full')
  return region(x,y,size,size)
}
async function tile(name,src,region,uv=[0,0,1,1],ao) {
  let [x,y,x2,y2]=region
  const w=x2-x-6,h=y2-y-6
  const s=sharp(dir+src)
  const {width,height}=await s.metadata()
  const left=Math.floor(uv[0]*width),top=Math.floor((1-uv[3])*height)
  const crop={left,top,width:Math.floor((uv[2]-uv[0])*width),height:Math.floor((uv[3]-uv[1])*height)}
  s.extract(crop).resize(w,h,{fit:'fill'})
  if(ao){
    const material=await sharp(dir+ao).resize(w,h,{fit:'fill'}).removeAlpha().linear(.56,112).png().toBuffer()
    s.composite([{input:material,blend:'multiply'}])
  }
  const input=await s.png().toBuffer()
  images.push({input,left:x+3,top:y+3})
  textures[name]={src,uv,rect:[(x+3.5)/W,(y+3.5)/H,(w-1)/W,(h-1)/H]}
}
for(const skin of base){
  const folder='skins/'+skin+'/'
  const file=folder+readdirSync(dir+folder).find(f=>f.endsWith('.png'))
  await tile(skin,file,cell(),cropFace)
  await tile(skin+'/hands',file,cell(256),cropHands)
}
async function asset(kind,part,size=512) {
  const folder=kind+'/'+part+'/'
  const files=readdirSync(dir+folder)
  const mat=readFileSync(dir+folder+files.find(f=>f.endsWith('.mhmat')),'utf8')
  const diffuse=mat.match(/^diffuseTexture\s+(\S+)/m)[1]
  const ao=mat.match(/^aomapTexture\s+(\S+)/m)?.[1]
  await tile(part,folder+diffuse,cell(size),undefined,ao?folder+ao:null)
}
for(const suit of new Set(roles.map(r=>r[5])))await asset('clothes',suit)
for(const h of new Set(roles.map(r=>r[6]).filter(Boolean)))await asset('hair',h,256)
for(const item of ['shoes01','shoes02','shoes05','fedora01'])await asset('clothes',item,256)
for(const [k,f] of [['teeth','teeth_base'],['eyelashes','eyelashes01'],['eyebrows','eyebrow001'],['eyebrows','eyebrow005']])await asset(k,f,256)
for(const eye of ['green','grey','brown','blue'])await tile(eye,'eyes/materials/'+eye+'_eye.png',cell(256))
for(const number of teeNumbers){
  const [x,y]=cell(256)
  images.push({input:screenprint(number),left:x,top:y})
  textures['print'+number]={uv:[0,0,1,1],rect:[(x+3)/W,(y+3)/H,250/W,250/H]}
}
const [sx,sy]=cell(256)
images.push({input:{create:{width:112,height:112,channels:4,background:'#fff'}},left:sx,top:sy})
textures.flat={uv:[0,0,1,1],rect:[(sx+60)/W,(sy+60)/H,0,0]}
mkdirSync('web/cast',{recursive:true})
await sharp({create:{width:W,height:H,channels:4,background:'#0000'}}).composite(images)
  .webp({quality:93,alphaQuality:95,smartSubsample:true,effort:5}).toFile('web/cast/cast.webp')
writeFileSync('.work/atlas.json',JSON.stringify({textures,people},null,2))
console.log('Packed',images.length,'materials using',count,'primary and',smallCount,'secondary squares')
