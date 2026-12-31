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
 let active=true
 const socket=new WebSocket(url)
 socket.onopen=()=>socket.send(JSON.stringify({type:'login',id:user.id,token}))
 socket.onmessage=e=>{if(active)receive(JSON.parse(e.data))}
 socket.onclose=()=>{if(active)receive({type:'lost'})}
 return {send:a=>{if(socket.readyState===1)socket.send(JSON.stringify(a))},close:()=>{active=false;socket.close()}}
}
