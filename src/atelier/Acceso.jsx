import {useState} from 'react'
import {KeyRound} from 'lucide-react'
import {atelier} from './api'
export default function Acceso({id}){
  const [open,setOpen]=useState(false)
  const [code,setCode]=useState('')
  const [msg,setMsg]=useState('')
  const [busy,setBusy]=useState(false)
  const [confirm,setConfirm]=useState('')
  async function request(revoke){
    if(busy)return
    setBusy(true);setMsg('');setCode('');setConfirm('')
    try{
      const value=await atelier.issue(id,revoke)
      if(!revoke)setCode(value.match(/.{1,4}/g).join('–'))
      else setMsg('Acceso revocado. El avatar y las prendas se conservaron.')
    }catch(e){setMsg(e.message)}
    finally{setBusy(false)}
  }
  return <div className="at-access">
    <button type="button" aria-expanded={open} onClick={()=>{setOpen(!open);setCode('');setConfirm('');setMsg('')}}>
      <KeyRound size={17}/>Autorizar vestidor
    </button>
    {open&&<div>
      <p>Entrega el código en privado a este alumno. Es de un solo uso y dura 10 minutos. Al generar otro se desvincula el dispositivo anterior.</p>
      {code&&<strong>{code}</strong>}
      {msg&&<p role="status">{msg}</p>}
      {confirm?<div className="at-actions"><button type="button" onClick={()=>setConfirm('')}>Cancelar</button>
        <button type="button" onClick={()=>request(confirm==='revoke')}>{confirm==='revoke'?'Confirmar revocación':'Generar código'}</button></div>:
        <div className="at-actions">
          <button type="button" disabled={busy} onClick={()=>setConfirm('new')}>Nuevo código</button>
          <button type="button" disabled={busy} onClick={()=>setConfirm('revoke')}>Revocar acceso</button>
        </div>}
    </div>}
  </div>
}
