import {createServer} from 'node:http'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {statSync,createReadStream,writeFileSync} from 'node:fs'
import {resolve,extname,join,sep} from 'node:path'
import {fonts} from './files.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webmanifest':'application/manifest+json','.json':'application/json','.woff2':'font/woff2','.wasm':'application/wasm','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.md':'text/plain','.txt':'text/plain','.mp3':'audio/mpeg','.mp4':'video/mp4','.webm':'video/webm','.ico':'image/x-icon'}
export function createSite({dist=false,test=false}={}) {
  if(!dist) {
    const folder=join(root,'.work/fonts')
    const css=fonts(folder)
    writeFileSync(join(folder,'fonts.css'),css)
  }
  const routes=dist?[]:[['/engine/','vendor/blood-xr/host'],['/content/','content'],['/fonts/','.work/fonts'],['/bloodmart.wasm','builds/bloodmart.wasm'],['/build.json','builds/manifest.json']]
  if(test)routes.push(['/testing/','tests'],['/iwer/','node_modules/iwer'])
  routes.push(['/',dist?'dist':'web'])
  return createServer((request,response)=>{
    try{
      let path=decodeURIComponent(new URL(request.url,'http://localhost').pathname)
      if(path.endsWith('/'))path+='index.html'
      const [prefix,folder]=routes.find(([key])=>key.endsWith('/')?path.startsWith(key):path===key)
      const base=resolve(root,folder)
      const file=resolve(base,path.slice(prefix.length))
      if((file!==base&&!file.startsWith(base+sep))||file.includes('/.git'))throw Error('Off site')
      const {size}=statSync(file)
      const range=request.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      const start=range?Number(range[1]):0
      const end=range?.[2]?Math.min(size-1,Number(range[2])):size-1
      if(range&&(start>=size||end<start)){response.writeHead(416,{'Content-Range':'bytes */'+size});response.end();return}
      response.writeHead(range?206:200,{
        'Content-Type':mime[extname(file)]||'application/octet-stream','Accept-Ranges':'bytes',
        'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Length':end-start+1,
        ...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})
      })
      if(!size||request.method==='HEAD')response.end()
      else createReadStream(file,{start,end}).on('error',()=>response.destroy()).pipe(response)
    }catch{response.writeHead(404);response.end('Off the clock')}
  })
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href) {
  const port=Number(process.env.PORT)||4173
  createSite({dist:process.argv.includes('--dist'),test:process.argv.includes('--test')}).listen(port,'127.0.0.1',()=>console.log('Bloodmart on http://127.0.0.1:'+port))
}
