// Film the shipped game for the site and the trailer. The clerk is the same
// emulated headset player the tests use, at a human tempo. Time is ours: each
// frame waits for the last to be written, and the game's own sound is rendered
// offline in step with it, so the result doesn't depend on this machine.
// node tools/site/film.mjs [modes] [trailer] [clip names…] [publish] [cut]
import {spawn} from 'node:child_process'
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {environment,errors} from '../../tests/support.mjs'
import {iwer,rig} from '../../tests/xr.mjs'
import {student} from '../../tests/student.mjs'
import {Q,S,PH,A,EV,O,T,PAY,WORDS} from '../../dist/game/ids.js'

const FPS=30,OUT='.work/film'
mkdirSync(OUT,{recursive:true})

function clock(){
  const raf=requestAnimationFrame.bind(window),now=performance.now.bind(performance)
  let at=null,queue=[],id=1e6
  performance.now=()=>at??now()
  window.requestAnimationFrame=f=>{if(at===null)return raf(f);queue.push([++id,f]);return id}
  const cancel=cancelAnimationFrame.bind(window)
  window.cancelAnimationFrame=n=>{queue=queue.filter(q=>q[0]!==n);cancel(n)}
  window.hold=()=>{at=now()}
  const port=new MessageChannel(),waiting=[]
  port.port1.onmessage=()=>waiting.shift()()
  const breathe=()=>new Promise(r=>{waiting.push(r);port.port2.postMessage(0)})
  window.beat=async ms=>{
    at+=ms
    const list=queue;queue=[]
    for(const [,f] of list)f(at)
    // Read the picture before the browser clears it.
    const shot=window.wanted&&document.querySelector('canvas').toDataURL('image/jpeg',.95)
    await breathe()
    return shot
  }
  // Sound goes to a tape as long as the clip.
  window.AudioContext=function(){
    const c=window.tape=new OfflineAudioContext(2,Math.ceil(window.seconds*48000),48000)
    window.rollTape=c.resume.bind(c)
    c.resume=()=>Promise.resolve()
    const make=c.createBufferSource.bind(c)
    c.createBufferSource=()=>{
      const s=make(),start=s.start.bind(s)
      // The radio also plays full-length records between its looping sets.
      s.start=(...a)=>{if(window.rolling||s.loop||s.buffer?.duration>30)start(...a);else s.stop=()=>{}}
      return s
    }
    return c
  }
}

