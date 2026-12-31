import {useEffect,useRef} from 'react'

const colors=['#ffda73','#17ffdb','#ff54ae','#98baff','#ff834a','#b298ff']
const tau=Math.PI*2
const rand=(a,b)=>a+Math.random()*(b-a)

// Una ráfaga corta para dos coincidencias. Solo los tres iguales lanzan fuegos artificiales.
function confetti(w,h) {
  return Array.from({length:95},(_,i)=>{
    const side=i%2?1:-1
    return {x:w*(.5+side*.32),y:h*.55,vx:-side*rand(30,w*.52),vy:-rand(160,h*.76),
      c:colors[i%colors.length],angle:rand(0,tau),size:rand(4,9)}
  })
}
function rocket(x,y,t,c,r,kind) {
  const sparks=[]
  const count=kind===1?88:135
  for(let i=0;i<count;i++){
    const a=tau*i/count+rand(-.05,.05)
    const speed=r*(kind===1?rand(.9,1.05):rand(.48,1.14))
    sparks.push({vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:rand(1.25,1.85),
      size:rand(1.5,3.3),c:i%7===0?'#fff6c6':colors[c],shift:rand(0,tau)})
  }
  return {x,y,t,sparks,r}
}

function fireworks(w,h) {
  const r=Math.min(w*.4,h*.27,300)
  return [
    [.23,.12,0,0,1.03,0],[.77,.13,.04,1,.95,1],[.5,.095,.6,2,1.05,0],
    [.18,.72,.7,3,.95,0],[.81,.76,.85,4,.97,0],[.32,.68,1.52,2,.82,1],
    [.67,.10,1.6,5,1.06,0],[.53,.81,1.9,1,1.12,0],[.13,.12,2.05,4,1.07,0],
    [.18,.74,2.55,0,.93,0],[.85,.73,2.65,3,.97,0],[.5,.11,2.91,0,1.3,0],
    [.33,.82,3.06,2,1.02,1],[.71,.84,3.18,4,1.14,1],[.76,.12,3.25,1,.86,0]
  ].map(([x,y,t,c,s,k])=>rocket(x*w,y*h,t,c,r*s,k))
}

function burst(ctx,b,time,h) {
  const age=time-b.t
  if(age<-.4||age>1.86)return
  if(age<0){
    const start=h*.92
    const y=b.y+(start-b.y)*Math.pow(-age/.4,1.35)
    ctx.globalAlpha=.9
    ctx.fillStyle='#fff0bc'
    ctx.fillRect(b.x-1,y,2,14)
    return
  }
  const d=1-Math.exp(-age*2.05),trail=1-Math.exp(-Math.max(0,age-.19)*2.05)
  const glow=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r)
  glow.addColorStop(0,b.sparks[1].c)
  glow.addColorStop(1,'transparent')
  ctx.globalAlpha=.27*Math.max(0,1-age*.92)
  ctx.fillStyle=glow
  ctx.fillRect(b.x-b.r,b.y-b.r,b.r*2,b.r*2)
  const fall=42*age*age
  for(const p of b.sparks){
    if(age>=p.life)continue
    const x=b.x+p.vx*d,y=b.y+p.vy*d+fall
    const s=1-age/p.life
    ctx.strokeStyle=p.c
    ctx.globalAlpha=s*.95
    ctx.lineWidth=p.size*s+.62
    ctx.beginPath()
    ctx.moveTo(b.x+p.vx*trail,b.y+p.vy*trail+fall-8*age)
    ctx.lineTo(x,y)
    ctx.stroke()
    ctx.globalAlpha=s*(.78+.22*Math.sin(35*age+p.shift))
    ctx.fillStyle=p.c
    ctx.fillRect(x-2,y-2,4,4)
    if(p.size>2.1){
      ctx.fillStyle='#fff'
      ctx.fillRect(x-1,y-1,2,2)
      if(p.size>3 && s>.22){
        ctx.fillRect(x-3,y-.5,6,1)
        ctx.fillRect(x-.5,y-3,1,6)
      }
    }
  }
}

export default function Fiesta({value,onEnd}) {
  const canvas=useRef(null)
  const end=useRef(onEnd)
  end.current=onEnd
  useEffect(()=>{
    const node=canvas.current
    const ctx=node?.getContext('2d')
    const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if(motion?.matches){end.current();return}
    const duration=value===20?5100:value===8?2100:1100
    const finish=setTimeout(()=>end.current(),duration)
    if(!ctx)return ()=>clearTimeout(finish)
    const w=node.clientWidth,h=node.clientHeight,ratio=Math.min(1.6,window.devicePixelRatio||1)
    node.width=w*ratio;node.height=h*ratio
    ctx.scale(ratio,ratio)
    const items=value===20?fireworks(w,h):confetti(w,h)
    if(value===20){
      const machine=node.parentElement.querySelector('.lv-machine').getBoundingClientRect()
      const screen=node.getBoundingClientRect()
      const top=Math.max(0,machine.top-screen.top)
      const bottom=Math.min(h,machine.bottom-screen.top)
      for(const b of items){
        if(b.y<h*.5)b.y=Math.max(35,top*.75)
        else b.y=bottom+(h-bottom)*(.24+.4*(b.y/h-.65))
      }
    }
    const start=performance.now()
    let frame
    function draw(now) {
      const t=(now-start)/1000
      if(t>duration/1000 || motion?.matches){end.current();return}
      ctx.clearRect(0,0,w,h)
      if(value===20){
        ctx.globalCompositeOperation='lighter'
        items.forEach(b=>burst(ctx,b,t,h))
      }else{
        for(const p of items){
          ctx.save()
          ctx.globalAlpha=Math.min(1,Math.max(0,(2.1-t)*2))
          ctx.fillStyle=p.c
          ctx.translate(p.x+p.vx*t,p.y+p.vy*t+310*t*t)
          ctx.rotate(p.angle+t*6)
          ctx.fillRect(-p.size/2,-2,p.size,4*Math.cos(t*10+p.angle))
          ctx.restore()
        }
      }
      frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
    return ()=>{cancelAnimationFrame(frame);clearTimeout(finish)}
  },[value])
  return value===4?null:<canvas ref={canvas} className="lv-fireworks" aria-hidden="true"/>
}
