import {supabase} from '../lib/supabase'
import {useEffect,useState} from 'react'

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
const key=id=>'mathwallet_atelier_'+id
const token=id=>{try{return localStorage.getItem(key(id))}catch{return null}}
const args=id=>({p_alumno:id,p_sesion:token(id)})
export const atelier={
  profiles:ids=>rpc('perfiles',{p_ids:ids}),
  issue:(id,revoke=false)=>rpc('codigo',{p_alumno:id,p_revocar:revoke}),
  async activate(id,code){
    const secret=await rpc('activar',{p_alumno:id,p_codigo:code})
    try{localStorage.setItem(key(id),secret)}
    catch{throw Error('Permite el almacenamiento del navegador y pide un código nuevo.')}
    return this.open(id)
  },
  async open(id){
    if(!token(id))return null
    try{return await rpc('abrir',args(id))}
    catch(e){
      if(e.message.startsWith('Vincula tu vestidor')){
        localStorage.removeItem(key(id))
        return null
      }
      throw e
    }
  },
  save:(id,look,revision,total,folio)=>rpc('guardar',{...args(id),p_look:look,p_revision:revision,p_total:total,p_folio:folio}),
  async close(id){
    if(!id||!token(id))return
    const params=args(id)
    localStorage.removeItem(key(id))
    await rpc('cerrar',params)
  }
}
export function useAvatars(ids,api=atelier){
  const list=Array.from(new Set(ids.filter(Boolean).map(String))).slice(0,20).join(',')
  const [portraits,setPortraits]=useState({})
  useEffect(()=>{
    if(!list)return
    let active=true,seq=0
    const load=()=>{
      const req=++seq
      api.profiles(list.split(',')).then(data=>{
        if(active&&req===seq)setPortraits(data||{})
      }).catch(()=>{})
    }
    load()
    const refresh=()=>{if(document.visibilityState==='visible')load()}
    document.addEventListener('visibilitychange',refresh)
    return ()=>{active=false;document.removeEventListener('visibilitychange',refresh)}
  },[list,api])
  return portraits
}
