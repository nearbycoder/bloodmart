export function rain(canvas,reduce){
  const context=canvas.getContext('2d')
  let drops=[],splashes=[],w=0,h=0,active=false,raf,last=0
  const pick=()=>Math.random()
  function reset(){
    const ratio=Math.min(devicePixelRatio,1.35)
    w=canvas.width=Math.round(canvas.clientWidth*ratio)
    h=canvas.height=Math.round(canvas.clientHeight*ratio)
    drops=Array.from({length:Math.round(w*h/4900)},()=>({x:pick(),y:pick(),s:.5+pick()*.8}))
    splashes=Array.from({length:Math.round(w/35)},()=>({x:pick(),y:pick(),age:pick()}))
  }
  function draw(time){
    if(!active)return
    if(time-last>=32){
      const dt=Math.min(.054,(time-last)*.001)
      last=time
      const mobile=canvas.clientWidth<=730
      const end=mobile?w*.70+50:h
      context.clearRect(0,0,w,h)
      context.strokeStyle='rgba(209,223,255,.31)'
      context.beginPath()
      for(const d of drops){
        d.x-=dt*.07*d.s
        d.y+=dt*1.36*d.s
        if(d.y>1){d.y-=1;d.x=pick()}
        if(d.x<0)d.x++
        const x=d.x*w,y=d.y*end
        context.moveTo(x,y)
        context.lineTo(x-1.43*d.s,y+20*d.s)
      }
      context.stroke()
      context.strokeStyle='rgba(251,194,152,.46)'
      context.beginPath()
      for(const s of splashes){
        s.age+=dt*1.9
        if(s.age>1){s.age-=1;s.x=pick();s.y=pick()}
        if(s.age<.42){
          const x=w*s.x,y=end*(.815+s.y*.133)
          context.moveTo(x+25*s.age,y)
          context.ellipse(x,y,25*s.age,3.9*s.age,0,0,Math.PI*2)
        }
      }
      context.stroke()
    }
    raf=requestAnimationFrame(draw)
  }
  let seen=false
  function begin(){
    cancelAnimationFrame(raf)
    active=seen&&!reduce.matches&&!document.hidden
    if(active){reset();raf=requestAnimationFrame(draw)}
    else context.clearRect(0,0,w,h)
  }
  new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;begin()}).observe(canvas)
  new ResizeObserver(()=>{if(active)reset()}).observe(canvas)
  document.addEventListener('visibilitychange',begin)
  reduce.addEventListener('change',begin)
}
