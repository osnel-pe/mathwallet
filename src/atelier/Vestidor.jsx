import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Check,Coins,KeyRound,RotateCcw,X,Shirt} from 'lucide-react'
import {groups,lookOf,modelOf,options,preset,basket} from './catalogo'
import Avatar from './Avatar'
import {atelier} from './api'
import './atelier.css'

function folio(){
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  bytes[6]=(bytes[6]&15)|64
  bytes[8]=(bytes[8]&63)|128
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}

function Choice({item,model,look,owned,onPick}){
  const chosen=look[item.group]===item.id
  const ownedItem=owned.includes(item.key)
  return <button className="at-item" aria-pressed={chosen} onClick={onPick} type="button">
    <span className="at-thumb">
      <Avatar model={model} look={{...look,[item.group]:item.id}} zoom={item.group}/>
      {chosen&&<i><Check size={14} strokeWidth={3}/></i>}
    </span>
    <span className="at-label">{item.label}</span>
    <span className="at-price">{!item.price?'Gratis':ownedItem?'En tu armario':item.price+' MC'}</span>
  </button>
}

function Sheet({mode,close,activate,complete,items,total,remaining,busy,error}){
  const dialog=useRef()
  const [code,setCode]=useState('')
  useEffect(()=>{
    const el=dialog.current
    if(el?.showModal)el.showModal()
    else el?.setAttribute('open','')
    return ()=>{if(el?.open)el.close?.()}
  },[])
  return <dialog className="at-sheet" ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <button className="at-close" aria-label="Cerrar" disabled={busy} onClick={close}><X size={20}/></button>
    {mode==='link'?<form onSubmit={e=>{e.preventDefault();activate(code)}}>
      <KeyRound size={29}/><h2>Vincula tu vestidor</h2>
      <p>Pide a tu maestro el código de un solo uso para guardar y comprar en este dispositivo.</p>
      <label>Código del maestro<input autoComplete="off" spellCheck="false" value={code} maxLength="23"
        placeholder="0000 0000 0000 0000" onChange={e=>setCode(e.target.value.toUpperCase())}/></label>
      {error&&<p className="at-error" role="alert">{error}</p>}
      <button className="at-main" disabled={busy||!/^[A-F0-9]{16}$/.test(code.replace(/[\s–-]/g,''))}>{busy?'Vinculando…':'Vincular'}</button>
    </form>:<>
      <Shirt size={29}/><h2>Confirmar compra</h2>
      {items.map(i=><div className="at-line" key={i.key}>{i.label}<b>{i.price} MC</b></div>)}
      <div className="at-line at-total">Total<b>{total} MC</b></div>
      <p>Te quedarán {remaining} MC disponibles. Tu acumulado no cambia.</p>
      {error&&<p role="alert" className="at-error">{error}</p>}
      <button className="at-main" onClick={complete} disabled={busy}>{busy?'Guardando…':'Comprar y guardar · '+total+' MC'}</button>
    </>}
  </dialog>
}

