// A player for the emulator. Runs inside the page, sees only where the coach is
// pointing, and answers with hand movements. Shared by every headset test.
export function student({Q,S,PH,WORDS}){
  // The engine keeps its instance to itself, so remember it on the way past.
  const Instance=WebAssembly.Instance
  WebAssembly.Instance=function(...args){
    const {exports:e}=new Instance(...args)
    if(!e.bxr_boot)return {exports:e}
    window.costs=[]
    return {exports:{...e,
      bxr_boot(...a){
        window.game={e,h:e.bxr_boot(...a)}
        game.spare=e.blood_alloc(WORDS*4,16)>>>0
        // Leave the heap some room, so staging never moves memory under the host.
        const room=1<<23
        e.blood_free(e.blood_alloc(room,16)>>>0,room,16)
        return game.h
      },
      bxr_frame(...a){const t=performance.now();e.bxr_frame(...a);costs.push(performance.now()-t);window.input=Number(a[1])}
    }}
  }
  let page=0,ledger=0
  // Where the store thinks the player's head is, after any walking.
  window.where=()=>[...new Float32Array(game.e.memory.buffer,(input>>>0)+32,3)]
  window.cues=new Set()
  window.look=()=>{
    const {e,h}=game
    page||=e.blood_alloc(36,16)>>>0
    ledger||=e.blood_alloc(WORDS*4,16)>>>0
    const id=e.mart_cue(h,page,9)
    e.mart_read(h,ledger,WORDS)
    cues.add(id)
    const f=[...new Float32Array(e.memory.buffer,page,9)],v=new Int32Array(e.memory.buffer,ledger,WORDS)
    return {id,from:f.slice(0,3),to:f.slice(3,6),pin:f.slice(6),v}
  }
  // Put the store in a particular situation without waiting for luck.
  window.stage=changes=>{
    const {e,h,spare}=game,v=look().v
    for(const [k,x] of Object.entries(changes))v[k]=x
    new Int32Array(e.memory.buffer,spare,WORDS).set(v)
    return e.mart_restore(h,spare,WORDS)
  }
  const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  let at=[.2,1.1,-.25],arms=0
  const pose=(p,toward)=>{
    at=p
    // Once the store lengthens your arms, you reach less far for the same spot.
    const from=[.17,1.38,.06],arm=p.map((k,i)=>k-from[i]),far=Math.hypot(...arm),gain=arms/100
    point(...far>.24?from.map((k,i)=>k+arm[i]*(far+gain*.24)/(1+gain)/far):p)
    if(!toward)return
    const d=[0,1,2].map(i=>toward[i]-p[i]),n=Math.hypot(...d)
    // The shortest turn from straight ahead to the thing being pointed at.
    const [x,y,z]=d.map(k=>k/n),w=1-z,l=Math.hypot(y,x,w)
    window.hand.quaternion.set(y/l,-x/l,0,w/l)
  }
  // Tests work as fast as the store allows. A camera wants a human tempo.
  const tempo=()=>window.tempo??1
  const waitViews=n=>window.waitViews(Math.round(n*tempo()))
  const glide=async(p,toward,steps=10)=>{
    const a=at,slow=tempo()>1
    steps=Math.round(steps*tempo())
    for(let i=1;i<=steps;i++){
      const t=i/steps,f=slow?t*t*(3-2*t):t
      pose(a.map((k,j)=>k+(p[j]-k)*f),toward)
      await window.waitViews(1)
    }
  }
  const squeeze=async on=>{trigger(on?1:0);await waitViews(4)}
  const aimFrom=t=>{const y=Math.min(1.42,t[1]+.24);return [t[0]*.72,Math.max(.92,y),t[2]+.38]}
  const pick=async t=>{const p=aimFrom(t);await glide(p,t);await waitViews(4);await squeeze(true)}
  const click=async t=>{await pick(t);await squeeze(false)}
  // Watch where the thing in the hand really is and steer it, as people do.
  const steer=async(goal,id,row)=>{
    for(let i=0;i<70*tempo();i++){
      const c=look()
      if(c.id!==id)return true
      const d=[0,1,2].map(k=>goal(c)[k]-c.from[k])
      if(Math.hypot(...d)<.02)return true
      const n=Math.min(1/tempo(),.055/tempo()/Math.hypot(...d))
      pose(at.map((k,j)=>k+d[j]*n))
      await window.waitViews(1)
    }
    return false
  }
  let offset=[0,0,0]
  window.study=async()=>{
    const c=look(),{id,from,to,pin,v}=c
    arms=v[S.ARMS]
    const is=(...names)=>names.some(n=>Q[n]===id)
    if(is('travel')){
      if(!window.walked){
        // The first trip is on foot. The mop is one straight line away.
        const away=()=>{const f=look().from;return Math.hypot(f[0],f[2])},was=away()
        if(window.other.updateAxes){
          const n=Math.hypot(from[0],from[2])
          other.updateAxes('thumbstick',from[0]/n,from[2]/n)
          for(let i=0;i<150&&look().id===id;i++)await waitViews(1)
          other.updateAxes('thumbstick',0,0)
        }else{
          // Turn along the counter first. Nobody walks through it.
          const {x,y,z,w}=device.quaternion
          device.quaternion.set(0,-Math.SQRT1_2,0,Math.SQRT1_2)
          for(let i=0;i<110;i++){
            const s=Math.sin(i*.21)*.17
            window.hand.position.set(.25+s,1.12,.2);other.position.set(.25-s,1.12,-.2)
            await waitViews(1)
          }
          device.quaternion.set(x,y,z,w)
          other.position.set(-.3,1.05,-.2)
        }
        window.walked=Math.abs(was-away())
        await waitViews(10)
        return
      }
      await click(pin);await waitViews(9)
    }
    else if(is('scan','bag')){
      await pick(from)
      await waitViews(18)
      window.hand.quaternion.set(0,0,0,1)
      await waitViews(5)
      if(id===Q.scan){
        await steer(()=>[to[0]-.18,to[1]+.05,to[2]],id)
        await steer(()=>[to[0]+.2,to[1]+.05,to[2]],id)
        await waitViews(4)
        if(look().id===Q.bag){const bag=look().to;await steer(()=>bag,Q.bag)}
      }else await steer(()=>to,id)
      offset=[0,1,2].map(k=>at[k]-look().from[k])
      await squeeze(false);await waitViews(22)
    }else if(is('swipe','cash','coins','receipt','count','stock','showId','mop')){
      await pick(from)
      await waitViews(id===Q.stock?34:17)
      if(id===Q.mop){
        for(let i=0;i<120&&look().v[S.SPILL]>0;i++){
          pose([at[0],at[1],at[2]],[to[0]+.44*Math.sin(i*.3),to[1],to[2]+.2*Math.cos(i*.21)])
          await waitViews(1)
        }
      }else if(id===Q.stock)await glide([to[0]*.6,Math.max(1,to[1]+.1),to[2]+.5],to,12)
      else {
        window.hand.quaternion.set(0,0,0,1)
        const o=Math.hypot(...offset)<.4?offset:[0,0,0]
        await glide(to.map((k,j)=>k+o[j]),null,20)
      }
      await waitViews(5)
      await squeeze(false);await waitViews(16)
    }else if(is('trash')){
      await pick(from)
      await glide([at[0],at[1]+.42,at[2]],null,14)
      await waitViews(6);await squeeze(false);await waitViews(20)
    }else if(is('fit')){
      await pick(from)
      await glide([at[0],at[1]+.05,at[2]],null,10)
      await squeeze(false)
    }else if(is('reach')){
      window.hand.quaternion.set(0,0,0,1)
      other.position.set(-.17,1.38,-.55);await glide([.17,1.38,-.55],null,8)
      trigger(1);squeezeOther(1)
      await waitViews(60)
      trigger(0);squeezeOther(0)
      other.position.set(-.3,1.05,-.2);await waitViews(6)
    }else if(is('wait'))await waitViews(12)
    else if(is('judge')&&(v[S.AGE]<21||v[S.CARD_EXPIRED]))await click([from[0]-(v[S.LEFT]?-.128:.128),from[1],from[2]])
    else await click(from)
    await waitViews(8)
  }
}