export async function film(env,name,{mode='career',seconds=6,skip=0,tempo=3.6,size=[1280,720],site,before,during,look,pins=false,idle=0,fov=1.22}){
  const page=await env.browser.newPage({viewport:{width:size[0],height:size[1]}}),faults=errors(page)
  const video=OUT+'/'+name+'.mp4',sound=OUT+'/'+name+'.wav'
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p',video],{stdio:['pipe','inherit','inherit']})
  let first
  try{
    await page.exposeBinding('develop',(_,data)=>{
      const b=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
      first??=b
      return new Promise(r=>ff.stdin.write(b,r))
    })
    await page.addInitScript(()=>localStorage.setItem('bloodmart/1/trained','1'))
    await page.addInitScript({content:'window.seconds='+seconds+';('+clock.toString()+')();'+iwer+';('+rig.toString()+')(false);('+student.toString()+')('+JSON.stringify({Q,S,PH,WORDS})+');('+props.toString()+')()'})
    await page.goto(env.url+'/play.html?mode='+mode+(site===undefined?'':'&site='+site))
    await page.locator('#vr').click()
    await page.waitForFunction(()=>window.stereo>10,null,{polling:100})
    await page.evaluate(async({ids,before,skip,idle,fov,pins})=>{
      Object.assign(window,ids)
      device.fovy=fov
      other.position.set(-.3,.9,-.12)
      for(let i=0;i<skip;i++)await study()
      if(before)await eval('('+before+')')()
      // Hints are for new clerks. Signs stay when the shot has to travel.
      if(!pins)stage({[S.COACH]:2})
      await waitViews(20+idle)
      await new Promise(r=>setTimeout(r,900))
      hold()
      await new Promise(r=>setTimeout(r,150))
    },{ids:{Q,S,PH,A,EV,O,T,PAY},before:before?.toString(),skip,idle,fov,pins})
    const wav=await page.evaluate(async({during,seconds,tempo,look,FPS})=>{
      const frames=Math.round(seconds*FPS)
      window.tempo=tempo
      let over=false,yaw=0,tip=-.2,spot=[0,0]
      ;(async()=>{
        if(during)await eval('('+during+')')()
        else while(!over)await study()
      })().catch(e=>console.error(e.stack))
      // A head follows the hand a little and never holds perfectly still.
      const nod=k=>{
        const t=k/FPS,p=window.hand.position,goal=window.gaze??look??[p.x*.62,.55+p.y*.52,-1.15]
        const dx=goal[0],dy=goal[1]-1.6,dz=goal[2]
        yaw+=(-Math.atan2(dx,-dz)-yaw)*.045
        tip+=(Math.atan2(dy,Math.hypot(dx,dz))-tip)*.045
        const y=yaw+.006*Math.sin(t*1.1),x=tip+.005*Math.sin(t*1.7+1)
        device.quaternion.set(Math.cos(y/2)*Math.sin(x/2),Math.sin(y/2)*Math.cos(x/2),-Math.sin(y/2)*Math.sin(x/2),Math.cos(y/2)*Math.cos(x/2))
        spot=spot.map((n,i)=>n+((window.stand?.[i]??0)-n)*.05)
        device.position.set(spot[0]+.006*Math.sin(t*.9),1.6+.004*Math.sin(t*1.9),spot[1])
      }
      for(let i=0;i<120;i++)nod(0)
      for(let i=0;i<6;i++)await beat(1000/90)
      window.rolling=true
      const frame=async k=>{
        nod(k)
        await beat(1000/90);await beat(1000/90)
        window.wanted=true
        const shot=await beat(1000/90)
        window.wanted=false
        await develop(shot)
      }
      const tape=window.tape
      for(let k=0;k<frames;k++){
        const at=Math.ceil((k/FPS*48000+1)/128)*128/48000
        if(at<seconds)tape.suspend(at).then(()=>frame(k)).then(()=>rollTape())
      }
      const buffer=await tape.startRendering()
      over=true
      const n=buffer.length,out=new Int16Array(n*2),l=buffer.getChannelData(0),r=buffer.getChannelData(1)
      for(let i=0;i<n;i++){out[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;out[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}
      let s='';const b=new Uint8Array(out.buffer)
      for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768))
      return btoa(s)
    },{during:during?.toString(),seconds,tempo,look,FPS})
    const pcm=Buffer.from(wav,'base64'),head=Buffer.alloc(44)
    head.write('RIFF',0);head.writeUInt32LE(36+pcm.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16)
    head.writeUInt16LE(1,20);head.writeUInt16LE(2,22);head.writeUInt32LE(48000,24);head.writeUInt32LE(192000,28)
    head.writeUInt16LE(4,32);head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(pcm.length,40)
    writeFileSync(sound,Buffer.concat([head,pcm]))
    if(faults.length)console.warn(name,faults.slice(0,3))
    return {video,sound,first}
  }finally{
    ff.stdin.end()
    await new Promise(r=>ff.on('close',r))
    await page.close()
  }
}