export default function Vestidor({student,onBack,onSave,api=atelier}){
  const id=student.id
  const [model,setModel]=useState(student.avatar?.modelo||modelOf(student.sexo)||'H')
  const [saved,setSaved]=useState(()=>lookOf(model,student.avatar?.look))
  const [look,setLook]=useState(saved)
  const [wallet,setWallet]=useState(null)
  const [tab,setTab]=useState('ropa')
  const [sheet,setSheet]=useState('')
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [note,setNote]=useState('')
  const content=useRef(null)
  const receipt=useRef(null)
  const working=useRef(false)
  const active=useRef(false)
  const tabs=Object.keys(groups).filter(g=>g!=='aretes'||model==='M')
  const owned=wallet?.owned||[]
  const toBuy=basket(model,look,owned)
  const total=toBuy.reduce((sum,i)=>sum+i.price,0)
  const balance=Number(wallet?.saldo??student.saldo??0)
  const dirty=Object.keys(saved).some(k=>saved[k]!==look[k])
  const enough=total<=balance
  const change=next=>{setLook(next);receipt.current=null;setError('');setNote('')}
  function applyServerState(data,keepDraft=false){
    if(!data?.modelo)throw Error('El maestro debe verificar el modelo de tu perfil.')
    const original=lookOf(data.modelo,data.look)
    setModel(data.modelo)
    setSaved(original)
    setWallet(data)
    if(!keepDraft)setLook(original)
    else setLook(prev=>lookOf(data.modelo,prev))
    if(data.modelo==='H')setTab(prev=>prev==='aretes'?'ropa':prev)
  }
  useEffect(()=>{
    active.current=true
    let current=true
    Promise.all([api.profiles([id]),api.open(id)]).then(([data,priv])=>{
      if(!current)return
      const record=priv||data[String(id)]
      if(record?.modelo){
        const base=lookOf(record.modelo,record.look)
        setModel(record.modelo);setSaved(base);setLook(base);setWallet(priv)
      }else setError('El maestro debe verificar el modelo de tu perfil.')
    }).catch(e=>{if(current)setError(e.message)}).finally(()=>{if(current)setBusy(false)})
    return ()=>{current=false;active.current=false}
  },[api,id])
  const close=()=>{setSheet('');setError('')}
  async function run(action){
    if(working.current||busy)return
    working.current=true;setBusy(true);setError('')
    try{await action()}
    catch(e){if(active.current)setError(e.message)}
    finally{working.current=false;if(active.current)setBusy(false)}
  }
  function activate(code){
    run(async()=>{
      const session=await api.activate(id,code.replace(/[^a-f0-9]/gi,''))
      if(!active.current)return
      applyServerState(session,true)
      close();setNote('Dispositivo vinculado. Revisa tu selección y guarda.')
    })
  }
  function commit(){
    if(!wallet||!dirty||!enough)return
    run(async()=>{
      receipt.current??=folio()
      const r=await api.save(id,look,wallet.revision,total,receipt.current)
      if(!active.current)return
      applyServerState(r)
      receipt.current=null
      close();setNote('Avatar guardado')
      onSave?.(r)
    })
  }
  function submit(){
    if(!wallet){setSheet('link');setError('');return}
    if(total)setSheet('buy')
    else commit()
  }
  return <main className="app-shell at-page">
    <header>
      <button className="at-back" type="button" aria-label="Volver al perfil" onClick={onBack} disabled={busy}><ArrowLeft size={22}/></button>
      <h1>Mi vestidor</h1>
      <span className="at-balance"><Coins size={17}/>{balance} MC</span>
    </header>
    <div className="page-content at-content" ref={content}>
      <div className="at-stage">
        <div className="at-stage-title">Atelier <em>Paris</em></div>
        <div className="at-figure"><Avatar large model={model} look={look}/></div>
        <button className="at-reset" type="button" aria-label="Revertir cambios" onClick={()=>change(saved)} disabled={!dirty||busy}><RotateCcw size={17}/></button>
        <div className="at-presets">
          <button type="button" disabled={busy} onClick={()=>change(preset(model,'paris',look))}>Elegante</button>
          <button type="button" disabled={busy} onClick={()=>change(preset(model,'urban',look))}>Urbano</button>
        </div>
      </div>
      <div className="at-closet">
        <nav aria-label="Categorías del vestidor">{tabs.map(g=>
          <button key={g} type="button" disabled={busy} aria-pressed={g===tab} onClick={()=>{setTab(g);content.current.scrollTop=0}}>{groups[g]}</button>)}</nav>
        <div className="at-grid" key={tab}>
          {options(model,tab).map(item=><Choice item={item} model={model} owned={owned} look={look} key={item.id}
           onPick={()=>{if(!busy)change({...look,[tab]:item.id})}}/>)}
        </div>
      </div>
    </div>
    <footer className="at-foot">
      {error&&!sheet?<p className="at-error" role="alert">{error}</p>:note?<p role="status">{note}</p>:!enough?<p>Te faltan {total-balance} MC.</p>:null}
      <button type="button" className="at-main" disabled={busy||(!dirty&&!!wallet)||!enough} onClick={submit}>
        {busy?'Un momento…':!wallet?<><KeyRound size={18}/>Vincular vestidor</>:total?'Revisar compra · '+total+' MC':'Guardar avatar'}
      </button>
    </footer>
    {sheet&&<Sheet mode={sheet} close={close} activate={activate} complete={commit} items={toBuy}
      total={total} remaining={balance-total} busy={busy} error={error}/>}
  </main>
}
