// The authoring files are hundreds of megabytes. Keep the compressed inputs in
// the ignored working directory. Nothing from an executable package is run.
import {mkdirSync,existsSync,readFileSync,symlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../..',import.meta.url)))
mkdirSync('.work',{recursive:true})
const rev='30c159e4632ce72a6c0c6ec9650987cf432608cc'
function get(zip,url,digest,files=[]){
  const path='.work/'+zip+'.zip'
  if(!existsSync(path))execFileSync('curl',['-fL','--retry','2',url,'-o',path],{stdio:'inherit'})
  if(createHash('sha256').update(readFileSync(path)).digest('hex')!==digest)throw new Error('Unexpected upstream file at '+url)
  execFileSync('unzip',['-qo',path,...files,'-d',zip==='mpfb'?'.work':'.work/sys'])
}
get('mpfb','https://codeload.github.com/makehumancommunity/mpfb2/zip/'+rev,
  'baf69086f830150770a4ff4cad5e57adaf5b8be35def8daf9b962b9528acb72a',
  ['3dobjs','targets','rigs/standard','mesh_metadata'].map(dir=>'*/src/mpfb/data/'+dir+'/*'))
if(!existsSync('.work/base'))symlinkSync('mpfb2-'+rev+'/src/mpfb/data','.work/base','dir')
get('system','https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip',
    'b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107')
