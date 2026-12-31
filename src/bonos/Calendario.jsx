import {useEffect,useState} from 'react'
import {CalendarDays,KeyRound,Trash2} from 'lucide-react'
import {fecha,fechaRango,ordenarRangos,juegoAbierto} from './modelo'
import './bonos.css'

export default function Calendario({api}) {
  const [cfg,setCfg] = useState(null)
  const [inicio,setInicio] = useState('')
  const [fin,setFin] = useState('')
  const [msg,setMsg] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [dirty,setDirty] = useState(false)
  function cargar(){
    setBusy(true);setError('')
    api.calendario().then(c=>{setCfg(c);setInicio(c.hoy);setFin(c.hoy);setDirty(false)})
      .catch(e=>setError(e.message)).finally(()=>setBusy(false))
  }
  useEffect(cargar,[api])
  if(!cfg) return <div className="mw-bono bn-card">{error || 'Cargando calendario…'}{error && <button onClick={cargar}>Reintentar</button>}</div>
  function cambiar(patch) {
    setCfg({...cfg,...patch});setDirty(true);setMsg('');setError('')
  }
  async function guardar(){
    if(busy || !dirty) return
    setBusy(true);setError('');setMsg('')
    try {
      const res = await api.guardar(cfg.modo,cfg.rangos,cfg.revision)
      setCfg(res);setDirty(false);setMsg('Calendario guardado para todos los alumnos.')
    } catch(e){setError(e.message)} finally {setBusy(false)}
  }
  function agregar() {
    if(!inicio || !fin || inicio>fin) return
    if(cfg.rangos.some(r=>r.inicio<=fin && r.fin>=inicio)) {
      setError('Ya hay un intervalo que incluye parte de esas fechas. Ajústalo o elimínalo primero.');return
    }
    cambiar({rangos:ordenarRangos([...cfg.rangos,{inicio,fin}])})
  }
  return <section className="mw-bono">
    <div className="bn-card">
      <h2><CalendarDays/> Juego de las cinco imágenes</h2>
      <p>{fecha(cfg.hoy)} · Hora de Sonora</p>
      <div className="bn-total"><b>{dirty?'Vista previa':'Hoy'}</b><b>{juegoAbierto(cfg,cfg.hoy)?'Activo':'Cerrado'}</b></div>
      <label>Disponibilidad<select value={cfg.modo} disabled={busy} onChange={e=>cambiar({modo:e.target.value})}>
        <option value="mensual">Del 1 al 15 de cada mes + fechas extra</option>
        <option value="personalizado">Solo las fechas que elija</option>
        <option value="pausado">Pausado</option>
      </select></label>
      <p>{cfg.modo==='mensual'?'Añade días o semanas extra. Para acortar el periodo, cambia a «Solo las fechas que elija».':cfg.modo==='pausado'?'Nadie podrá girar. Se conservan los intervalos guardados.':'Añade uno o varios intervalos. Fuera de ellos el juego se cierra.'}</p>
      {cfg.modo!=='pausado' && <>
        <div className="bn-days">
          <label>Desde<input type="date" value={inicio} disabled={busy} onChange={e=>setInicio(e.target.value)}/></label>
          <label>Hasta<input type="date" min={inicio} value={fin} disabled={busy} onChange={e=>setFin(e.target.value)}/></label>
        </div>
        <button disabled={busy || !inicio || !fin || fin<inicio || cfg.rangos.length>=60} onClick={agregar}>Añadir intervalo</button>
        {cfg.rangos.map((r,i)=><div className="bn-row" key={r.inicio}><span>{fechaRango(r)}</span>
          <button disabled={busy} aria-label={'Eliminar '+fechaRango(r)} onClick={()=>cambiar({rangos:cfg.rangos.filter((_,j)=>i!==j)})}><Trash2 size={18}/></button></div>)}
      </>}
      <button className="bn-go" disabled={busy||!dirty} onClick={guardar}>{busy?'Guardando…':'Guardar calendario'}</button>
      {dirty && <button disabled={busy} onClick={cargar}>Descartar cambios y recargar</button>}
      {error && <p className="bn-error" role="alert">{error}</p>}
      {msg && <p role="status">{msg}</p>}
    </div>
    <p className="bn-note">Un giro por alumno por día activo. Cambiar las fechas no reinicia los giros ya usados. Emite la clave desde el perfil de cada alumno.</p>
  </section>
}

export function ClaveJuego({api,student}) {
  const [key,setKey] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function emitir(){
    if(!window.confirm('¿Generar una clave para '+student.nombre+'? La clave anterior dejará de servir.')) return
    setBusy(true);setError('')
    try {setKey(await api.emitir(student.id))}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <div className="mw-bono bn-card">
    <h2><KeyRound/> Clave del juego</h2>
    {!key ? <button disabled={busy} onClick={emitir}>{busy?'Generando…':'Generar o renovar clave'}</button> :
      <><p>Entrega esta clave en privado. Solo aparece aquí una vez.</p><b className="bn-code">{key}</b><button onClick={()=>setKey('')}>Ocultar clave</button></>}
    {error && <p className="bn-error" role="alert">{error}</p>}
  </div>
}
