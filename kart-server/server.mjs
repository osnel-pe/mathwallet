import {WebSocketServer} from 'ws'
import {randomInt,randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {league} from '../src/kart/league.js'
const port=Number(process.env.PORT||8787),host='0.0.0.0'
const origin=process.env.MATHYKART_ORIGIN?.trim().replace(/\/$/,'')
const root=process.env.SUPABASE_URL?.replace(/\/$/,'')
const key=(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim()
if((!/^https:\/\/[^/]+$/.test(origin)||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(root)||!key))throw Error('Revisa MATHYKART_ORIGIN, SUPABASE_URL y la clave privada de Supabase.')
const rpc=async(name,args,token)=>{
 const headers={apikey:key,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 else if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key
 const res=await fetch(root+(name?'/rest/v1/rpc/mw_kart_'+name:'/auth/v1/user'),{
  method:name?'POST':'GET',headers,body:name?JSON.stringify(args):undefined,signal:AbortSignal.timeout(8000)
 })
 if(!res.ok&&name==='v3_inicio'){
  const detail=await res.json().catch(()=>null)
  if(detail?.message==='MathyKart está cerrado por el maestro.')throw Error(detail.message)
 }
 if(!res.ok)throw Error(!name?'La sesión de alumno no está vigente.':name==='v3_perfil'?'No se verificó tu cuenta. Revisa el vínculo de alumno y la instalación de MathyKart v3.':'No se confirmó la carrera. Revisa el periodo y el registro de premios.')
 return res.json()
}
const access=async()=>{
 const state=await rpc('estado',{})
 if(typeof state?.abierto!=='boolean'||!Number.isInteger(state.revision))throw Error('No se pudo comprobar el control de MathyKart.')
 return state
}
const wallet={
 access,
 uuid:randomUUID,seed:()=>randomInt(1,2147483647),
 async reserve(id,members,track,solo){
  const args={p_folio:id,p_alumnos:members.map(p=>Number(p.id)),p_pista:track,p_periodo:members[0].periodNumber,p_ciclo:members[0].cycle,p_solo:solo}
  let ok
  try{ok=await rpc('v3_inicio',args)}
  catch(e){
   if(!['TimeoutError','AbortError','TypeError'].includes(e.name))throw e
   ok=await rpc('v3_inicio',args)
  }
  if(ok!==true)throw Error('No se confirmó el inicio de carrera.')
 },
 async reward(id,p,place,coins){
  return rpc('v3_cierre',{p_folio:id,p_alumno:Number(p.id),p_puesto:place,p_monedas:coins})
 }
}
const game=league(wallet)
const server=createServer((req,res)=>{
 if(req.url==='/health'){
  res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'})
  res.end('MathyKart v3 · ok')
 }
 else if(req.url==='/estado'){
  access().then(data=>{res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end(data.abierto?'MathyKart · abierto':'MathyKart · cerrado')})
   .catch(()=>{res.writeHead(503);res.end('No se pudo leer el estado de MathyKart en Supabase.')})
 }
 else{res.writeHead(404);res.end()}
})
const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 if(req.headers.origin!==origin||req.url!=='/kart'||wss.clients.size>=400){socket.destroy();return}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
})
wss.on('connection',ws=>{
 let player,checking=false,count=0,last=Date.now()
 const timeout=setTimeout(()=>{if(!player)ws.close(1008)},24000)
 ws.alive=true;ws.on('pong',()=>{ws.alive=true})
 const reply=m=>{
  if(ws.readyState!==1)return
  if(m.type==='frame'&&ws.bufferedAmount>16000)return
  ws.send(JSON.stringify(m))
 }
 ws.on('error',()=>{})
 ws.on('close',()=>{clearTimeout(timeout);if(ws.explicit)game.remove(player);else game.detach(player)})
 ws.on('message',async data=>{
  if(Date.now()-last>1000){count=0;last=Date.now()}
  if(++count>45){ws.close(1008);return}
  try{
   const a=JSON.parse(data.toString())
   if(player){
    if(a.type==='exit'){ws.explicit=true;game.remove(player);ws.close(1000);return}
    if(a.type==='ping'){reply({type:'pong',at:a.at});return}
    await game.act(player,a);return
   }
   if(checking||a.type!=='login'||!Number.isSafeInteger(+a.id)||+a.id<1)throw Error('Acceso no válido.')
   checking=true
   if(a.version!==3)throw Error('Actualiza MathWallet para entrar a MathyKart.')
   if(typeof a.token!=='string'||a.token.length<20)throw Error('Se necesita una cuenta vinculada.')
   const auth=await rpc(null,null,a.token)
   const user=await rpc('v3_perfil',{p_uid:auth.id,p_alumno:+a.id})
   if(!user||Number(user.id)!==+a.id||![1,2].includes(user.grade)||!user.periodNumber)throw Error('No se confirmó la cuenta del alumno.')
   const previous=game.people.get(String(user.id))
   if(!previous?.race&&!previous?.pending&&!(await access()).abierto)throw Error('MathyKart está cerrado por el maestro.')
   if(ws.readyState!==1)return
   player=game.attach(user,reply);clearTimeout(timeout)
  }catch(err){
   reply({type:'error',message:err instanceof SyntaxError?'Formato incorrecto.':err.message})
   if(!player)ws.close(1008)
  }
 })
})
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping()}}},7500)
setInterval(game.pulse,50)
server.listen(port,host,()=>console.log('MathyKart v3 · Servidor de salas · '+port))
