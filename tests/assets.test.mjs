import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parseCast} from '../dist/game/cast.js'
import {people} from '../content/people.mjs'
import {products,stations,departments,families} from '../content/catalog.mjs'
import {locations,modes,events,staff} from '../content/world.mjs'
import {cues} from '../content/rules.mjs'
import * as id from '../web/game/ids.js'
import {fingerprints} from '../tools/files.mjs'

test('all game data and shipped WebAssembly belong to the same release',()=>{
  assert.deepEqual(JSON.parse(readFileSync('dist/build.json','utf8')),fingerprints())
  for(const [list,n] of [[products,id.PRODUCTS],[people,id.PEOPLE],[locations,id.SITES],[events,id.EVENTS],[modes,id.MODES],[staff,id.STAFF]]) {
    assert.equal(list.length,n)
    assert.equal(new Set(list.map(x=>x.name)).size,n)
    list.forEach((x,i)=>assert.equal(x.id,i))
  }
  assert.equal(new Set(products.map(p=>p.barcode)).size,products.length)
  for(const p of products){
    assert.match(p.barcode,/^[0-9]{12}$/)
    assert.ok(stations[p.station]&&departments[p.dept]&&families[p.family])
    assert.ok(p.grams>0&&p.life>0&&p.price>p.cost&&p.cost>0)
    assert.ok(p.popularity>0&&p.popularity<=100&&p.availability>0&&p.availability<=100)
  }
  for(const branch of locations){
    assert.ok(events[id.EV[branch.local]])
    for(const who of branch.crowd)assert.ok(people[who])
  }
  for(const name of [...cues.slice(1),'rain','cooler']){
    assert.ok(readFileSync('dist/sound/'+name+'.mp3').length>500,'empty cue '+name)
  }
})

// Exercise the real binary meshes (including the distant index stream).
// Validate bones and cross-sections on both sides. This catches a fitting
// mistake that passed head-and-shoulders snapshots but hid legs under shorts.
test('all customers and staff have continuous limbs at both levels of detail',()=>{
  const stats=JSON.parse(readFileSync('dist/cast/models.json','utf8'))
  assert.equal(stats.length,people.length+staff.length)
  for(const [role,record] of stats.entries()){
    const file=readFileSync('dist/cast/'+role+'.bmc')
    const raw=gunzipSync(file)
    const data=parseCast(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
    const {near,far,count,indices,attributes}=data
    assert.deepEqual([count,near/3,far/3,file.length],record)
    assert.ok(near>=far&&far>0&&count<65536)
    const shorts=new DataView(attributes.buffer,attributes.byteOffset,attributes.byteLength)
    for(let p=0;p<count*38;p+=38){
      assert.ok(attributes[p+14]<16&&attributes[p+15]<16&&attributes[p+16]<16&&attributes[p+17]<16)
      assert.equal(attributes[p+18]+attributes[p+19]+attributes[p+20]+attributes[p+21],255)
    }
    for(const [label,tri] of [['near',indices.subarray(0,near)],['far',indices.subarray(near)]]){
      const name='actor '+role+' '+label
      const bones=Array(16).fill(0)
      const sections=Array(28).fill(0)
      for(let i=0;i<tri.length;i+=3){
        const a=tri[i]*38,b=tri[i+1]*38,c=tri[i+2]*38
        assert.ok(Math.max(a,b,c)<attributes.length,name+' index')
        bones[attributes[a+14]]++
        const y1=shorts.getInt16(a+2,true)/15000
        const y2=shorts.getInt16(b+2,true)/15000
        const y3=shorts.getInt16(c+2,true)/15000
        const lo=Math.min(y1,y2,y3),hi=Math.max(y1,y2,y3)
        if(lo>.71||hi<.18)continue
        const side=shorts.getInt16(a,true)>0?14:0
        for(let j=0;j<14;j++){
          const level=.181+j*.04
          if(lo<=level&&level<hi)sections[side+j]++
        }
      }
      for(const j of [3,4,5,6,7,8,9,10,11,12,13,14,15])
        assert.ok(bones[j]>12,name+' missing joint '+j)
      sections.forEach((n,j)=>assert.ok(n>=4,name+' gap in leg '+Math.floor(j/14)+' at '+(181+j%14*40)+' mm'))
    }
  }
})

test('loader rejects truncated and oversized cast data',()=>{
  assert.throws(()=>parseCast(new ArrayBuffer(3)))
  const h=new Uint32Array([0x424d4331,65536,3,3])
  assert.throws(()=>parseCast(h.buffer),/Malformed/)
})

test('each glove has a continuous weighted hand, independent digits and a cuff',()=>{
  for(const side of ['l','r']){
    const raw=gunzipSync(readFileSync('dist/cast/glove-'+side+'.bmc'))
    const {attributes,indices,count,near}=parseCast(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
    const bones=Array(16).fill(0),surfaces=new Set()
    for(let v=0;v<count;v++){
      const p=v*38
      bones[attributes[p+14]]++
      surfaces.add(attributes[p+9])
      assert.equal(attributes[p+18]+attributes[p+19]+attributes[p+20]+attributes[p+21],255)
    }
    assert.ok(bones.every(n=>n>=5))
    for(const tag of [17,18,19,21,22])assert.ok(surfaces.has(tag))
    assert.ok(near/3>3000&&near/3<7500)
    assert.ok(indices.every(i=>i<count))
  }
})

test('Deputy Crumbs has a complete rig, more detailed fur close up and two eyes',()=>{
  const bytes=gunzipSync(readFileSync('dist/cast/crumbs.bmc'))
  const mesh=parseCast(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  const parts=Array(16).fill(0),eyes=new Set()
  assert.ok(mesh.near>mesh.far*3&&mesh.far>9000&&mesh.near<140000)
  assert.ok(mesh.indices.every(i=>i<mesh.count))
  const data=new DataView(mesh.attributes.buffer,mesh.attributes.byteOffset)
  for(let i=0;i<mesh.attributes.length;i+=38){
    parts[mesh.attributes[i+14]]++
    assert.equal(mesh.attributes.slice(i+18,i+22).reduce((a,b)=>a+b),255)
    if(mesh.attributes[i+9]===26)eyes.add(Math.sign(data.getInt16(i,true)))
  }
  assert.ok(parts.every(n=>n>10))
  assert.deepEqual(eyes,new Set([-1,1]))
})
