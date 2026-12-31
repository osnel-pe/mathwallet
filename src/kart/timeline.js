import {clamp,tick} from './world.js'
// Buffer común de interpolación. Ningún coche se extrapola solo.
export function timeline(players,delay=100){
 let frames=[],cursor=-1,stamp=0,period=0,latest=0,prev=0
 const keys=['d','x','v','boost','hit','coins','energy','turn','finished','quit','eventId','effect','delta']
 const packet=(frame,t)=>{
  if(!frame?.players||frame.players.length!==players.length||frame.frame<=latest)return
  const delta=frame.frame-latest
  if(prev){
   const jitter=Math.abs(t-prev-delta*50)
   period=.9*period+.1*Math.min(160,jitter)
  }
  prev=t;latest=frame.frame
  if(!frames.length)frames.push({frame:0,players:players.map(p=>keys.map(k=>p[k]))})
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
  if(latest-cursor>16)cursor=latest-wait
  while(frames.length>2&&frames[1].frame<=cursor)frames.shift()
  const a=frames[0],b=frames[1]||a
  const mix=clamp((cursor-a.frame)/Math.max(1,b.frame-a.frame),0,1)
  for(let j=0;j<players.length;j++){
   const p=players[j],x=a.players[j],y=b.players[j]
   for(const k of [0,1,2,7])p[keys[k]]=x[k]+(y[k]-x[k])*mix
   const state=mix>=1?y:x
   for(const k of [3,4,5,6,8,9,10,11,12])p[keys[k]]=state[k]
  }
  return cursor*tick
 }
 return {packet,read}
}
