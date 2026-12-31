import {useEffect,useState,useRef} from 'react'
import {Sparkles, CalendarDays} from 'lucide-react'
import {figuras,fecha} from './modelo'
import './bonos.css'

function Rodillos({resultado, girando}) {
  const base = resultado || [0,3,4]
  return <div className={'bn-reels'+(girando?' bn-spinning':'')}>
    {base.map((n,i)=>{
      const secuencia = girando ? Array.from({length:11},(_,j)=>(i+j+1)%5).concat(n) : [n]
      return <div className="bn-reel" key={i}>
        <div className="bn-strip" style={{'--dur':(1.05+i*.44)+'s'}}>
          {secuencia.map((m,j)=><div className="bn-picture" key={j}><img src={figuras[m][1]} alt={j===secuencia.length-1 ? figuras[m][0] : ''}/></div>)}
        </div>
      </div>
    })}
  </div>
}

export default function Juego({api,student,onBack,demo=false}) {
  const id=student.id
  const [estado,setEstado]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(true)
  const [girando,setGirando]=useState(false)
  const timer=useRef()
  const pending=useRef(false)
  const mounted=useRef(false)
  const version=useRef(0)

  async function consultar(giro=false) {
    if(pending.current || !mounted.current) return
    if(giro && (!estado?.abierto || estado.resultado)) return
    const request=++version.current
    pending.current=true
    setBusy(true)
    setError('')
    const finalizar=()=>{
      if(request===version.current && mounted.current) {
        setGirando(false)
        pending.current=false
        setBusy(false)
      }
    }
    try {
      const res=giro ? await api.girar(id,estado.hoy) : await api.estado(id)
      if(request!==version.current || !mounted.current) return
      if(typeof res?.abierto!=='boolean' || !res?.hoy) throw Error('No se pudo confirmar la disponibilidad.')
      setEstado(res)
      if(giro && res.abierto && res.resultado && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setGirando(true)
        timer.current=setTimeout(finalizar,2080)
        return
      }
    } catch(e) {
      if(request!==version.current || !mounted.current) return
      setEstado(null)
      setError(e.message || 'No se pudo consultar el juego. Vuelve a intentarlo.')
    }
    finalizar()
  }
  useEffect(()=>{
    mounted.current=true
    consultar()
    const alVolver=()=>{if(document.visibilityState==='visible') consultar()}
    document.addEventListener('visibilitychange',alVolver)
    const refresco=setInterval(()=>{if(document.visibilityState==='visible') consultar()},60000)
    return ()=>{
      mounted.current=false;version.current++;pending.current=false
      clearTimeout(timer.current);clearInterval(refresco)
      document.removeEventListener('visibilitychange',alVolver)
    }
  },[id,api])
  const result=estado?.resultado
  return <section className="mw-bono">
    <div className="bn-card bn-game">
      <h2><Sparkles/> Las cinco imágenes</h2>
      {!estado ? <p role="status">{busy?'Consultando disponibilidad…':'No se pudo confirmar la disponibilidad.'}</p> :
       !estado.abierto ? <div className="bn-closed-info" role="status">
        <div className="bn-status bn-closed"><CalendarDays size={22}/> Juego cerrado</div>
        {estado.proximo && <p>Próxima apertura: {fecha(estado.proximo)}</p>}
      </div> : <>
        <div className="bn-status"><CalendarDays size={22}/> Juego abierto</div>
        <Rodillos resultado={result?.imagenes} girando={girando}/>
        <div className="bn-prizes"><div>Distintas<b>+4 MC</b></div><div>Dos iguales<b>+8 MC</b></div><div>Tres iguales<b>+20 MC</b></div></div>
        {girando ? <p role="status">Girando…</p> : result ? <div role="status" className="bn-win">
          <b>¡Ganaste {result.premio} MC!</b>
          <p>{result.imagenes.map(n=>figuras[n][0]).join(' · ')}</p>
          <p>Ya usaste tu giro de hoy.</p>
        </div> :
        <button className="bn-go" disabled={busy} onClick={()=>consultar(true)}>{busy?'Comprobando…':'Girar gratis'}</button>}
        <p className="bn-summary">Un giro por día activo. El premio se suma al disponible y al acumulado.</p>
      </>}
      {error && <p className="bn-error" role="alert">{error}</p>}
      {!girando && <button disabled={busy} onClick={()=>consultar()}>{error?'Reintentar':'Actualizar disponibilidad'}</button>}
      <button disabled={girando} onClick={onBack}>{demo?'Ir a MC grupales':'Volver al perfil'}</button>
    </div>
  </section>
}
