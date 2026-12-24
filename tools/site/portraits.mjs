// Photograph the regulars for the corkboard. They are the shipped models under
// the shop's own lights. Run after changing the cast, clothes or lighting.
import {studio} from './studio.mjs'
import {people} from '../../content/people.mjs'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
const SIZE=192
const rig=await studio(960,960)
const cells=[]
for(const who of people){
  const y=1.063*who.height-.2
  await rig.location(who.id%12,{mode:3,guest:who.id,weather:0,frames:112})
  const lean=[-.05,.04,0,-.03][who.id%4]
  const png=await rig.frame([.1+lean*2,y+.02,-.5,-.046,y-.02,-1.4,.62],0,'image/png')
  cells.push({input:await sharp(png).extract({left:211,top:180,width:538,height:538}).resize(SIZE,SIZE).modulate({saturation:1.08,brightness:1.06}).png().toBuffer(),left:who.id%6*SIZE,top:Math.floor(who.id/6)*SIZE})
}
await rig.close()
const sheet=await sharp({create:{width:SIZE*6,height:SIZE*4,channels:3,background:'#222'}}).composite(cells).webp({quality:84}).toBuffer()
writeFileSync('web/art/regulars.webp',sheet)
console.log('✓ '+cells.length+' portraits, '+sheet.length+' bytes')
