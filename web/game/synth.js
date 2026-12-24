// Original sound with no samples behind it: bells for the reader, coins for the
// tip jar, the shoppers' babble and three radio stations. Short sounds are
// rendered once at start-up. A station is rendered off the main thread the
// first time anyone tunes to it, then loops as an ordinary buffer.
const RATE=24000
const TAU=Math.PI*2

function pcm(ctx,seconds,fill){
  const buffer=ctx.createBuffer(1,Math.ceil(seconds*RATE),RATE),out=buffer.getChannelData(0)
  fill(out)
  let top=0
  for(const n of out)top=Math.max(top,Math.abs(n))
  const tail=Math.min(out.length,420),scale=.86/(top||1)
  for(let i=0;i<out.length;i++)out[i]*=scale*Math.min(1,(out.length-i)/tail)
  return buffer
}
const noise=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return seed/2147483648}
// A struck object is a handful of partials, each with its own ring.
function strike(ctx,seconds,partials,attack=.002){
  return pcm(ctx,seconds,out=>{
    for(const [hz,level,decay,delay=0] of partials)for(let i=Math.floor(delay*RATE),n=0;i<out.length;i++,n++){
      const t=n/RATE
      out[i]+=level*Math.min(1,t/attack)*Math.exp(-t/decay)*Math.sin(TAU*hz*t)
    }
  })
}
const note=n=>440*2**((n-69)/12)

// One syllable: a pulse at the pitch of the voice through three resonances,
// sliding in from where a consonant would leave the mouth.
const vowels=[[730,1090,2440],[530,1840,2480],[300,2290,3010],[570,840,2410],[330,870,2240],[500,1500,2500]]
const starts=[[.45,.7,1],[.6,1.35,1.05],[.5,1.2,.9],[.42,.55,.95],[.55,1.5,1.1]]
function syllable(ctx,index,rough){
  const rng=noise(977+index*131+rough*17),vowel=vowels[index%6],from=starts[index%5]
  const length=.15+.018*(index%4),base=rough?122:172
  return pcm(ctx,length+.05,out=>{
    const y1=[0,0,0],y2=[0,0,0]
    let phase=0,soft=0
    for(let i=0;i<out.length;i++){
      const t=i/RATE,f=t/length,glide=Math.min(1,t/.045)
      const hz=base*(1+.05*Math.sin(f*3.1)+(rough?.05*rng():.006*rng()))
      phase=(phase+hz/RATE)%1
      const pulse=(phase<.42?Math.sin(Math.PI*phase/.42)**2:0)-.2+rng()*(rough?.14:.035)
      soft+=.55*(pulse-soft)
      let sum=0
      for(let k=0;k<3;k++){
        const center=vowel[k]*(from[k]+(1-from[k])*glide),r=Math.exp(-Math.PI*(70+k*45)/RATE)
        const y=soft*(1-r)*3+2*r*Math.cos(TAU*center/RATE)*y1[k]-r*r*y2[k]
        y2[k]=y1[k];y1[k]=y
        sum+=y*[1,.72,.3][k]
      }
      out[i]=sum*Math.min(1,t/.012)*Math.min(1,Math.max(0,(length+.04-t)/.06))
    }
  })
}

