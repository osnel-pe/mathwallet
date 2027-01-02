import {roadRules} from './routes.js'
// Se consulta el servicio únicamente cuando el alumno abre el juego.
// Nunca se envían datos del alumno a la comprobación HTTP.
export const startupMs=90000
const resumeMs=23500
export const defaultServer='wss://mathykart-salas.onrender.com/kart'
export function serverUrl(value){
 const raw=String(value||'').trim()||defaultServer
 const url=raw.replace(/^https:\/\//i,'wss://').replace(/\/+$/,'').replace(/^(wss:\/\/[^/]+)$/i,'$1/kart')
 return /^wss:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::[0-9]+)?\/kart$/i.test(url)&&!/^wss:\/\/tu-servidor(?:[./:]|$)/i.test(url)?url:''
}
// Identificador efímero por alumno y pestaña. No se usa como clave de acceso
// ni se envía a Supabase. Se conserva al recargar la misma pestaña.
const tabs=new Map()
function tabFor(id){
 const key='mw.kart.tab.'+id
 if(tabs.has(key))return tabs.get(key)
 let tab
 try{tab=globalThis.sessionStorage?.getItem(key)}catch{}
 if(!/^[0-9a-f]{32}$/.test(tab||'')){
  if(!globalThis.crypto?.getRandomValues)return undefined
  tab=Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
  try{globalThis.sessionStorage?.setItem(key,tab)}catch{}
 }
 tabs.set(key,tab)
 return tab
}
const moved='MathyKart continúa en otra pestaña. Vuelve a Mis juegos para salir de esta.'
const occupied='Hay otra pestaña de MathyKart conectada. Cierra esa pestaña y pulsa Reintentar.'
export function online(url,user,receive){
 const tab=tabFor(Number(user.id))
 let busyUntil=0
 let active=true,socket,retry,timeout,started=false,latency=0,control=0,lastReply=0
 let deadline=Date.now()+startupMs,attempt=0,stage='opening',health='unknown'
 const probe=new AbortController()
 const report=phase=>{stage=phase;receive({type:'phase',phase,attempt,health})}
 function stop(){
  active=false;probe.abort()
  globalThis.removeEventListener?.('pagehide',pageHide)
  globalThis.removeEventListener?.('pageshow',pageShow)
  clearInterval(heartbeat);clearTimeout(retry);clearTimeout(timeout)
 }
 function lost(message){
  if(!active)return
  stop()
  const ws=socket;socket=null;ws?.close()
  receive({type:'lost',initial:!started,message})
 }
 function problem(){
  if(globalThis.navigator?.onLine===false)return 'Tu dispositivo está sin conexión. Vuelve a conectarte y pulsa Reintentar.'
  if(busyUntil)return occupied
  if(started)return 'Se perdió la conexión con la carrera. Vuelve a entrar para revisar tu avance.'
  if(stage==='profile')return 'La sala respondió, pero no se pudo validar tu perfil. Revisa tu grupo y el periodo escolar.'
  if(health==='origin')return 'Render no reconoce esta dirección de MathWallet. Revisa MATHYKART_ORIGIN en Render.'
  if(health==='ready')return 'Render responde, pero no se pudo abrir la sala. Revisa la dirección de /kart y el origen de MathWallet.'
  return 'No llegó una respuesta de la sala. Comprueba si Render está activo y vuelve a intentarlo.'
 }
 function transmit(a){
  if(socket?.readyState!==1)return
  try{socket.send(JSON.stringify(a))}catch{disconnected(socket,1006)}
 }
 const heartbeat=setInterval(()=>{
  if(!active||!started||deadline||socket?.readyState!==1)return
  if(performance.now()-lastReply>6000)return disconnected(socket,1006)
  transmit({type:'ping',at:performance.now()})
  if(control)transmit({type:'input',value:control})
 },550)
 function disconnected(ws,code){
  if(!active||socket!==ws)return
  clearTimeout(timeout);control=0;socket=null
  if(ws.readyState<2)ws.close()
  if(!deadline)deadline=Date.now()+resumeMs
  if(code===4001)return lost(moved)
  if(code===1008||code===1002||code===1003||Date.now()>=deadline)return lost(problem())
  if(started)receive({type:'reconnecting'})
  else report(busyUntil?'releasing':health==='ready'?'opening':'warming')
  const wait=Math.min(deadline-Date.now(),Math.min(4600,450*2**Math.min(attempt,4)))
  retry=setTimeout(connect,wait)
 }
 function connect(){
  if(!active)return
  const left=deadline-Date.now()
  if(left<=0)return lost(problem())
  let ws
  try{ws=new WebSocket(url)}catch{return lost('No se pudo abrir la dirección de la sala.')}
  socket=ws;attempt++
  if(!started)report(busyUntil?'releasing':attempt===1||health==='ready'?'opening':'warming')
  timeout=setTimeout(()=>disconnected(ws,1006),Math.min(started?9000:70000,left))
  ws.onopen=()=>{
   if(!active||ws!==socket)return
   clearTimeout(timeout)
   timeout=setTimeout(()=>lost('La sala contestó pero no confirmó el perfil. Revisa el periodo y el grupo del alumno.'),Math.min(19000,Math.max(0,deadline-Date.now())))
   if(!started&&!busyUntil)report('profile')
   transmit({type:'perfil',version:3,roadRules,id:Number(user.id),tab})
  }
  ws.onmessage=e=>{
   if(!active||ws!==socket)return
   let m
   try{m=JSON.parse(e.data)}catch{return}
   if(!m||typeof m.type!=='string')return
   lastReply=performance.now()
   if(m.type==='pong'){latency=performance.now()-m.at;return}
   if(m.type==='replaced')return lost(moved)
   if(m.type==='error'&&deadline){
    // Compatibilidad con el servidor anterior y con navegadores sin almacenamiento.
    if(m.code==='pilot_busy'||m.message==='Este piloto ya tiene MathyKart abierto.'){
     if(!busyUntil)busyUntil=Date.now()+17000
     deadline=Math.min(deadline,busyUntil)
     return disconnected(ws,1006)
    }
    return lost(m.message||problem())
   }
   if(m.type==='status'){
    if(m.version!==3||m.gridRules!==1||m.roadRules!==roadRules)return lost('La aplicación y el servidor tienen versiones distintas. Actualiza ambos y vuelve a abrir MathWallet.')
    if(!m.me||String(m.me.id)!==String(user.id))return lost('El servidor no confirmó este perfil. Vuelve a abrir MathWallet.')
    clearTimeout(timeout);probe.abort();started=true;deadline=0;attempt=0;busyUntil=0
    receive({type:'connected'})
   }
   if(m.type==='start')m.delay=Math.max(0,m.delay-Math.min(300,latency/2))
   receive(m)
  }
  ws.onclose=e=>disconnected(ws,e.code)
 }
 // Al recargar, liberar el socket sin enviar un abandono de carrera.
 function pageHide(){
  if(!active)return
  const ws=socket;socket=null
  clearTimeout(retry);clearTimeout(timeout)
  control=0
  ws?.close()
 }
 function pageShow(event){
  if(!active||!event.persisted||socket)return
  deadline=Date.now()+(started?resumeMs:startupMs)
  attempt=0;busyUntil=0
  if(started)receive({type:'reconnecting'})
  connect()
 }
 globalThis.addEventListener?.('pagehide',pageHide)
 globalThis.addEventListener?.('pageshow',pageShow)
 connect()
 // En paralelo para que una respuesta HTTP lenta no retrase una sala disponible.
 if(active&&!started&&typeof fetch==='function'){
  fetch(url.replace(/^wss:/,'https:').replace(/\/kart$/,'/health'),{
   signal:probe.signal,cache:'no-store',credentials:'omit',redirect:'error'
  }).then(async res=>{
   if(!active||started)return
   if(res.status===403){health='origin';return lost(problem())}
   if(!res.ok)return
   const info=await res.json()
   if(!active||started||info?.service!=='MathyKart')return
   if(info.roadRules!==roadRules)return lost('La versión de las pistas no coincide. Actualiza Render y Vercel.')
   health='ready'
   if(!busyUntil&&stage!=='profile')report('opening')
  }).catch(()=>{}) // Una versión anterior puede no ofrecer CORS. La sala decide.
 }
 return {send:a=>{if(a.type==='input')control=a.value;transmit(a)},close:()=>{
  if(!active)return
  stop()
  if(started&&!deadline)transmit({type:'exit'})
  const ws=socket;socket=null;ws?.close()
 }}
}
