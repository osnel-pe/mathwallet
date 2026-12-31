import {useEffect, useState, useRef} from 'react'
import {Check, Users, Coins} from 'lucide-react'
import {formato} from './modelo'
import './bonos.css'

const seleccion = (items, valor) => items.includes(valor) ? items.filter(x => x !== valor) : [...items, valor]
export default function Grupal({api, students, docente, onComplete, onBack, demo=false}) {
  const [grupos,setGrupos] = useState([])
  const [grados,setGrados] = useState([])
  const [cantidad,setCantidad] = useState('20')
  const [motivo,setMotivo] = useState('Trabajo en equipo')
  const [vista,setVista] = useState(null)
  const [recibo,setRecibo] = useState(null)
  const [recientes,setRecientes] = useState([])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [incierto,setIncierto] = useState(false)
  const ref = useRef(false)
  const clave = 'mw:pendiente:' + docente
  const store = demo ? sessionStorage : localStorage
  const salones = [...new Set(students.map(a=>a.grupo.trim()))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}))
  const lista = students.filter(a=>grupos.includes(a.grupo.trim()) || grados.includes(Number(a.grupo.trim()[0])))
  const valid = /^[1-9]\d*$/.test(cantidad) && Number(cantidad) <= 100000 && motivo.trim() && lista.length
  useEffect(()=>{
    try {
      const pendiente = demo ? null : JSON.parse(store.getItem(clave))
      if(pendiente) {setVista(pendiente);setIncierto(true)}
    } catch {setError('No se pudo leer el comprobante pendiente.')}
    api.recibos().then(setRecientes).catch(()=>{})
  },[api,clave])
  async function procesar(fn) {
    if(ref.current) return
    ref.current=true; setBusy(true); setError('')
    try {await fn()} catch(e){setError(e.message)} finally{setBusy(false);ref.current=false}
  }
  function editar(){
    if(!demo) store.removeItem(clave)
    setVista(null);setError('');setIncierto(false)
  }
  function revisar(e) {
    e.preventDefault()
    if(!valid) return
    procesar(async()=>{
      const consulta = await api.revisar(grupos,grados)
      const ids = lista.map(a=>String(a.id)).sort()
      if(consulta.ids.slice().sort().join(',')!==ids.join(',')) throw Error('La lista cambió. Vuelve al panel y actualiza los alumnos antes de continuar.')
      const nuevo = {p_grupos:grupos, p_grados:grados, p_cantidad:Number(cantidad), p_motivo:motivo.trim(),
        p_folio:crypto.randomUUID(), p_revision:consulta.revision, total:ids.length, destino:consulta.destino}
      if(!demo) store.setItem(clave,JSON.stringify(nuevo))
      setVista(nuevo)
    })
  }
  function entregar(){
    procesar(async()=>{
      const {total,destino,...datos} = vista
      setIncierto(true)
      const r = await api.entregar(datos)
      setRecibo(r);setIncierto(false);setVista(null)
      if(!demo) store.removeItem(clave)
      onComplete?.()
    })
  }
  return <section className="mw-bono">
    {recibo ? <div className="bn-card">
      <h2><Check/> Recompensa registrada</h2>
      <p>{recibo.destino} · {recibo.motivo}</p>
      <div className="bn-total"><b>{recibo.alumnos} alumnos</b><b>+{formato(recibo.cantidad)} MC cada uno</b></div>
      <small>Folio: {recibo.folio}</small>
      <button className="bn-go" onClick={onBack}>Volver al panel</button>
    </div> : vista ? <div className="bn-card">
      <h2><Users/> {incierto?'Verificar entrega':'Confirmar recompensa'}</h2>
      <p>{vista.destino}</p>
      <p>{vista.p_motivo}</p>
      <div className="bn-total"><b>{vista.total} alumnos</b><b>+{formato(vista.p_cantidad)} MC cada uno</b></div>
      <p>Se acreditarán {formato(vista.total*vista.p_cantidad)} MC en total. Cada alumno recibe la cantidad completa en ambos saldos.</p>
      {incierto && <p>Se usa el mismo folio para evitar duplicados. Si ya se registró, se recuperará el recibo.</p>}
      <button className="bn-go" disabled={busy} onClick={entregar}>{busy?'Comprobando…':incierto?'Verificar o completar entrega':'Confirmar y entregar MC'}</button>
      <button disabled={busy} onClick={editar}>{incierto?'Cerrar sin volver a enviar':'Editar selección'}</button>
    </div> : <form className="bn-card" onSubmit={revisar}>
      <h2><Users/> Elige a quién premiar</h2>
      <p>Selecciona uno o varios grados y salones. Cada alumno cuenta una vez.</p>
      <div className="bn-options">{[1,2].map(n=><button key={n} type="button" aria-pressed={grados.includes(n)}
        onClick={()=>setGrados(seleccion(grados,n))}>{n===1?'Primero':'Segundo'} · {students.filter(a=>Number(a.grupo.trim()[0])===n).length}</button>)}</div>
      <div className="bn-options">{salones.map(g=><button type="button" key={g} aria-pressed={grupos.includes(g)||grados.includes(Number(g[0]))}
        disabled={grados.includes(Number(g[0]))} onClick={()=>setGrupos(seleccion(grupos,g))}>{g} · {students.filter(a=>a.grupo.trim()===g).length}</button>)}</div>
      <label>MC por alumno<input type="number" min="1" max="100000" step="1" required value={cantidad} onChange={e=>setCantidad(e.target.value)}/></label>
      <div className="bn-options">{[20,40,50,75,100].map(n=><button key={n} type="button" aria-pressed={cantidad===String(n)} onClick={()=>setCantidad(String(n))}>{n}</button>)}</div>
      <label>Motivo<input required maxLength={220} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label>
      <div className="bn-total"><b>{lista.length} alumnos</b><b><Coins size={18}/> {formato(lista.length*(Number(cantidad)||0))} MC en total</b></div>
      <button className="bn-go" disabled={!valid||busy}>{busy?'Verificando lista…':'Revisar recompensa'}</button>
    </form>}
    {error && <p className="bn-error" role="alert">{error}</p>}
    {!vista && !recibo && recientes.length>0 && <details className="bn-card"><summary>Mis últimas entregas</summary>
      {recientes.map(r=><p key={r.folio}>{r.fecha} · {r.destino}<br/>{r.motivo} · {r.alumnos} × {r.cantidad} MC</p>)}
    </details>}
  </section>
}
