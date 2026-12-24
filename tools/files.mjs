import {readFileSync,readdirSync,existsSync,statSync,copyFileSync,mkdirSync} from 'node:fs'
import {join,extname,dirname} from 'node:path'
import {createHash} from 'node:crypto'
export function list(root) {
  return readdirSync(root,{recursive:true}).sort().filter(file=>statSync(join(root,file)).isFile() && !file.split('/').some(n=>n.startsWith('.')))
}
export function digest(files) {
  const hash=createHash('sha256')
  for(const file of files) hash.update(file+'\n').update(readFileSync(file)).update('\n')
  return hash.digest('hex')
}
export function fingerprints() {
  const source=['workspace.blood','package.lock',...['game','vendor/blood-xr/engine'].flatMap(dir=>list(dir).filter(f=>extname(f)==='.blood').map(f=>join(dir,f)))]
  return {compiler:'0.0.19',source:digest(source),wasm:digest(['builds/bloodmart.wasm'])}
}
const typefaces={'anton':[400],'archivo-black':[400],'barlow-condensed':[600,700,800,900],barlow:[500,600,700,800],'ibm-plex-mono':[500,600,700],shrikhand:[400]}
export function fonts(target) {
  mkdirSync(target,{recursive:true})
  const css=[]
  for(const [family,weights] of Object.entries(typefaces)) {
    const root='node_modules/@fontsource/'+family
    copyFileSync(join(root,'LICENSE'),join(target,family+'-LICENSE.txt'))
    for(const weight of weights) {
      const file=family+'-latin-'+weight+'-normal.woff2'
      copyFileSync(join(root,'files',file),join(target,file))
      css.push("@font-face{font-family:'"+family+"';src:url(./"+file+") format('woff2');font-weight:"+weight+";font-display:swap}")
    }
  }
  return css.join('\n')+'\n'
}
export function copy(source,dest) {
  if(!existsSync(source)) throw new Error('Missing '+source)
  mkdirSync(dirname(dest),{recursive:true})
  copyFileSync(source,dest)
}