export function tones(ctx){
  const rng=noise(41)
  const bank={
    // Tuned to C. The till climbs a pentatonic scale from here.
    chime:strike(ctx,.62,[[523.25,1,.17],[1046.5,.34,.1],[2093,.2,.045],[3139,.08,.02]]),
    chord:strike(ctx,1.5,[60,64,67,72,79].flatMap((n,i)=>[[note(n+12),.7,.42,i*.062],[note(n+24),.18,.2,i*.062]])),
    bell:strike(ctx,1.3,[[2093,1,.38],[2106,.5,.33],[5776,.3,.12],[8890,.13,.05]]),
    plink:strike(ctx,.28,[[3135,1,.06],[4710,.6,.04],[7030,.45,.022],[1480,.22,.03]],.0006),
    stamp:pcm(ctx,.24,out=>{for(let i=0;i<out.length;i++){const t=i/RATE;out[i]=Math.sin(TAU*(118-190*t)*t)*Math.exp(-t/.035)+rng()*.42*Math.exp(-t/.013)}}),
    shutter:pcm(ctx,1.05,out=>{
      let low=0
      for(let i=0;i<out.length;i++){
        const t=i/RATE,hit=t<.02?Math.exp(-t/.004):0,back=t>.085?Math.exp(-(t-.085)/.007):0
        const motor=t>.2&&t<.98?.11*Math.sin(TAU*(188+24*Math.sin(t*9))*t)*(1+.6*Math.sin(TAU*62*t))*Math.min(1,(t-.2)*22,(.98-t)*22):0
        low+=.5*(rng()-low)
        out[i]=low*(hit+back*.8)*1.7+motor+low*Math.abs(motor)*.9
      }
    }),
    // A rubber sole on vinyl: a soft slap, the weight behind it and a hint of squeak.
    step:pcm(ctx,.16,out=>{let a=0,b=0;for(let i=0;i<out.length;i++){const t=i/RATE;a+=.34*(rng()-a);b+=.05*(rng()-b);out[i]=a*Math.exp(-t/.011)*.8+b*3.4*Math.exp(-t/.034)+.55*Math.sin(TAU*(92-150*t)*t)*Math.exp(-t/.03)+a*.22*Math.exp(-(((t-.062)/.016)**2))}}),
    // Thunder: a crack that has lost its edge, then rolls of low noise.
    thunder:pcm(ctx,5.2,out=>{
      let a=0,b=0,c=0
      const rolls=[[.05,1,.5],[.62,.8,.75],[1.5,.95,.9],[2.5,.5,1.1],[3.3,.3,1.2]]
      for(let i=0;i<out.length;i++){
        const t=i/RATE,w=rng()
        a+=.018*(w-a);b+=.03*(a-b);c+=.16*(w-c)
        let env=0
        for(const [at,level,size] of rolls)if(t>at)env+=level*Math.min(1,(t-at)/.09)*Math.exp(-(t-at)/(size*.62))
        out[i]=(b*9+a*1.6)*env+c*.09*Math.exp(-t/.22)
      }
    }),
    whoosh:pcm(ctx,.45,out=>{let a=0;for(let i=0;i<out.length;i++){const f=i/out.length;a+=(.03+.22*Math.sin(f*Math.PI))*(rng()-a);out[i]=a*Math.sin(f*Math.PI)**2}}),
    dial:pcm(ctx,.42,out=>{for(let i=0;i<out.length;i++){const t=i/RATE;out[i]=rng()*.3*Math.sin(Math.min(1,t/.42)*Math.PI)*(1+Math.sin(t*170))+.4*Math.exp(-t/.004)*rng()+.16*Math.sin(TAU*(900+2400*t)*t)*Math.exp(-t/.13)}})
  }
  const talk={voice:[],grumble:[]}
  for(let i=0;i<11;i++){talk.voice.push(syllable(ctx,i,0));talk.grumble.push(syllable(ctx,i,1))}
  return {bank,talk}
}

// A short recording of a small tiled room, so nothing sounds pasted on.
export function room(ctx){
  const hz=ctx.sampleRate,rng=noise(6151),length=Math.floor(.62*hz),buffer=ctx.createBuffer(2,length,hz)
  for(let c=0;c<2;c++){
    const out=buffer.getChannelData(c)
    let low=0
    for(let i=0;i<length;i++){
      const t=i/hz
      low+=(.62-.45*Math.min(1,t/.4))*(rng()-low)
      out[i]=low*Math.exp(-t/.125)*(t<.009?0:1)
    }
    for(const [ms,level] of [[11+c*3,.7],[19-c*2,-.5],[27+c*4,.42],[38,-.3]])out[Math.floor(ms*hz/1000)]+=level
  }
  return buffer
}

