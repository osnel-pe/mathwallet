// Solo se intenta conectar mientras el alumno tiene abierto MathyKart.
// La primera conexión puede despertar una instancia gratuita de Render.
import {roadRules} from './routes.js'
const startupMs=135000
const resumeMs=23500
const attemptMs=23000

export function online(url,user,receive){
 let active=true,socket,delay=1000,retry,timeout,started=false,latency=0,control=0,lastReply=0
 let deadline=Date.now()+startupMs,refused=false
 const transmit=a=>{if(socket?.readyState===1)socket.send(JSON.stringify(a))}
 const heartbeat=setInterval(()=>{
  if(!active||socket?.readyState!==1||!started||deadline)return
  if(performance.now()-lastReply>5000){const ws=socket;disconnected(ws,1006);ws.close();return}
  transmit({type:'ping',at:performance.now()})
  if(control)transmit({type:'input',value:control})
 },550)
 function stop(){
  active=false
  clearInterval(heartbeat);clearTimeout(retry);clearTimeout(timeout)
 }
 function lost(){
  if(!active)return
  stop()
  const ws=socket;socket=null
  ws?.close()
  receive({type:'lost',initial:!started})
 }
 function disconnected(ws,code){
  if(!active||socket!==ws)return
  clearTimeout(timeout);control=0;socket=null
  if(refused||code===1008||code===1002||code===1003)return lost()
  if(!deadline)deadline=Date.now()+resumeMs
  const remaining=deadline-Date.now()
  if(remaining<=0)return lost()
  receive({type:started?'reconnecting':'warming'})
  if(!active)return
  const wait=Math.min(remaining,Math.round(delay*(1+Math.random()*.25)))
  retry=setTimeout(connect,wait)
  delay=Math.min(8000,delay*2)
 }
 function connect(){
  if(!active)return
  const left=deadline-Date.now()
  if(left<=0)return lost()
  let ws
  try{ws=new WebSocket(url)}catch{return lost()}
  socket=ws;refused=false
  timeout=setTimeout(()=>{
   if(!active||ws!==socket)return
   ws.close()
   disconnected(ws,1006)
  },Math.min(attemptMs,left))
  ws.onopen=()=>{
   if(active&&ws===socket)transmit({type:'perfil',version:3,roadRules,id:Number(user.id)})
  }
  ws.onmessage=e=>{
   if(!active||ws!==socket)return
   let m
   try{m=JSON.parse(e.data)}catch{return}
   if(!m||typeof m.type!=='string')return
   lastReply=performance.now()
   if(m.type==='pong'){
    latency=performance.now()-m.at
    return
   }
   if(m.type==='error'&&deadline){
    refused=true
    receive(m)
    return lost()
   }
   if(m.type==='status'){
    if(m.version!==3||m.gridRules!==1||m.roadRules!==roadRules){
     receive({type:'error',message:'El servidor todavía no tiene la actualización de puentes y playas. Vuelve a intentar cuando termine el despliegue.'})
     return lost()
    }
    clearTimeout(timeout);started=true;deadline=0;delay=450
    receive({type:'connected'})
   }
   if(m.type==='start')m.delay=Math.max(0,m.delay-Math.min(300,latency/2))
   receive(m)
  }
  ws.onclose=e=>disconnected(ws,e.code)
 }
 connect()
 return {send:a=>{if(a.type==='input')control=a.value;transmit(a)},close:()=>{
  if(!active)return
  stop()
  if(started&&!deadline)transmit({type:'exit'})
  const ws=socket;socket=null;ws?.close()
 }}
}
