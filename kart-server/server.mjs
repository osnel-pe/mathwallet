import {WebSocketServer} from 'ws'
import {randomInt,randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {league} from '../src/kart/league.js'
const demo=process.argv.includes('--demo')
const port=Number(process.env.PORT||8787),host=demo?'127.0.0.1':'0.0.0.0'
const origin=demo?'http://127.0.0.1:'+port:process.env.MATHYKART_ORIGIN
const root=process.env.SUPABASE_URL?.replace(/\/$/,'')
const key=process.env.SUPABASE_SERVICE_ROLE_KEY
const period=Number(process.env.MATHYKART_PERIOD)
if(!demo&&(!/^https:\/\/[^/]+$/.test(origin)||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(root)||!key||![1,2,3,4,5,6].includes(period)))throw Error('Configura el origen, periodo y servidor de Supabase.')
const rpc=async(name,args,token=key)=>{
 const res=await fetch(root+(name?'/rest/v1/rpc/mw_kart_'+name:'/auth/v1/user'),{
  method:name?'POST':'GET',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:name?JSON.stringify(args):undefined,signal:AbortSignal.timeout(8000)
 })
 if(!res.ok)throw Error(name?'No se pudo validar la operación. Revisa el periodo y tu cuenta vinculada.':'La sesión de alumno no está vigente.')
 return res.json()
}
const cache=new Map()
const wallet={
 live:true,uuid:randomUUID,seed:()=>randomInt(1,2147483647),
 async reserve(id,members,track){
  if(demo){members.forEach(p=>cache.set(p.id,p.used+1));return}
  await rpc('iniciar',{p_folio:id,p_alumnos:members.map(p=>Number(p.id)),p_pista:track,p_periodo:period,p_ciclo:members[0].cycle})
 },
 async reward(id,p,place,amount){
  if(demo)return amount
  return rpc('premio',{p_folio:id,p_alumno:Number(p.id),p_puesto:place,p_total:amount})
 }
}
const game=league(wallet)
const site=demo?readFileSync(new URL('./demo.html',import.meta.url)):null
const server=createServer((req,res)=>{
 if(demo&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(site)}
 else if(req.url==='/health'){res.writeHead(200);res.end('ok')}
 else{res.writeHead(404);res.end()}
})
const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 if(req.headers.origin!==origin||req.url!=='/kart'||wss.clients.size>=400){socket.destroy();return}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
})
wss.on('connection',ws=>{
 let player,checking=false,count=0,last=Date.now()
 const timeout=setTimeout(()=>{if(!player)ws.close(1008)},12000)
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
   let user
   if(demo){
    const id=String(+a.id)
    user={id,name:'Piloto '+id,group:'1A',grade:1,period:'prueba',used:cache.get(id)||0,avatar:{modelo:'H',look:{pelo:+id%2?'rizo':'plata',ropa:'bomber',piel:'trigueno'}}}
   }else{
    if(typeof a.token!=='string'||a.token.length<20)throw Error('Se necesita una cuenta vinculada.')
    const auth=await rpc(null,null,a.token)
    user=await rpc('perfil',{p_uid:auth.id,p_alumno:+a.id,p_periodo:period})
   }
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
server.listen(port,host,()=>console.log('MathyKart · '+(demo?'Prueba local '+origin+'/?id=1':'Servidor de salas')+' · '+port))
