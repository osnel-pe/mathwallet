import {WebSocketServer} from 'ws'
import {randomInt,randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {roadRules} from '../src/kart/routes.js'
import {league} from '../src/kart/league.js'
const port=Number(process.env.PORT||8787),host='0.0.0.0'
const origin=process.env.MATHYKART_ORIGIN?.trim().replace(/\/$/,'')
const root=process.env.SUPABASE_URL?.replace(/\/$/,'')
const key=(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim()
if((!/^https:\/\/[^/]+$/.test(origin)||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(root)||!key))throw Error('Revisa MATHYKART_ORIGIN, SUPABASE_URL y la clave privada de Supabase.')
const rpc=async(name,args)=>{
 const headers={apikey:key,'Content-Type':'application/json'}
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key
 const res=await fetch(root+'/rest/v1/rpc/mw_kart_'+name,{
  method:'POST',headers,body:JSON.stringify(args),signal:AbortSignal.timeout(8000)
 })
 if(!res.ok){
  const detail=await res.json().catch(()=>null)
  if(detail?.message==='MathyKart está cerrado por el maestro.')throw Error(detail.message)
  if(detail?.code==='PGRST202')throw Error('Falta instalar el SQL 11 de acceso directo de MathyKart.')
  if(res.status===401||res.status===403)throw Error('El servidor no pudo validar el acceso a MathWallet. Avisa al administrador.')
  if(name==='v3_perfil_directo')throw Error('No se pudo abrir el perfil de MathyKart. Revisa el grupo y el periodo del alumno.')
  throw Error('No se confirmó la carrera. Revisa el periodo y el registro de premios.')
 }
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
  try{ok=await rpc('v3_inicio_directo',args)}
  catch(e){
   if(!['TimeoutError','AbortError','TypeError'].includes(e.name))throw e
   ok=await rpc('v3_inicio_directo',args)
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
  const from=req.headers.origin
  const headers={'Cache-Control':'no-store','Vary':'Origin'}
  if(from){
   // Únicamente datos públicos de diagnóstico. El WebSocket conserva
   // la validación de origen y no se admiten orígenes alternativos.
   headers['Access-Control-Allow-Origin']=from
   if(from!==origin){res.writeHead(403,headers);return res.end('Origen incompatible')}
   res.writeHead(200,{...headers,'Content-Type':'application/json; charset=utf-8'})
   return res.end(JSON.stringify({service:'MathyKart',roadRules}))
  }
  res.writeHead(200,{...headers,'Content-Type':'text/plain; charset=utf-8'})
  res.end('MathyKart v3 · ok · pistas '+roadRules)
 }
 else if(req.url==='/directo'){
  res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'})
  res.end('MathyKart · acceso directo')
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
  if(m.type==='frame'&&ws.bufferedAmount>16000&&!m.players.some(p=>p[8]))return
  ws.send(JSON.stringify(m))
  if(m.type==='replaced')ws.close(4001,'Nueva conexión')
 }
 ws.on('error',()=>{})
 // El socket sustituido no puede desconectar ni abandonar la nueva partida.
 const owns=()=>player&&player.send===reply&&game.people.get(player.id)===player
 ws.on('close',()=>{
  clearTimeout(timeout)
  if(!owns())return
  if(ws.explicit)game.remove(player);else game.detach(player)
 })
 ws.on('message',async data=>{
  if(Date.now()-last>1000){count=0;last=Date.now()}
  if(++count>45){ws.close(1008);return}
  try{
   const a=JSON.parse(data.toString())
   if(player){
    if(!owns())return
    if(a.type==='exit'){ws.explicit=true;game.remove(player);ws.close(1000);return}
    if(a.type==='ping'){reply({type:'pong',at:a.at});return}
    await game.act(player,a);return
   }
   if(a.type==='login')throw Error('Actualiza MathWallet para entrar desde tu perfil.')
   if(checking||a.type!=='perfil'||!Number.isSafeInteger(a.id)||a.id<1)throw Error('Acceso no válido.')
   checking=true
   if(a.tab!==undefined&&!(typeof a.tab==='string'&&/^[0-9a-f]{32}$/.test(a.tab)))throw Error('Sesión de pestaña inválida.')
   if(a.version!==3||a.roadRules!==roadRules)throw Error('Actualiza MathWallet para entrar a MathyKart. La versión de las pistas no coincide.')
   const user=await rpc('v3_perfil_directo',{p_alumno:a.id})
   if(!user||Number(user.id)!==+a.id||![1,2].includes(user.grade)||!user.periodNumber)throw Error('No se encontró un perfil de alumno válido.')
   const previous=game.people.get(String(user.id))
   if(!previous?.race&&!previous?.pending&&!(await access()).abierto)throw Error('MathyKart está cerrado por el maestro.')
   if(ws.readyState!==1)return
   player=game.attach(user,reply,a.tab);clearTimeout(timeout)
  }catch(err){
   if(player&&!owns())return
   reply({type:'error',code:err.code==='pilot_busy'?'pilot_busy':undefined,message:err instanceof SyntaxError?'Formato incorrecto.':['TimeoutError','AbortError','TypeError'].includes(err.name)?'MathWallet no respondió a tiempo. Vuelve a intentarlo.':err.message})
   if(!player)ws.close(1008)
  }
 })
})
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping()}}},7500)
setInterval(game.pulse,50)
server.listen(port,host,()=>console.log('MathyKart v3 · Servidor de salas · '+port))
