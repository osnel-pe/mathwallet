import {curve,clamp} from './world.js'
import {climb} from './routes.js'
import {approach} from './arrival.js'
// Dos puntos de guardia, uno detrás de la cámara y otro tras el horizonte.
// El asfalto se proyecta también después de la línea de llegada.
export function projection(track,me,w,h,intro,end,small=false){
 const {gap,blend,side:cameraSide,portrait}=approach(track,me,w,h)
 const shot=intro>4.25?2:intro>3.18?1:0
 const horizon=h*(portrait?.36:.365)
 const depth=shot===2?23:shot===1?10:14+blend*3+end*6
 const focus=me.d-depth
 const side=shot===2?.39:shot===1?-.5:cameraSide
 const base=h*(portrait?.755:.807)
 const pitch=(base-horizon)*(14+blend*3+end*4.4)
 const rw=(portrait?w*.53:Math.min(w*.405,h*.71))*(14+blend*1.45+end*3)
 const unit=small?4:2,offset=focus-Math.floor(focus/unit)*unit
 const pieces=[],first=1
 let bend=0,dir=0
 const tilt=climb(track,me.d)
 for(let i=first;i<=Math.ceil(266/unit);i++){
  const z=i*unit-offset,d=z+focus
  if(i===first&&z<.3)continue
  const weight=i===first?1-offset/unit:1
  dir+=curve(track,d)*.0069*weight*unit*.5
  bend+=dir*weight*unit*.5
  const half=rw/z
  // La cámara sigue el desnivel, pero la proyección no puede invertirse.
  const shift=clamp((bend-side)*half,-.69*w,.69*w)
  const mid=w*.5+shift
  let y=horizon+pitch/z+tilt*h*.081*clamp((z-depth)/95,0,1)
  if(pieces.length)y=Math.min(y,pieces[pieces.length-1].y-.09)
  pieces.push({z,d,y,mid,half})
 }
 const project=d=>{
  const z=d-focus
  if(z<4||z>=252)return null
  const i=Math.floor((z-pieces[0].z)/unit),a=pieces[i],b=pieces[i+1]
  if(!a||!b)return null
  const t=clamp((z-a.z)/unit,0,1)
  return {i,z,d,y:a.y+(b.y-a.y)*t,mid:a.mid+(b.mid-a.mid)*t,half:rw/z}
 }
 return {gap,portrait,focus,horizon,pieces,project}
}
