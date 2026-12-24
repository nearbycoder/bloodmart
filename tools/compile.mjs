import {fingerprints} from './files.mjs'
import {spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {delimiter, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const extra = [join(homedir(),'.blood/bin'),'/opt/homebrew/opt/lld@22/bin','/opt/homebrew/opt/lld/bin','/usr/local/opt/lld/bin'].filter(existsSync)
const env = {...process.env, PATH:[process.env.PATH,...extra].join(delimiter)}
mkdirSync('builds',{recursive:true})
function run(...args) {
  const job = spawnSync(process.env.BLOOD || 'blood', args, {env,stdio:'inherit'})
  if (job.error) throw job.error
  if (job.status !== 0) process.exit(job.status ?? 1)
}
if (existsSync('tools/content.mjs')) await import('./content.mjs')
if (process.argv.includes('--test')) run('test','game')
else {
  const target='builds/bloodmart.wasm'
  run('build','game','--target','wasm32-unknown-unknown','--emit','cdylib',
      ...(process.argv.includes('--symbols')?['--symbols']:[]),'-o',target+'.next')
  const bytes=readFileSync(target+'.next')
  if (!WebAssembly.validate(bytes)) throw new Error('Bad WebAssembly')
  renameSync(target+'.next',target)
  writeFileSync('builds/manifest.json',JSON.stringify(fingerprints(),null,2)+'\n')
  console.log('Bloodmart' ,bytes.length,'bytes,',gzipSync(bytes).length,'bytes compressed')
}
