import {useEffect,useRef,useState} from 'react'
import {figuras,premio} from './modelo'
import Fiesta from './Fiesta'
import './juego.css'

const symbols = figuras.map(([name,url],i)=>[name,i===4?'/icon-192.png':url])
const levels = [['Distintas',4],['Dos iguales',8],['Tres iguales',20]]
const idle = [3,0,4]
const stopMs = [1020,1500,2050]
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const bulbs = Array.from({length:19},(_,i)=><i key={i} style={{'--i':i}}/>)

function Lever({disabled,pulled,spin}) {
  const start = useRef(null)
  const ignoreClick = useRef(false)
  const [drag,setDrag] = useState(0)
  function down(e) {
    if(!e.isPrimary || e.button!==0 || disabled) return
    ignoreClick.current=false
    start.current={y:e.clientY,id:e.pointerId}
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  function move(e) {
    if(start.current?.id!==e.pointerId) return
    const distance=e.clientY-start.current.y
    setDrag(Math.max(0,Math.min(1,distance/(e.currentTarget.clientHeight*.46))))
  }
  function finish(e) {
    if(start.current?.id!==e.pointerId) return
    const delta=e.clientY-start.current.y
    start.current=null
    setDrag(0)
    ignoreClick.current=true
    if(e.type==='pointerup' && !disabled && delta>=-10) spin()
  }
  return <button className={'lv-lever'+(pulled?' lv-pulled':'')} type="button"
    aria-label="Girar gratis" disabled={disabled}
    onPointerDown={down} onPointerMove={move} onPointerUp={finish}
    onPointerCancel={finish} onLostPointerCapture={finish}
    onClick={e=>{if(!disabled && (!ignoreClick.current || !e.detail))spin()}}>
    <span className="lv-track" aria-hidden="true">
      <span className="lv-rod" style={{'--travel':pulled?1:drag}}><i/></span>
      <span className="lv-joint"/>
      <span className="lv-arrows"><i/><i/></span>
    </span>
  </button>
}

function Reels({result,spinning}) {
  const faces=result?.imagenes || idle
  return <div className={spinning?"lv-reels lv-spin":"lv-reels"}>
    {faces.map((n,i)=>{
      const strip=spinning?Array.from({length:15},(_,j)=>(j+i*2)%5).concat(n):[n]
      const match=result && faces.filter(x=>x===n).length>1
      return <div key={i} className={'lv-reel'+(match && !spinning?' lv-match':'')}>
        <div className="lv-strip" style={{'--stop':stopMs[i]+'ms'}}>
          {strip.map((face,j)=><div className={'lv-face lv-face-'+face} key={j}>
            <img src={symbols[face][1]} alt={j===strip.length-1?symbols[face][0]:''} draggable={false}/>
          </div>)}
        </div>
      </div>
    })}
  </div>
}

function valid(s) {
  const faces=s?.resultado?.imagenes
  return typeof s?.abierto==='boolean' && !!s.hoy && (!s.resultado ||
    (Array.isArray(faces) && faces.length===3 && faces.every(i=>Number.isInteger(i)&&i>=0&&i<symbols.length)
     && premio(faces)===s.resultado.premio))
}

export default function Juego({api,student}) {
  const id=student.id
  const [estado,setEstado]=useState(null)
  const [error,setError]=useState(false)
  const [phase,setPhase]=useState('loading')
  const [effect,setEffect]=useState(0)
  const timer=useRef()
  const pending=useRef(false)
  const version=useRef(0)
  const ready=useRef(false)
  const result=estado?.resultado
  const spinning=phase==='spin'
  const win=spinning?0:result?.premio
  const disabled=phase!=='idle'||!estado?.abierto||!!result

  async function consultar(giro=false) {
    if(pending.current||!ready.current||(giro&&disabled))return
    const request=++version.current
    pending.current=true
    setError(false)
    if(giro) {
      setPhase('pull')
      setEffect(0)
    }
    const finish=()=>{
      if(request!==version.current)return
      pending.current=false
      setPhase('idle')
    }
    try {
      const res=giro?await api.girar(id,estado.hoy):await api.estado(id)
      if(request!==version.current)return
      if(!valid(res) || (giro && res.abierto && !res.resultado))throw Error()
      if(!res.resultado||!res.abierto||res.hoy!==estado?.hoy)setEffect(0)
      setEstado(res)
      if(giro&&res.abierto&&res.resultado&&!reduced()){
        setPhase('spin')
        timer.current=setTimeout(()=>{
          if(request!==version.current)return
          setEffect(res.resultado.premio)
          finish()
        },stopMs[2]+110)
        return
      }
    } catch(e) {
      if(request!==version.current)return
      setEstado(null)
      setEffect(0)
      setError(true)
    }
    finish()
  }
  useEffect(()=>{
    ready.current=true
    consultar()
    const refresh=()=>{if(document.visibilityState==='visible')consultar()}
    document.addEventListener('visibilitychange',refresh)
    const interval=setInterval(refresh,60000)
    return ()=>{
      ready.current=false
      version.current++
      pending.current=false
      clearTimeout(timer.current)
      clearInterval(interval)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[api,id])

  return <section className={'lv-game'+(effect?' lv-effect-'+effect:'')} aria-label="Lucky game">
    {effect>0 && <Fiesta value={effect} onEnd={()=>setEffect(0)}/>}
    <div className="lv-machine">
      <div className="lv-top">
        <div className="lv-lights" aria-hidden="true">{bulbs}</div>
        <div className="lv-sign" role="status" aria-atomic="true">
          {error?'No se pudo confirmar':!estado?'Cargando…':!estado.abierto?'Juego cerrado':
            phase==='pull'||spinning?'Girando…':win?<strong>¡Ganaste {win} MC!</strong>:'Juego abierto'}
        </div>
      </div>
      {error?<button className="lv-retry" type="button" onClick={()=>consultar()}>Reintentar</button>:
       estado?.abierto&&<>
        <div className="lv-middle">
          <Reels result={result} spinning={spinning}/>
          <Lever disabled={disabled} pulled={phase==='pull'||spinning} spin={()=>consultar(true)}/>
        </div>
        <div className="lv-prizes">{levels.map(([name,value])=>
          <div className={win===value?'lv-selected':''} key={value}>
            <span>{name}</span><b>+{value} MC</b>
          </div>)}</div>
       </>}
      <div className="lv-lights lv-bottom" aria-hidden="true">{bulbs}</div>
    </div>
    <p className="lv-rule">Un giro al día</p>
  </section>
}