// Helpers for setting a scene, run inside the page before the camera rolls.
function props(){
  window.gaze=null
  window.rest=async()=>{
    // Back over the counter first, clear of anything that answers a touch.
    for(const b of [[.12,1.3,-.08],[.42,1.05,.12]]){
      const p=hand.position,a=[p.x,p.y,p.z]
      for(let i=1;i<=22;i++){const t=i/22,f=t*t*(3-2*t);point(...a.map((k,j)=>k+(b[j]-k)*f));await waitViews(1)}
    }
  }
  window.guest=n=>({[S.SHOPPER]:n,[S.STATION]:3,[S.PROBLEM]:-1,[S.LOTTO]:0,[S.PUMP]:0,[S.INCIDENT]:-1,[S.RESTRICTED]:0,[S.VIEW_ID]:0,[S.CARD_EXPIRED]:0,[S.PATIENCE]:9000,[S.MAX_WAIT]:9000})
  window.until=async(...ids)=>{for(let i=0;i<40&&!ids.includes(look().id);i++)await study();return ids.includes(look().id)}
  // The clock on the wall, in minutes after midnight.
  window.clockTo=(minutes,ticks=4200/480)=>({[S.TIME_OF_DAY]:minutes,[S.ELAPSED]:Math.ceil((minutes+120)%1440*ticks)})
}
// What each mode is about, shown by doing it.
export const MODES={
  career:{mode:'career',site:0,skip:2,seconds:8},
  night:{mode:'night',site:5,seconds:9,before:async()=>{
    await study();stage({...clockTo(150),[S.WEATHER]:1,[S.METHOD]:PAY.cash});await until(Q.cash)},
    during:async()=>{gaze=[.05,1.2,-1];await study();gaze=[.06,.86,-.62];while(true)await study()}},
  rush:{mode:'rush',site:2,seconds:8,tempo:1.9,before:async()=>{await study();stage({[S.METHOD]:PAY.card,[S.CARD_EXPIRED]:0});await until(Q.scan);await waitViews(150)}},
  chaos:{mode:'chaos',site:7,seconds:8,before:async()=>{
    await study();await study();stage({[S.INCIDENT]:EV.animal,[S.INCIDENT_TIME]:0});await waitViews(60)},
    during:async()=>{await waitViews(35);while(true)await study()}},
  stock:{mode:'stock',site:8,seconds:8,pins:true,before:async()=>{await until(Q.stock)}},
  horror:{mode:'horror',site:11,seconds:8,before:async()=>{
    await study();stage({...clockTo(180),[S.WEATHER]:1,[S.INCIDENT]:EV.ghost,[S.INCIDENT_TIME]:0});await waitViews(30)},
    during:async()=>{gaze=[-.5,1.3,-1.1];await waitViews(25);await study();gaze=[-1.1,1.5,-1];await waitViews(30);await study();gaze=null;while(true)await study()}},
  gas:{mode:'gas',site:10,seconds:7,before:async()=>{
    await study();stage({...clockTo(1230),[S.PUMP]:2,[S.GALLONS]:9,[S.FUEL]:3420,[S.PRICE_LOCK]:0,[S.PROBLEM]:-1,[S.LOTTO]:0,[S.RESTRICTED]:0,[S.INCIDENT]:-1});await waitViews(10)},
    during:async()=>{gaze=[.95,1.05,-.75];await waitViews(35);await study();await waitViews(20);gaze=null;while(true)await study()}},
  sandbox:{mode:'sandbox',site:4,seconds:9,before:async()=>{await study();point(.3,.7,-.1);stage({[S.ZONE]:1});await waitViews(30)},
    during:async()=>{gaze=[0,1.45,-1.15];other.updateAxes('thumbstick',0,-.42);await waitViews(75);gaze=[-.5,1.4,-1.1];await waitViews(20);gaze=[.7,1.35,-1.1];await new Promise(()=>{})}},
  asmr:{mode:'asmr',site:6,seconds:9,tempo:4.6,before:async()=>{await study();stage({...clockTo(1380),[S.WEATHER]:1})}},
  daily:{mode:'daily',site:1,seconds:8,before:async()=>{await study();stage({[S.METHOD]:PAY.card,[S.CARD_EXPIRED]:0});await until(Q.scan);await waitViews(60)}}
}
// The trailer, cut to the bossa on the store radio. Lengths are in beats.
const BEAT=60/126
export const SHOTS=[
  {name:'open',beats:12,site:0,look:[-.3,1.3,-1.1],before:async()=>{stage({...clockTo(1335),[S.STATION]:3,[S.WEATHER]:1});await waitViews(20)},
    during:async()=>{gaze=[-1.1,1.45,-1.1];await waitViews(45);gaze=[-.55,1.15,-1.1];await waitViews(12);await study();gaze=[.05,1.36,-1.1];await rest();await new Promise(()=>{})}},
  {name:'scan',line:'Scan it. Bag it.',beats:8,site:0,tempo:2.5,before:async()=>{await study();stage({[S.STATION]:3,[S.WEATHER]:1});await waitViews(150)}},
  {name:'cash',line:'Count every penny.',beats:10,mode:'asmr',site:6,tempo:1.9,before:async()=>{await study();stage({...guest(20),[S.METHOD]:PAY.cash,[S.WEATHER]:1});await until(Q.cash)},
    during:async()=>{gaze=[.05,1.2,-1];await study();gaze=[.06,.86,-.62];while(true)await study()}},
  {name:'raccoon',line:'Pay off the raccoon.',beats:8,mode:'chaos',site:7,tempo:2.6,look:[-.32,1.2,-1.1],before:async()=>{
    await study();stage({...guest(9),[S.INCIDENT]:EV.animal,[S.INCIDENT_TIME]:0});await waitViews(60)},during:async()=>{await waitViews(24);await study();await rest();await new Promise(()=>{})}},
  {name:'coffee',line:'Pour the coffee.',beats:8,mode:'night',site:3,tempo:2.1,pins:true,look:[.9,1.32,-.95],before:async()=>{
    await study();stage({...guest(15),[S.LINES]:1,[O.SKU]:33,[O.COOKED]:0});await until(Q.prepare)}},
  {name:'stock',line:'Fill the shelves.',beats:8,pins:true,mode:'stock',site:4,tempo:2.4,before:async()=>{stage({[S.STATION]:3});await until(Q.stock)}},
  {name:'rain',line:'No two nights alike.',beats:8,mode:'night',site:2,before:async()=>{await study();point(.34,.82,-.12);stage({...clockTo(60),...guest(12),[S.WEATHER]:1,[S.STORM]:1});gaze=[-1,1.45,-.5];stand=[-1.75,-1.45];await waitViews(5)},
    during:async()=>{await waitViews(100);gaze=[-1,1.45,-.72];stand=[-2,-1.55];await new Promise(()=>{})}},
  {name:'ghost',line:'Check camera three.',beats:8,mode:'horror',site:11,tempo:2.4,before:async()=>{await study();stage({...clockTo(180),[S.STATION]:3,[S.WEATHER]:1,...guest(18),[S.INCIDENT]:EV.ghost,[S.INCIDENT_TIME]:0});await waitViews(30)},
    during:async()=>{gaze=[-.8,1.4,-1.05];await waitViews(18);await study();gaze=[-1.05,1.52,-1];await waitViews(30);await study();await rest();await new Promise(()=>{})}},
  {name:'photo',line:'Win over the regulars.',beats:9,mode:'rush',site:3,tempo:1.9,before:async()=>{await study();stage({[S.STATION]:3,[S.METHOD]:PAY.card,[S.CARD_EXPIRED]:0});await until(Q.swipe);await waitViews(40)}}
]
const END=11

