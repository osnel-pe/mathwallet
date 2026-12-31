import {league} from './league.js'
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random()
export function practice(student,avatar,grade,period,receive){
 const key='mk:practice:1:'+period+':'+grade+':'+student.id
 let used=0
 try{used=Math.min(50,Math.max(0,parseInt(localStorage.getItem(key))||0))}catch{}
 const wallet={live:false,seed:()=>Math.floor(Math.random()*2147483647),uuid:uid,reserve:async()=>{
  try{localStorage.setItem(key,String(p.used+1))}catch{}
 },reward:async(id,p,n,coins)=>coins}
 const engine=league(wallet)
 const p=engine.add({id:student.id,name:student.nombre||'Piloto',group:student.grupo,avatar,grade,period,used},receive)
 const id=setInterval(engine.pulse,50)
 return {send:a=>engine.act(p,a).catch(e=>receive({type:'error',message:e.message})),close:()=>{clearInterval(id);engine.remove(p)}}
}
export function online(url,user,token,receive){
 let active=true,socket,delay=450,retry,deadline=0,timeout,started=false,latency=0,control=0
 const transmit=a=>{if(socket?.readyState===1)socket.send(JSON.stringify(a))}
 const heartbeat=setInterval(()=>{
  if(!active||socket?.readyState!==1)return
  transmit({type:'ping',at:performance.now()})
  if(control)transmit({type:'input',value:control})
 },550)
 function connect(){
  if(!active)return
  const ws=new WebSocket(url);socket=ws
  timeout=setTimeout(()=>ws.close(),9500)
  ws.onopen=()=>transmit({type:'login',id:user.id,token})
  ws.onmessage=e=>{
   if(!active||ws!==socket)return
   const m=JSON.parse(e.data)
   if(m.type==='pong'){
    latency=performance.now()-m.at
    return
   }
   if(m.type==='status'){
    clearTimeout(timeout);started=true;deadline=0;delay=450
    receive({type:'connected'})
   }
   if(m.type==='start')m.delay=Math.max(0,m.delay-Math.min(300,latency/2))
   receive(m)
  }
  ws.onclose=e=>{
   if(!active||ws!==socket)return
   clearTimeout(timeout);control=0
   if(!deadline)deadline=Date.now()+23500
   if(!started||Date.now()>deadline||e.code===1008){receive({type:'lost'});return}
   receive({type:'reconnecting'})
   retry=setTimeout(connect,delay);delay=Math.min(3000,delay*1.7)
  }
 }
 connect()
 return {send:a=>{if(a.type==='input')control=a.value;transmit(a)},close:()=>{
  active=false;clearInterval(heartbeat);clearTimeout(retry);clearTimeout(timeout)
  transmit({type:'exit'});socket?.close()
 }}
}
