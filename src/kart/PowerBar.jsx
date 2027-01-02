import React from 'react'
import {Bomb,Shield,Magnet,Radio,Orbit,Plus,Flag} from 'lucide-react'
import {items,kinds,powerNotice} from './powers.js'
const symbols={nova:Bomb,pulse:Radio,shield:Shield,comet:Orbit,magnet:Magnet}
export function PowerGuide(){
 return <details className="mk-guide">
  <summary>Objetos de pista · hasta 3</summary>
  <p>Recoge las cápsulas y toca su icono para usarlas. En teclado: 1, 2 o 3. Si no hay rival delante, conservas el ataque.</p>
  {kinds.map(k=>{
   const Symbol=symbols[k]
   return <div key={k}><Symbol color={items[k].color}/><span><b>{items[k].name} · </b>{items[k].note}</span></div>
  })}
 </details>
}
export function StartLights({delay,go}){
 if(delay>3||(!go&&delay<=0))return null
 const n=Math.max(0,Math.ceil(delay))
 return <div className={'mk-lights'+(n?'':' mk-launch')} role="status">
  <div className="mk-lamps">{[3,2,1].map(i=><i className={i>=n?'lit':''} key={i}/>)}</div>
  <b key={n}>{n||'¡YA!'}</b>
  {n===0&&<Flag/>}
 </div>
}
export function PowerBar({hud,useItem,rivals}){
 const belt=hud.belt||[null,null,null]
 const locked=hud.delay>0||hud.stun||hud.fall||hud.cooldown
 const fx=hud.fx?powerNotice(hud.fx):null
 const active=['shield','magnet','comet','stun','slow'].filter(k=>hud[k]>0)
 const status=active.map(k=>(items[k]?.name||(k==='stun'?'Aturdido':'Frenado'))+' '+(hud[k]/20).toFixed(1)+' s').join(' · ')
 return <>
  {hud.delay<=0&&(fx||status)&&<div className={'mk-power-alert'+(fx?.bad||hud.stun||hud.slow?' mk-danger':'')} style={{'--glow':fx?.color||items[active[0]]?.color||'#ff687c'}} role="status">
   {fx&&<strong>{fx.text}</strong>}{status&&<small>{status}</small>}
  </div>}
  <div className="mk-belt" role="group" aria-label="Objetos de carrera">
   {belt.map((item,index)=>{
    const k=item?.[1],info=items[k],Symbol=symbols[k]||Plus
    const near=info?.reach&&rivals.some(q=>q>0&&q<=info.reach)
    return <button key={index} className={item?'mk-filled':'mk-empty'} style={{'--glow':info?.color||'#93acc0'}}
     aria-label={info?'Usar '+info.name+' · '+info.note:'Ranura vacía '+(index+1)}
     title={info?.note} disabled={!item||!!locked} onClick={()=>useItem(index)}>
     <span><Symbol size={23} strokeWidth={2.4}/></span>
     {info&&<b>{info.name}</b>}
     {near&&<i aria-label="Rival al alcance"/>}
    </button>
   })}
  </div>
 </>
}
