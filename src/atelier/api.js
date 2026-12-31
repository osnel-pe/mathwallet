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
export const atelier={
  profiles:ids=>rpc('perfiles',{p_ids:ids}),
  open:id=>rpc('abrir',{p_alumno:id}),
  save:(id,look,revision,total,folio)=>rpc('guardar',{
    p_alumno:id,p_look:look,p_revision:revision,p_total:total,p_folio:folio
  })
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
