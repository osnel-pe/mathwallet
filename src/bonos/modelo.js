export const figuras = [
  ['Fórmulas', '/sorteo/formulas.webp'],
  ['iS', '/sorteo/is.webp'],
  ['Secundaria Bilingüe', '/sorteo/secundaria.webp'],
  ['Mathy', '/mathy.png'],
  ['MathWallet', '/logo.png']
]
export const formato = n => Number(n).toLocaleString('es-MX')
export const fecha = d => d.split('-').reverse().join('/')
export function hoySonora(d = new Date()) {
  const fields = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Hermosillo', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(d)
  return ['year','month','day'].map(k => fields.find(x => x.type === k).value).join('-')
}
export function juegoAbierto({modo, rangos}, dia) {
  if (modo === 'pausado') return false
  if (modo === 'mensual' && Number(dia.slice(-2)) <= 15) return true
  return rangos.some(r => r.inicio <= dia && dia <= r.fin)
}
export function premio(rodillos) {
  return [0,20,8,4][new Set(rodillos).size]
}
export function ordenarRangos(rangos) {
  return [...rangos].sort((a,b)=>a.inicio.localeCompare(b.inicio))
}
export const fechaRango = r => fecha(r.inicio) + ' — ' + fecha(r.fin)
