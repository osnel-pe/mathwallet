import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Check,Coins,RotateCcw,X,Shirt,Maximize2,Minimize2,Eye,Scissors,Palette,Diamond,Link2,ShoppingBag,ChevronRight} from 'lucide-react'
import {groups,lookOf,modelOf,options,preset,basket} from './catalogo'
import Avatar from './Avatar'
import {atelier,getAvatar,rememberAvatar} from './api'
import './atelier.css'

function folio(){
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  bytes[6]=(bytes[6]&15)|64
  bytes[8]=(bytes[8]&63)|128
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}

const icons={ropa:Shirt,pelo:Scissors,piel:Palette,ojos:Eye,cuello:Link2,aretes:Diamond}
function Choice({item,model,look,owned,onPick,disabled}){
  const chosen=look[item.group]===item.id
  const ownedItem=owned.includes(item.key)
  return <button className="at-item" disabled={disabled} aria-pressed={chosen} onClick={onPick} type="button">
    <span className="at-thumb">
      <Avatar model={model} look={{...look,[item.group]:item.id}} zoom={item.group}/>
      {chosen&&<i><Check size={14} strokeWidth={3}/></i>}
    </span>
    <span className="at-label">{item.label}</span>
    <span className="at-price">{!item.price?'Gratis':ownedItem?'En tu armario':item.price+' MC'}</span>
  </button>
}

function Sheet({close,complete,items,balance,total,remaining,busy,error}){
  const dialog=useRef()
  useEffect(()=>{
    const el=dialog.current
    if(el?.showModal)el.showModal()
    else el?.setAttribute('open','')
    return ()=>{if(el?.open)el.close?.()}
  },[])
  return <dialog className="at-sheet" ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <button className="at-close" aria-label="Cerrar" disabled={busy} onClick={close}><X size={20}/></button>
      <ShoppingBag size={26}/><h2>Confirmar compra</h2>
      <div className="at-line">Saldo disponible<b>{balance} MC</b></div>
      {items.map(i=><div className="at-line" key={i.key}>{i.label}<b>{i.price} MC</b></div>)}
      <div className="at-line at-total">Total<b>{total} MC</b></div>
      <div className="at-line at-after">Saldo restante<b>{remaining} MC</b></div>
      <p>Solo pagas las piezas nuevas. Tus MC acumulados no cambian.</p>
      {error&&<p role="alert" className="at-error">{error}</p>}
      <button className="at-main" onClick={complete} disabled={busy}>{busy?'Guardando…':'Comprar y guardar · '+total+' MC'}</button>
  </dialog>
}

