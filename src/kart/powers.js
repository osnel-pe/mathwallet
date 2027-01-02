// Reglas compartidas por las salas y el cliente. La sala decide todos los efectos.
export const items={
 nova:{hint:'Aturde al rival · 1,5 s',name:'Nova',color:'#ff657b',note:'Aturde al rival más cercano delante durante 1,5 s. Alcance: 55 m.',reach:55},
 pulse:{hint:'Frena a dos · 2 s',name:'Pulso',color:'#c79aff',note:'Frena hasta dos rivales delante durante 2 s. Alcance: 75 m.',reach:75},
 shield:{hint:'Bloquea un golpe',name:'Escudo',color:'#61fbe0',note:'Bloquea un ataque o un obstáculo durante 5 s.'},
 comet:{auto:true,hint:'Acelera · 2,5 s',name:'Cometa',color:'#58dfff',note:'Acelera durante 2,5 s sin gastar energía.'},
 magnet:{auto:true,hint:'Atrae monedas · 5 s',name:'Imán',color:'#ffcd54',note:'Atrae las monedas de todos los carriles durante 5 s.'}
}
export const kinds=Object.keys(items)
export const powers=()=>({belt:[null,null,null],shield:0,magnet:0,comet:0,stun:0,slow:0,guard:0,cooldown:0,flash:0,fx:null,sequence:0})
export const timers=['shield','magnet','comet','stun','slow','guard','cooldown','flash']
const flash=(p,kind,detail='')=>{p.fx=[++p.sequence,kind,detail];p.flash=kind==='store'||kind==='full'?40:23}
export function collect(p,it){
 const key=it.power,def=items[key]
 if(def.auto){
  p[key]=key==='comet'?50:100
  flash(p,key)
  return true
 }
 const slot=p.belt.indexOf(null)
 if(slot<0){flash(p,'full',key);return false}
 // El índice del objeto en el trazado es único dentro de la carrera.
 p.belt[slot]=[p.lap,it.power]
 flash(p,'store',key)
 return true
}
export function block(p){
 if(!p.shield)return false
 p.shield=0
 p.guard=16
 flash(p,'blocked')
 return true
}
export function usePower(p,active,id){
 const index=p.belt.findIndex(x=>x?.[0]===id)
 if(index<0||p.cooldown||p.stun||p.fall||p.finished||p.quit)return false
 const key=p.belt[index][1],def=items[key]
 if(def.auto)return false
 if(def.reach){
  const targets=active.filter(q=>q!==p&&!q.fall&&!q.finished&&!q.quit&&!q.stun&&!q.guard&&q.d>p.d&&q.d-p.d<=def.reach)
    .sort((a,b)=>a.d-b.d||a.slot-b.slot).slice(0,key==='nova'?1:2)
  if(!targets.length){flash(p,'miss',key);p.cooldown=8;return false}
  let hits=0
  for(const q of targets){
   if(block(q))continue
   q.guard=52;q.boost=q.comet=0
   if(key==='nova'){
    q.stun=30;q.turn=0;q.v=Math.min(7,q.v);q.turboQueued=false
   }else{q.slow=40;q.v=Math.min(18,q.v)}
   flash(q,key==='nova'?'dazed':'drained',p.slot);hits++
  }
  flash(p,hits?key:'defended',hits)
 }else{
  if(p[key]){flash(p,'active',key);return false}
  p.shield=100
  flash(p,key)
 }
 p.belt[index]=null
 p.cooldown=10
 return true
}
export function tickPowers(active,frame){
 for(const p of active){
  for(const k of timers)if(p[k]>0)p[k]--
  if(!p.flash)p.fx=null
 }
 for(const p of active){
  const request=p.use
  p.use=null
  if(request)usePower(p,active,request)
  if(!p.bot||p.fall||p.stun||p.cooldown||frame%29!==p.slot%29)continue
  const ready=p.belt.find(x=>x&&(items[x[1]].reach?
   active.some(q=>q.d>p.d&&q.d-p.d<=items[x[1]].reach&&!q.fall&&!q.guard&&!q.stun):!p[x[1]]))
  if(ready)usePower(p,active,ready[0])
 }
}
export function powerNotice(fx){
 const [,key,v]=fx
 const def=items[key]||items[v]||items[key==='dazed'?'nova':key==='drained'?'pulse':'shield']
 const labels={
  store:def.name+' · Guardado',full:def.name+' · Sin espacio',miss:'Sin rival cerca · lo conservas',
  active:def.name+' ya está activo',blocked:'Escudo · ¡bloqueado!',defended:'Rival protegido',
  nova:'¡Nova! · Rival aturdido',pulse:'Pulso · '+v+(v===1?' rival frenado':' rivales frenados'),
  dazed:'¡Aturdido!',drained:'¡Pulso recibido!',shield:'Escudo activo',magnet:'¡Imán de monedas!',comet:'¡Cometa!'
 }
 return {text:labels[key],hint:key==='store'?def.hint:key==='full'?'3/3 · Sigue en la pista':key==='comet'||key==='magnet'?'Automático · '+def.hint:'',color:def.color,bad:['dazed','drained','defended'].includes(key)}
}
