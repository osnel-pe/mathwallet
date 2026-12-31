import {useEffect,useState,useRef} from 'react'
import {Sparkles, KeyRound} from 'lucide-react'
import {figuras,fecha,formato} from './modelo'
import './bonos.css'

function leerClave(storage) {
  try {return sessionStorage.getItem(storage)||''} catch {return ''}
}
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
  const storage='mw:clave-juego:'+id
  const [clave,setClave]=useState(()=>demo?'demo':leerClave(storage))
  const [entrada,setEntrada]=useState('')
  const [estado,setEstado]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [girando,setGirando]=useState(false)
  const timer=useRef()
  const su = useRef(false)
  function salirClave(){
    try {sessionStorage.removeItem(storage)} catch {};setClave('');setEntrada('');setEstado(null);setError('')
  }
  async function consultar(key,spin=false) {
    if(su.current || !key) return
    su.current=true;setBusy(true);setError('')
    try {
      const res = spin ? await api.girar(id,key,estado.hoy) : await api.estado(id,key)
      if(!demo) {try {sessionStorage.setItem(storage,key)} catch { /* Solo en memoria */ }}
      setClave(key);setEntrada('')
      setEstado(res)
      if(spin && res.resultado && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setGirando(true)
        timer.current=setTimeout(()=>{setGirando(false);su.current=false;setBusy(false)},2080)
        return
      }
    } catch(e) {
      setError(e.message)
      if(e.message.includes('Clave no válida')) {
        try {sessionStorage.removeItem(storage)} catch {};setClave('');setEstado(null)
      }
    }
    su.current=false;setBusy(false)
  }
  useEffect(()=>{
    if(clave) consultar(clave)
    return ()=>clearTimeout(timer.current)
  },[id])
  const result=estado?.resultado
  return <section className="mw-bono">
    <div className="bn-card bn-game">
      <h2><Sparkles/> Las cinco imágenes</h2>
      <p>Un giro gratuito por día activo · Hora de Sonora</p>
      <Rodillos resultado={result?.imagenes} girando={girando}/>
      <div className="bn-prizes"><div>Distintas<b>+4 MC</b></div><div>Dos iguales<b>+8 MC</b></div><div>Tres iguales<b>+20 MC</b></div></div>
      {!clave ? <form onSubmit={e=>{e.preventDefault();consultar(entrada.trim())}}>
        <label><KeyRound size={16}/> Clave individual del juego
          <input autoComplete="off" type="password" maxLength={32} placeholder="Pídela a tu maestro" value={entrada} required onChange={e=>setEntrada(e.target.value)}/>
        </label>
        <button className="bn-go" disabled={busy||!entrada.trim()}>{busy?'Comprobando…':'Entrar al juego'}</button>
      </form> : !estado ? <button disabled={busy} onClick={()=>consultar(clave)}>{busy?'Consultando…':'Consultar disponibilidad'}</button> :
      girando ? <p role="status">Girando…</p> : result ? <div role="status" className="bn-win">
        <b>¡Ganaste {result.premio} MC!</b>
        <p>{result.imagenes.map(n=>figuras[n][0]).join(' · ')}</p>
        <p>Giro de hoy utilizado. Disponible: {formato(estado.saldo)} MC · Acumulado: {formato(estado.acumulado)} MC</p>
      </div> : estado.abierto ? <button className="bn-go" disabled={busy} onClick={()=>consultar(clave,true)}>{busy?'Confirmando…':'Girar gratis'}</button> :
      <p role="status">{estado.proximo?'Disponible el '+fecha(estado.proximo):'El maestro ha cerrado el juego por ahora.'}</p>}
      {error && <p className="bn-error" role="alert">{error}</p>}
      {clave && estado && !girando && <button disabled={busy} onClick={()=>consultar(clave)}>Actualizar disponibilidad</button>}
      {!demo && clave && !girando && <button disabled={busy} onClick={salirClave}>Olvidar clave en este dispositivo</button>}
      <button disabled={busy} onClick={onBack}>{demo?'Ir a MC grupales':'Volver al perfil'}</button>
    </div>
    <p className="bn-note">Los premios se suman al saldo disponible y al acumulado. No se descuentan MC por jugar.</p>
  </section>
}
