import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {createSite} from '../tools/dev.mjs'
export async function environment({dist=false}={}) {
  const server=createSite({dist,test:true})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port
  const paths=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/opt/google/chrome/chrome'].filter(Boolean)
  const executablePath=paths.find(existsSync)
  const args=['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']
  if(process.env.SOFTWARE_GL==='1')args.push('--use-angle=swiftshader')
  try {
    const browser=await chromium.launch({executablePath,headless:true,args})
    return {url,browser,close:async()=>{await browser.close();server.closeAllConnections();server.close()}}
  }catch(err){server.close();throw err}
}
export function errors(page) {
  const list=[]
  page.on('pageerror',err=>list.push(err.stack||err.message))
  page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('favicon.ico'))list.push(msg.text())})
  return list
}
