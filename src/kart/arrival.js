import {clamp} from './world.js'
// Solo presentación. La posición, los Mc y el tiempo siguen siendo los del servidor.
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t)}
export const arrivalDuration=2.7
export const crossingTime=.72
export function approach(track,me,w,h){
 const gap=track.length-me.d
 const blend=smooth((100-gap)/78)
 const portrait=w<h
 // Centrar gradualmente la cámara para que la meta permanezca visible
 // aun cuando el piloto circule por el borde de la carretera.
 const side=me.x*(.74-.61*blend)
 return {gap,blend,side,portrait}
}
export function signLayout(p,w,h,gap){
 const width=clamp(2.37*p.half,Math.min(w*.33,185),Math.min(w*.86,h*1.28))
 const height=width*242/1536
 const x=clamp(p.mid,width/2+5,w-width/2-5)
 const low=Math.min(h*.43,p.y-height*.8)
 const y=clamp(p.y-p.half*1.084+height*.5,h*.265,Math.max(h*.265,low))
 const near=smooth((32-gap)/26)
 return {x,y:y+(h*.30-y)*near,width,height}
}
// El tramo que faltara por ver se recorre antes del cruce, sin extrapolar
// la física ni volver a pedirle al servidor el resultado de la partida.
export function arrivalPose(track,at,elapsed){
 const distance=clamp(track.length-at.d,0,track.length)
 const crossed=elapsed>=crossingTime
 const pre=clamp(elapsed/crossingTime,0,1)
 const post=clamp((elapsed-crossingTime)/(arrivalDuration-crossingTime),0,1)
 const d=crossed?track.length+8*(1-(1-post)**2):track.length-distance*(1-pre)
 const x=at.x*(1-.62*smooth(post))
 return {d,x,crossed,post}
}
