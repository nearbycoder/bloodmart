import {fileURLToPath} from 'node:url'
import {readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {copy,list,fonts,fingerprints} from './files.mjs'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
await import('./content.mjs')
const release=JSON.parse(readFileSync('builds/manifest.json','utf8'))
if(JSON.stringify(release)!==JSON.stringify(fingerprints())) throw new Error('The Blood sources and WebAssembly are out of sync. Run npm run compile.')
const target='dist'
rmSync(target,{recursive:true,force:true})
for(const [source,dest] of [['web',''],['content','content'],['vendor/blood-xr/host','engine']]) {
  for(const file of list(source)) copy(join(source,file),join(target,dest,file))
}
copy('vendor/blood-xr/LICENSE',target+'/engine/LICENSE.txt')
copy('LICENSE',target+'/LICENSE.txt')
copy('builds/bloodmart.wasm',target+'/bloodmart.wasm')
copy('builds/manifest.json',target+'/build.json')
writeFileSync(target+'/fonts/fonts.css',fonts(target+'/fonts'))
writeFileSync(target+'/.nojekyll','')
console.log('Bloodmart • static build ready in dist')