export const stations=[
  {name:'NIGHT DRIP',band:'88.1',style:'slow beats'},
  {name:'AISLE FIVE',band:'94.7',style:'easy bossa'},
  {name:'TAIL LIGHTS',band:'103.3',style:'synth drive'},
  {name:'OFF',band:'--.-',style:''}
]
const songs=[
  {bpm:74,bars:16,swing:.14,chords:[[50,57,60,64,65],[43,55,59,64,65],[48,55,59,62,64],[45,55,60,62,64]]},
  {bpm:126,bars:24,swing:0,chords:[[48,55,59,64],[45,55,60,64],[50,57,60,65],[43,53,59,64],[52,55,62,67],[45,55,61,64],[50,57,60,64],[43,53,57,63]]},
  {bpm:98,bars:16,swing:0,chords:[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]]}
]
export async function broadcast(index){
  const song=songs[index]
  if(!song||!window.OfflineAudioContext)return null
  const beat=60/song.bpm,length=song.bars*4*beat,ctx=new OfflineAudioContext(1,Math.ceil(length*RATE),RATE)
  const random=noise(3313+index*77),chance=p=>(random()+1)/2<p
  // Through a five-inch speaker, but a good one.
  const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),mix=ctx.createDynamicsCompressor()
  high.type='highpass';high.frequency.value=95
  low.type='lowpass';low.frequency.value=[4200,6800,6400][index]
  mix.connect(high).connect(low).connect(ctx.destination)
  const hiss=ctx.createBuffer(1,RATE,RATE)
  hiss.getChannelData(0).forEach((_,i,out)=>{out[i]=random()})
  const wrap=t=>t%length
  function play(type,hz,at,hold,level,{attack=.006,release=.09,cut=0,detune=0,bend=0}={}){
    at=wrap(at)
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type=type;osc.frequency.setValueAtTime(hz,at);osc.detune.value=detune
    if(bend)osc.frequency.exponentialRampToValueAtTime(hz*bend,at+hold)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(level,at+attack)
    gain.gain.exponentialRampToValueAtTime(Math.max(.0008,level*.32),at+Math.max(attack+.01,hold))
    gain.gain.exponentialRampToValueAtTime(.0006,at+hold+release)
    let out=osc
    if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=2.2;f.frequency.setValueAtTime(cut,at);f.frequency.exponentialRampToValueAtTime(cut*.35,at+hold);out=osc.connect(f)}
    out.connect(gain).connect(mix)
    osc.start(at);osc.stop(Math.min(length,at+hold+release+.02))
  }
  function brush(at,level,hz,decay,type='highpass'){
    at=wrap(at)
    const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain()
    source.buffer=hiss;f.type=type;f.frequency.value=hz
    gain.gain.setValueAtTime(level,at);gain.gain.exponentialRampToValueAtTime(.0005,at+decay)
    source.connect(f).connect(gain).connect(mix)
    source.start(at,(random()+1)/2*.6);source.stop(Math.min(length,at+decay+.02))
  }
  const kick=(at,level)=>play('sine',118,at,.13,level,{attack:.002,release:.07,bend:.38})
  const scale=[[0,2,4,7,9],[0,2,4,7,9],[0,3,5,7,10]][index],root=[72,72,69][index]
  let step=2
  const tune=Array.from({length:32},()=>{
    step=Math.max(-2,Math.min(7,step+Math.round(random()*1.9)))
    return chance([.42,.52,.5][index])?root+scale[((step%5)+5)%5]+12*Math.floor(step/5):0
  })
  for(let bar=0;bar<song.bars;bar++){
    const at=bar*4*beat,chord=song.chords[bar%song.chords.length],fill=bar%8===7,rest=bar%16<2
    if(index===0){
      chord.slice(1).forEach((n,i)=>{
        for(const [when,level] of [[0,.1],[2.5,.062]]){
          play('sine',note(n),at+when*beat+i*.016,1.5*beat,level,{attack:.012,release:.5})
          play('triangle',note(n+12),at+when*beat+i*.016,.5*beat,level*.2,{release:.3})
        }
      })
      play('sine',note(chord[0]-12),at,1.2*beat,.34,{attack:.015});play('sine',note(chord[0]-(bar%2?5:12)),at+2.5*beat,.8*beat,.27,{attack:.015})
      kick(at,.62);kick(at+2.5*beat,.42);if(fill)kick(at+3.6*beat,.3)
      for(const n of [1,3]){brush(at+n*beat,.21,1500,.15,'bandpass');play('triangle',188,at+n*beat,.05,.13)}
      for(let i=0;i<8;i++)brush(at+(i+(i%2)*song.swing*2)*beat/2,i%2?.04:.065,7400,.05)
      for(let i=0;i<30;i++)if(chance(.4))brush(at+chanceTime(4*beat),.02,3000,.004)
    }
    if(index===1){
      const strum=[0,1.5,2.5,3.5]
      for(const when of strum)chord.slice(1).forEach((n,i)=>{
        play('triangle',note(n+12),at+when*beat+i*.011,.26,.075,{attack:.003,release:.12});play('sine',note(n+24),at+when*beat+i*.011,.06,.03)
      })
      play('triangle',note(chord[0]-12),at,.9*beat,.26);play('triangle',note(chord[0]-5),at+2*beat,.9*beat,.22);play('triangle',note(chord[0]-12),at+3.5*beat,.4*beat,.15)
      for(let i=0;i<8;i++)brush(at+i*beat/2,i%4===2?.07:.036,6200,.045)
      for(const n of bar%2?[1,2.5]:[0,1.5,3])brush(at+n*beat,.12,2300,.022,'bandpass')
    }
    if(index===2){
      const walk=[0,0,12,0,7,0,12,7]
      walk.forEach((n,i)=>play('sawtooth',note(chord[0]-12+n),at+i*beat/2,beat*.36,.21,{cut:900,release:.05}))
      chord.slice(1).forEach(n=>{for(const d of [-7,7])play('sawtooth',note(n),at,3.7*beat,.035,{attack:.24,release:.3,cut:1500,detune:d})})
      for(let i=0;i<4;i++)kick(at+i*beat,.58)
      for(const n of [1,3]){brush(at+n*beat,.27,1100,.23,'bandpass');play('triangle',204,at+n*beat,.08,.22,{bend:.6})}
      for(let i=0;i<8;i++)brush(at+(i+.5)*beat/2,.05,8200,.035)
      if(!rest)for(let i=0;i<16;i++)play('square',note(chord[1+i%3]+12+(i%4===3?12:0)),at+i*beat/4,beat*.13,.017,{cut:2600})
    }
    // A melody that repeats itself, then answers itself a little higher.
    if(!rest)for(let i=0;i<8;i++){
      const n=tune[(bar%2)*8+i+(bar%8>5?16:0)]
      if(!n)continue
      const when=at+(i+(i%2)*song.swing*2)*beat/2
      if(index===0){play('sine',note(n),when,.42*beat,.12,{attack:.012,release:.4});play('sine',note(n)*3,when,.05,.03)}
      if(index===1){play('sine',note(n),when,.44*beat,.13,{attack:.028,release:.13});play('triangle',note(n+12),when,.3*beat,.022,{attack:.03})}
      if(index===2)for(const d of [-5,6])play('sawtooth',note(n),when,.4*beat,.05,{attack:.012,cut:3400,release:.18,detune:d})
    }
  }
  function chanceTime(n){return (random()+1)/2*n}
  return ctx.startRendering()
}
