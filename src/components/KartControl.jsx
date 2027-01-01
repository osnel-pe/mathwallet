import {useCallback,useEffect,useRef,useState} from 'react'
import {Flag,LockKeyhole,LockKeyholeOpen,RefreshCw} from 'lucide-react'
import {supabase} from '../lib/supabase'
import './KartControl.css'

const validate=data=>{
  if(typeof data?.abierto!=='boolean'||!Number.isInteger(data.revision))throw Error('No se recibió el estado de MathyKart.')
  return data
}

export function useKartStatus(){
  const [state,setState]=useState({value:null,error:''})
  const request=useRef(0)
  const update=useCallback(value=>{
    request.current++
    setState({value:validate(value),error:''})
  },[])
  const reload=useCallback(async()=>{
    const id=++request.current
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),8500)
    try{
      const {data,error}=await supabase.rpc('mw_kart_estado').abortSignal(controller.signal)
      if(error)throw error
      if(id===request.current)setState({value:validate(data),error:''})
    }catch{
      if(id===request.current)setState({value:null,error:'No se pudo consultar MathyKart.'})
    }finally{clearTimeout(timeout)}
  },[])
  useEffect(()=>{
    reload()
    const timer=setInterval(()=>{if(!document.hidden)reload()},15000)
    window.addEventListener('focus',reload)
    return ()=>{request.current++;clearInterval(timer);window.removeEventListener('focus',reload)}
  },[reload])
  return {...state,reload,update}
}

export default function KartControl(){
  const {value,error,reload,update}=useKartStatus()
  const [saving,setSaving]=useState(false)
  const [message,setMessage]=useState('')
  async function change(){
    if(!value||saving)return
    const next=!value.abierto
    if(!next&&!window.confirm('¿Cerrar MathyKart para todos? Las carreras iniciadas podrán terminar, pero no habrá nuevas salidas.'))return
    setSaving(true);setMessage('')
    try{
      const {data,error}=await supabase.rpc('mw_kart_cambiar',{p_abierto:next,p_revision:value.revision})
      if(error)throw error
      update(data)
    }catch(e){
      setMessage((e.message?.includes('docente autorizado')||e.message?.includes('condiciones de docente'))?'Revisa que estés en tu cuenta de maestro con correo confirmado. Si ya lo estás, comprueba el permiso de MathyKart en Supabase.':e.message?.includes('Otro maestro')?'Otro maestro cambió el estado. Revisa el nuevo valor.':'No se confirmó el cambio. Comprueba el estado antes de reintentar.')
      await reload()
    }finally{setSaving(false)}
  }
  return <section className="kart-control" aria-label="Disponibilidad de MathyKart">
    <div className="kc-main">
      <span className="kc-icon"><Flag aria-hidden="true"/></span>
      <div className="kc-info">
        <h2>MathyKart</h2>
        <span className={value?.abierto?'kc-state is-open':'kc-state'} role="status">
          {value?value.abierto?'Abierto':'Cerrado':error?'Sin confirmar':'Consultando…'}
        </span>
      </div>
      <button type="button" className="kc-toggle" disabled={saving||(!value&&!error)} onClick={error?reload:change}>
        {error?<RefreshCw/>:value?.abierto?<LockKeyhole/>:<LockKeyholeOpen/>}
        {saving?'Guardando…':error?'Reintentar':value?.abierto?'Cerrar juego':'Abrir juego'}
      </button>
    </div>
    <p>{error||'Para toda la escuela. Las carreras iniciadas pueden terminar.'}</p>
    {message&&<p className="kc-error" role="alert">{message}</p>}
  </section>
}
