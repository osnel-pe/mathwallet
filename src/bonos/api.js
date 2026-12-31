import {supabase} from '../lib/supabase'
async function rpc(nombre, args = {}) {
  if (!supabase) throw new Error('Falta configurar Supabase.')
  const {data, error} = await supabase.rpc(nombre, args)
  if (error) {
    if (error.code === 'PGRST202') throw new Error('Falta instalar la actualización de MathWallet en Supabase.')
    if (error.code === '42501') throw new Error('No hay autorización para esta operación. Revisa los permisos de MathWallet en Supabase.')
    if (error.code === 'P0001') throw new Error(error.message)
    throw new Error('No se pudo confirmar la operación. Revisa tu conexión y vuelve a intentar.')
  }
  return data
}
export const api = {
  calendario: () => rpc('mw_calendario_juego'),
  guardar: (modo, rangos, revision) => rpc('mw_guardar_calendario', {p_modo:modo,p_rangos:rangos,p_revision:revision}),
  estado: id => rpc('mw_estado_juego',{p_alumno:id}),
  girar: (id,dia) => rpc('mw_girar_juego',{p_alumno:id,p_dia:dia}),
  revisar: (grupos,grados) => rpc('mw_revisar_grupal',{p_grupos:grupos,p_grados:grados}),
  entregar: (datos) => rpc('mw_entregar_grupal',datos),
  recibos: () => rpc('mw_recibos_grupales')
}
