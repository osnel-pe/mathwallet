import {clamp,tick} from './world.js'
// Buffer común de interpolación. Ningún coche se extrapola solo.
export function timeline(players,delay=100){
 let frames=[],cursor=-1,stamp=0,period=0,latest=0,prev=0
 const keys=['d','x','v','boost','hit','coins','energy','turn','finished','quit','eventId','effect','delta','fall','edge','belt','shield','magnet','comet','stun','slow','cooldown','fx','lap','flash','guard']
 const packet=(frame,t)=>{
  if(!Number.isSafeInteger(frame?.frame)||!Array.isArray(frame.players)||frame.players.length!==players.length||frame.frame<=latest)return
  if(frame.players.some(a=>!Array.isArray(a)||a.length<13||![0,1,2,3,4,5,6,7,8,10,12].every(i=>Number.isFinite(a[i]))||Math.abs(a[0])>5000||Math.abs(a[1])>1.1))return
  const delta=frame.frame-latest
  if(prev){
   const jitter=Math.abs(t-prev-delta*50)
   period=.9*period+.1*Math.min(160,jitter)
  }
  prev=t;latest=frame.frame
  if(!frames.length)frames.push({frame:0,players:players.map(p=>keys.map(k=>p[k]))})
  // Tras una pausa, enlazar desde el último cuadro visible, sin volver
  // a pintar la parrilla de salida ni saltar bruscamente al último paquete.
  if(cursor>=0&&frame.frame-cursor>10){
   frames=[{frame:frame.frame-6,players:players.map(p=>keys.map(k=>p[k]))}]
   cursor=frame.frame-6
  }
  frames.push(frame)
  if(frames.length>40)frames.shift()
 }
 function read(t){
  if(!frames.length)return 0
  const wait=(delay+Math.min(130,period*2))/50
  if(cursor<0)cursor=Math.max(0,latest-wait)
  const dt=clamp((t-(stamp||t))/50,0,4)
  stamp=t
  const diff=latest-wait-cursor
  cursor=Math.min(latest,cursor+dt*clamp(1+diff*.11,.72,1.32))
  if(latest-cursor>16)cursor=Math.max(cursor,latest-wait)
  while(frames.length>2&&frames[1].frame<=cursor)frames.shift()
  const a=frames[0],b=frames[1]||a
  const mix=clamp((cursor-a.frame)/Math.max(1,b.frame-a.frame),0,1)
  for(let j=0;j<players.length;j++){
   const p=players[j],x=a.players[j],y=b.players[j]
   for(const k of [0,1,2,7])p[keys[k]]=x[k]+(y[k]-x[k])*mix
   if(x[13]&&!y[13]&&mix<1){p.d=x[0];p.x=x[1]}
   const state=mix>=1?y:x
   for(const k of [3,4,5,6,8,9,10,11,12])p[keys[k]]=state[k]
   p.fall=state[13]||0;p.edge=state[14]||0
   p.belt=state[15]||[null,null,null]
   for(let k=16;k<=21;k++)p[keys[k]]=state[k]||0
   p.fx=state[22]||null;p.lap=state[23]||0;p.flash=state[24]||0;p.guard=state[25]||0
  }
  return cursor*tick
 }
 return {packet,read}
}