async function captions(env){
  const page=await env.browser.newPage({viewport:{width:1920,height:1080}})
  await page.goto(env.url+'/index.html')
  await page.evaluate(()=>document.fonts.ready)
  const draw=(html,file)=>page.evaluate(async html=>{
    document.body.innerHTML='<style>html,body{background:none!important;margin:0;overflow:hidden}*{animation:none!important}</style><div style="position:fixed;inset:0;">'+html+'</div>'
    await document.fonts.load('100px anton');await document.fonts.load('700 40px barlow-condensed')
    await Promise.all([...document.images].map(i=>i.decode()))
  },html).then(()=>page.screenshot({path:file,omitBackground:true}))
  for(const s of SHOTS)if(s.line)await draw('<div style="position:absolute;left:0;bottom:86px;padding:20px 62px 24px 84px;background:#ee2238;clip-path:polygon(0 0,100% 0,calc(100% - 34px) 100%,0 100%);color:#fff0ca;font:400 76px/1 anton,sans-serif;text-transform:uppercase;letter-spacing:.012em">'+s.line+'</div>',OUT+'/line-'+s.name+'.png')
  await draw('<img src="./art/bloodmart.webp" style="position:absolute;max-width:none;height:1190px;left:-330px;top:-60px"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b0b1cf2 0 27%,#0b0b1c00 62%)"></div><img src="./art/night-shift.svg" style="position:absolute;left:112px;top:180px;width:640px"><div style="position:absolute;left:118px;top:706px;color:#ffc13b;font:700 50px/1.2 barlow-condensed;letter-spacing:.05em;text-transform:uppercase">Free to play in your browser</div><div style="position:absolute;left:118px;top:776px;color:#fff0ca;font:700 36px/1.3 barlow-condensed;letter-spacing:.04em;text-transform:uppercase">VR headset · Desktop · Mobile</div>',OUT+'/end.png')
  // The cover is a real frame with the logotype on it.
  await ffmpeg(['-ss','1.35','-i',OUT+'/shot-raccoon.mp4','-frames:v','1',OUT+'/cover.png'])
  const frame='data:image/png;base64,'+readFileSync(OUT+'/cover.png','base64')
  await draw('<img src="'+frame+'" style="position:absolute;max-width:none;width:2350px;left:-20px;top:-130px"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b0b1cf5 0 18%,#0b0b1c00 52%)"></div><img src="./art/night-shift.svg" style="position:absolute;left:70px;top:270px;width:610px">',OUT+'/cover.png')
  await sharp(OUT+'/cover.png').webp({quality:84}).toFile('web/media/cover.webp')
  // The radio plays the same song it plays in the store.
  const song=await page.evaluate(async()=>{
    const {broadcast}=await import('./game/synth.js'),b=await broadcast(1),d=b.getChannelData(0),out=new Int16Array(d.length)
    for(let i=0;i<d.length;i++)out[i]=Math.max(-1,Math.min(1,d[i]))*32767
    let s='';const u=new Uint8Array(out.buffer)
    for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768))
    return [btoa(s),b.sampleRate]
  })
  writeFileSync(OUT+'/song.raw',Buffer.from(song[0],'base64'))
  await page.close()
  return song[1]
}
const ffmpeg=args=>new Promise((ok,no)=>spawn('ffmpeg',['-y','-loglevel','error',...args],{stdio:'inherit'}).on('close',c=>c?no(Error('ffmpeg '+c)):ok()))
async function cut(rate){
  const input=[],graph=[],v=[],a=[],end=END*BEAT
  SHOTS.forEach((s,i)=>{
    const long=s.beats*BEAT
    input.push('-i',OUT+'/shot-'+s.name+'.mp4','-i',OUT+'/shot-'+s.name+'.wav')
    if(s.line)input.push('-loop','1','-t',String(long),'-i',OUT+'/line-'+s.name+'.png')
  })
  let n=0
  SHOTS.forEach((s,i)=>{
    const long=s.beats*BEAT,at=n
    n+=s.line?3:2
    graph.push('['+at+':v]fps=30,trim=0:'+long+',setpts=PTS-STARTPTS'+(s.line?'[b'+i+'];['+(at+2)+':v]format=rgba[c'+i+"];[b"+i+'][c'+i+"]overlay=x='-W*pow(max(0,1-t/0.32),3)':y=0:shortest=1":'')+(i?'':',fade=t=in:d=0.6')+',setsar=1[v'+i+']')
    graph.push('['+(at+1)+':a]atrim=0:'+long+',asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st='+(long-.12)+':d=0.12[a'+i+']')
    v.push('[v'+i+'][a'+i+']')
  })
  input.push('-loop','1','-t',String(end),'-i',OUT+'/end.png','-f','lavfi','-t',String(end),'-i','anullsrc=r=48000:cl=stereo','-f','s16le','-ar',String(rate),'-ac','1','-i',OUT+'/song.raw')
  const total=SHOTS.reduce((t,s)=>t+s.beats*BEAT,0)+end
  graph.push("["+n+":v]fps=30,scale=1997:1123,crop=1920:1080:x='38*(1-t/"+end+")':y=20,format=yuv420p,setsar=1,fade=t=in:d=0.35,fade=t=out:st="+(end-.7)+":d=0.7[v9x]")
  graph.push(v.join('')+'[v9x]['+(n+1)+':a]concat=n='+(SHOTS.length+1)+':v=1:a=1[video][floor]')
  const start=SHOTS[0].beats*BEAT-8*BEAT
  graph.push('['+(n+2)+':a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=1.0,adelay='+Math.round(start*1000)+':all=1,atrim=0:'+total+',afade=t=in:st='+start+':d=1.2,afade=t=out:st='+(total-1.6)+':d=1.6[song]')
  graph.push('[floor]volume=1.5[fx];[fx][song]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[audio]')
  await ffmpeg([...input,'-filter_complex',graph.join(';'),'-map','[video]','-map','[audio]','-c:v','libx264','-preset','slow','-crf','26','-maxrate','2800k','-bufsize','7M','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-t',String(total),OUT+'/trailer.mp4'])
  copyFileSync(OUT+'/trailer.mp4','web/media/trailer.mp4')
  return total
}
if(import.meta.url==='file://'+process.argv[1]){
  const env=await environment({dist:true}),wanted=process.argv.slice(2),all=!wanted.length
  const jobs=[
    ...Object.entries(MODES).filter(([k])=>all||wanted.includes('modes')||wanted.includes(k)).map(([k,o])=>['mode-'+k,o]),
    ...SHOTS.filter(s=>all||wanted.includes('trailer')||wanted.includes(s.name)).map(s=>['shot-'+s.name,{...s,seconds:s.beats*BEAT+.1,size:[1920,1080],fov:s.fov??1.12}])
  ]
  try{
    // Three at a time is as many as a laptop films without crowding itself.
    await Promise.all([0,1,2].map(async()=>{
      for(let j;j=jobs.shift();){
        const t=Date.now()
        try{await film(env,...j);console.log(j[0],Math.round((Date.now()-t)/1000)+'s')}
        catch(e){console.error(j[0],e.message);process.exitCode=1}
      }
    }))
    if(all||wanted.includes('publish')){
      mkdirSync('web/media',{recursive:true})
      await Promise.all(Object.keys(MODES).map(async k=>{
        const clip=OUT+'/mode-'+k+'.mp4'
        await ffmpeg(['-i',clip,'-an','-c:v','libx264','-preset','slow','-crf','29','-maxrate','2M','-bufsize','4M','-pix_fmt','yuv420p','-movflags','+faststart','web/media/mode-'+k+'.mp4'])
        await ffmpeg(['-i',clip,'-frames:v','1',OUT+'/'+k+'.png'])
        await sharp(OUT+'/'+k+'.png').webp({quality:80}).toFile('web/media/mode-'+k+'.webp')
      }))
    }
    if(all||wanted.includes('trailer')||wanted.includes('cut'))console.log('trailer',(await cut(await captions(env))).toFixed(1)+'s')
  }finally{await env.close()}
}
