import {supabase} from '../lib/supabase'
import {useEffect,useState} from 'react'
import {lookOf} from './catalogo'

// Solo guardamos el retrato confirmado. Nunca el saldo, el inventario ni un borrador.
const portraits=new Map()
const changes=new Map()
const key=id=>'mathwallet:outfit:v1:'+String(id)
function normalize(value){
  if(!value||!['H','M'].includes(value.modelo)||!value.look||typeof value.look!=='object'||Array.isArray(value.look))return null
  const result={modelo:value.modelo,look:lookOf(value.modelo,value.look)}
  if(Number.isSafeInteger(value.revision)&&value.revision>=0)result.revision=value.revision
  return result
}
export function getAvatar(id,fallback=null){
  if(id==null)return null
  const k=String(id)
  if(portraits.has(k))return portraits.get(k)
  let saved=null
  try{saved=normalize(JSON.parse(localStorage.getItem(key(k))))}catch{}
  const initial=saved||normalize(fallback)
  if(initial)portraits.set(k,initial)
  return initial
}
export function rememberAvatar(id,record){
  const next=normalize(record)
  if(id==null||!next)return null
  const k=String(id)
  const prev=getAvatar(k)
  if(prev?.revision!=null&&next.revision!=null&&next.revision<prev.revision)return prev
  if(next.revision==null&&prev?.revision!=null&&JSON.stringify(next.look)===JSON.stringify(prev.look))next.revision=prev.revision
  portraits.set(k,next)
  changes.set(k,(changes.get(k)||0)+1)
  try{localStorage.setItem(key(k),JSON.stringify(next))}catch{}
  return next
}
async function rpc(name,args){
  if(!supabase)throw Error('No hay conexión con MathWallet.')
  const {data,error}=await supabase.rpc('mw_atelier_'+name,args)
  if(error){
    if(error.code==='PGRST202')throw Error('Falta instalar el vestidor en Supabase.')
    if(error.code==='P0001')throw Error(error.message)
    throw Error('No se pudo confirmar la operación. Vuelve a abrir el vestidor para revisar tu saldo.')
  }
  return data
}
export const atelier={
  profiles:ids=>rpc('perfiles',{p_ids:ids}),
  open:id=>rpc('abrir',{p_alumno:id}),
  save:(id,look,revision,total,folio)=>rpc('guardar',{
    p_alumno:id,p_look:look,p_revision:revision,p_total:total,p_folio:folio
  })
}
export function useAvatars(ids,api=atelier){
  const list=Array.from(new Set(ids.filter(Boolean).map(String))).slice(0,20).join(',')
  const [,redraw]=useState(0)
  useEffect(()=>{
    if(!list)return
    let active=true,seq=0
    const keys=list.split(',')
    const load=()=>{
      const req=++seq
      const before=keys.map(k=>changes.get(k))
      api.profiles(keys).then(data=>{
        if(!active||req!==seq)return
        keys.forEach((k,i)=>{
          // Una consulta iniciada antes de una compra no puede deshacerla.
          if(before[i]===changes.get(k)&&data?.[k])rememberAvatar(k,data[k])
        })
        redraw(v=>v+1)
      }).catch(()=>{})
    }
    load()
    const refresh=()=>{if(document.visibilityState==='visible')load()}
    const sync=e=>{
      if(!e.key||!keys.some(k=>key(k)===e.key))return
      const k=keys.find(k=>key(k)===e.key)
      try{if(e.newValue&&rememberAvatar(k,JSON.parse(e.newValue)))redraw(v=>v+1)}catch{}
    }
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('storage',sync)
    return ()=>{active=false;document.removeEventListener('visibilitychange',refresh);window.removeEventListener('storage',sync)}
  },[list,api])
  const result={}
  if(list)for(const k of list.split(','))result[k]=getAvatar(k)
  return result
}