export default function Vestidor({student,onBack,onSave,api=atelier}){
  const id=student.id
  const [initial]=useState(()=>getAvatar(id,student.avatar))
  const [model,setModel]=useState(initial?.modelo||modelOf(student.sexo)||'H')
  const [saved,setSaved]=useState(()=>initial?lookOf(model,initial.look):null)
  const [look,setLook]=useState(saved)
  const [wallet,setWallet]=useState(null)
  const [focus,setFocus]=useState(false)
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
  const toBuy=look?basket(model,look,owned):[]
  const total=toBuy.reduce((sum,i)=>sum+i.price,0)
  const balance=Number(wallet?.saldo??student.saldo??0)
  const dirty=!!saved&&Object.keys(saved).some(k=>saved[k]!==look[k])
  const enough=total<=balance
  const change=next=>{setLook(next);receipt.current=null;setError('');setNote('')}
  function applyServerState(data){
    if(!data?.modelo)throw Error('No se pudo identificar el modelo de tu perfil.')
    const confirmed=rememberAvatar(id,data)
    if(!confirmed||confirmed.revision>data.revision)throw Error('El vestidor cambió. Vuelve a abrirlo para actualizarlo.')
    const original=confirmed.look
    setModel(data.modelo)
    setSaved(original)
    setWallet(data)
    setLook(original)
    if(data.modelo==='H')setTab(prev=>prev==='aretes'?'ropa':prev)
  }
  useEffect(()=>{
    active.current=true
    let current=true
    api.open(id).then(data=>{
      if(current)applyServerState(data)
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
  function commit(){
    if(!wallet||!dirty||!enough)return
    run(async()=>{
      receipt.current??=folio()
      const r=await api.save(id,look,wallet.revision,total,receipt.current)
      if(!active.current){rememberAvatar(id,r);return}
      applyServerState(r)
      receipt.current=null
      close();setNote(total?'Compra guardada · -'+total+' MC':'Avatar guardado')
      onSave?.(r)
    })
  }
  function submit(){
    if(!wallet||!dirty||busy||!enough)return
    setError('')
    if(total)setSheet('buy')
    else commit()
  }
  const selection=look&&options(model,tab).find(i=>i.id===look[tab])
  const name=selection?.label
  const tabsList=tabs.map(g=>{
    const Icon=icons[g]
    return <button key={g} type="button" disabled={busy} aria-pressed={g===tab}
      onClick={()=>{setTab(g);content.current.scrollTop=0}}><Icon size={16}/>{groups[g]}</button>
  })
  return <main className={'app-shell at-page'+(focus?' at-expanded':'')}>
    <header>
      <button className="at-back" type="button" aria-label="Volver al perfil" onClick={onBack} disabled={busy}><ArrowLeft size={22}/></button>
      <h1>Outfit <em>Sigma</em></h1>
      <span className="at-balance"><Coins size={17}/>{balance} MC</span>
    </header>
    <div className="at-content">
      <div className="at-stage">
        <div className="at-stage-title"><small>{groups[tab]}</small><strong>{name||'Mi avatar'}</strong></div>
        <div className="at-figure">{look?<Avatar large model={model} look={look}/>:<span className="at-loading" role="status">{busy?'Cargando avatar…':'Avatar no disponible'}</span>}</div>
        <div className="at-tools">
        <button className="at-zoom" type="button" aria-label={focus?'Volver al catálogo':'Ampliar avatar'} aria-pressed={focus} onClick={()=>setFocus(!focus)}>{focus?<Minimize2 size={19}/>:<Maximize2 size={19}/>}</button>
        <button className="at-reset" type="button" aria-label="Revertir cambios" onClick={()=>change(saved)} disabled={!dirty||busy||!wallet}><RotateCcw size={17}/></button>
        </div>
        <div className="at-presets">
          <button type="button" disabled={busy||!wallet} onClick={()=>change(preset(model,'paris',look))}>Elegante</button>
          <button type="button" disabled={busy||!wallet} onClick={()=>change(preset(model,'urban',look))}>Urbano</button>
        </div>
      </div>
      <div className="at-closet" hidden={focus}>
        <nav aria-label="Categorías del vestidor">{tabsList}</nav>
        <div className="at-scroll" ref={content} tabIndex={0} role="region" aria-label={'Opciones de '+groups[tab]}>
        {look&&<div className="at-grid" key={tab}>
          {options(model,tab).map(item=><Choice item={item} model={model} owned={owned} look={look} disabled={busy||!wallet} key={item.id}
           onPick={()=>{if(!busy&&wallet)change({...look,[tab]:item.id})}}/>)}
        </div>}
        </div>
      </div>
    </div>
    <footer className="at-foot">
      {wallet&&<div className={enough?"at-summary":"at-summary at-short"} aria-live="polite" aria-atomic="true">
        <span>Total a pagar<b>{total} MC</b></span>
        <span>{enough?'Te quedan':'Te faltan'}<b>{Math.abs(balance-total)} MC</b></span>
      </div>}
      {error&&!sheet?<p className="at-error" role="alert">{error}</p>:note?<p role="status">{note}</p>:null}
      <button type="button" className="at-main" disabled={busy||!wallet||!dirty||!enough} onClick={submit}>
        {total?<ShoppingBag size={18}/>:<Check size={18}/>}
        {busy?'Un momento…':!wallet?'Vestidor no disponible':!enough?'Saldo insuficiente':total?'Revisar compra':'Guardar avatar'}
        {total>0&&enough&&<ChevronRight size={16}/>}
      </button>
    </footer>
    {sheet&&<Sheet close={close} balance={balance} complete={commit} items={toBuy}
      total={total} remaining={balance-total} busy={busy} error={error}/>}
  </main>
}
