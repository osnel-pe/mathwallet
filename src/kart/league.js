import {roadRules} from './routes.js'
import {grid,makeTrack,step,rank,tick,maxTicks,tracks,cars,maxGrid,minSoloBots} from './world.js'
import {correct,prompt,question} from './questions.js'
export const faces=['🏁','🔥','⚡','👏','🚀','😎','🤝','💪']
export const fee=50,clockNow=()=>Date.now()
const short=p=>({id:p.id,name:p.name,group:p.group,avatar:p.avatar,car:p.car})
const clean=s=>String(s??'').trim().replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e]/g,'').slice(0,80)
const demand=(ok,msg)=>{if(!ok)throw Error(msg)}
export const entryPrize=20
export const positionPrize=place=>Number.isInteger(place)&&place>=1&&place<=5?12-place*2:0
// Solo el servidor valida respuestas, posiciones y monedas.
export function league(wallet,now=clockNow){
 const people=new Map(),rooms=new Map(),races=new Set()
 const send=(p,type,data)=>p.send({type,...data})
 const status=p=>send(p,'status',{racing:!!p.race||!!p.pending||!!p.receipt,used:p.used,me:short(p),grade:p.grade,version:3,gridRules:1,roadRules,period:p.period})
 const list=()=>{
  for(const p of people.values()){
   if(p.race||p.pending||p.offline)continue
   const online=Array.from(people.values()).filter(x=>x.grade===p.grade&&x.period===p.period&&!x.race&&!x.pending&&!x.offline)
   const available=Array.from(rooms.values()).filter(r=>!r.solo&&r.owner.grade===p.grade&&r.owner.period===p.period&&(r.scope==='grade'||r.owner.group===p.group)&&!r.starting&&r.members.length+r.bots<maxGrid)
   send(p,'lobby',{online:online.map(short),rooms:available.map(r=>({id:r.id,track:r.track,host:r.owner.name,count:r.members.length,bots:r.bots,scope:r.scope})),room:p.room?{id:p.room.id,track:p.room.track,owner:p.room.owner.id,scope:p.room.scope,players:p.room.members.map(short),ready:p.room.members.filter(s=>s.ready&&!s.offline).map(s=>s.id),starting:p.room.starting,solo:p.room.solo,bots:p.room.bots}:null})
  }
 }
 const snapshot=r=>({id:r.id,frame:r.frame,taken:r.track.taken.slice(),players:r.players.map(x=>[x.d,x.x,x.v,x.boost,x.hit,x.coins,x.energy,x.turn,x.finished,x.quit||false,x.eventId,x.effect,x.delta,x.fall,x.edge,x.belt.slice(),x.shield,x.magnet,x.comet,x.stun,x.slow,x.cooldown,x.fx,x.lap,x.flash,x.guard])})
 function resetDriver(p){
  const driver=p.race?.players.find(x=>x.id===p.id)
  if(driver){driver.control=0;driver.turboQueued=false;driver.use=null}
 }
 function detach(p){
  if(!p||people.get(p.id)!==p)return
  p.offline=now()+25000
  p.send=()=>{}
  resetDriver(p)
  list()
 }
 function attach(user,sendFn,tab){
  const p=people.get(String(user.id))
  if(!p)return add(user,sendFn,tab)
  if(p.offline&&!p.pending&&p.offline<=now()){remove(p);if(!people.has(p.id))return add(user,sendFn,tab)}
  demand(p.period===user.period&&p.group===user.group,'El grupo o el periodo del piloto cambió. Revisa tu perfil.')
  // Una recarga puede abrir el nuevo socket antes de que llegue el cierre viejo.
  // Nunca tomar el mando de otra pestaña activa solo por conocer el ID.
  const sameTab=!!tab&&tab===p.tab
  const finished=!!p.receipt&&!p.pending&&!p.race&&!p.room&&!p.busy
  if(!p.offline&&!sameTab&&!finished){
   throw Object.assign(Error('Este piloto ya tiene MathyKart abierto.'),{code:'pilot_busy'})
  }
  const previous=p.send
  p.offline=0;p.send=sendFn;p.tab=tab
  resetDriver(p)
  if(previous!==sendFn)previous({type:'replaced'})
  status(p);list()
  if(p.race){
   const r=p.race
   send(p,'start',{id:r.id,track:r.track,players:r.players,delay:Math.max(0,r.start-now()),resumed:true})
   if(r.frame)send(p,'frame',snapshot(r))
  }else if(p.pending){
   send(p,'finish',p.pending)
  }else if(p.room){
   if(p.q)send(p,'gate',{q:prompt(p.q),track:p.room.track})
   else send(p,'ready',{})
  }else if(p.receipt)send(p,'result',p.receipt)
  return p
 }
 const leave=p=>{
  const r=p.room
  if(!r)return
  p.ready=false;p.q=null;p.room=null
  r.members=r.members.filter(s=>s!==p)
  if(!r.members.length)rooms.delete(r.id)
  else if(r.owner===p)r.owner=r.members[0]
 }
 function add(user,sendFn,tab){
  const id=String(user.id)
  demand(!people.has(id),'Este piloto ya tiene MathyKart abierto.')
  const p={...user,id,car:0,send:sendFn,tab,lastChat:0,ready:false}
  people.set(id,p);status(p);list()
  return p
 }
 function remove(p){
  if(!p||people.get(p.id)!==p)return
  if(p.race){
   const r=p.race,player=r.players.find(s=>s.id===p.id)
   if(player&&!player.finished){player.quit=true;settle(p,r,player,null)}
  }
  if(p.pending){p.offline=now()+25000;p.send=()=>{};leave(p);list();return}
  leave(p);people.delete(p.id);list()
 }
 async function checkAccess(){
  if(!wallet.access)return
  const state=await wallet.access()
  demand(state?.abierto===true,'MathyKart está cerrado por el maestro.')
 }
 async function start(r){
  demand(r.solo?r.members.length===1:r.members.length>=3,'Se necesitan al menos 3 alumnos para jugar en grupo.')
  demand(r.members.length+r.bots<=maxGrid&&(!r.solo||r.bots>=minSoloBots),'Revisa la cantidad de bots.')
  demand(!r.starting&&r.members.every(s=>s.ready&&!s.offline),'Todos deben acertar su pregunta antes de arrancar.')
  r.starting=true
  const members=r.members.slice()
  try{
   await checkAccess()
   demand(members.length===r.members.length&&members.every(p=>p.room===r&&!p.offline&&p.ready),'Ha cambiado la sala. Comprueba los jugadores.')
   const roster=members.map(p=>p.id).sort().join(',')
   if(r.roster!==roster){r.folio=wallet.uuid();r.roster=roster}
   const raceId=r.folio
   const seed=wallet.seed()
   await wallet.reserve(raceId,members,r.track,r.solo)
   const race={id:raceId,track:makeTrack(r.track,seed),players:grid(members.map(short),seed,r.bots),start:now()+5500,frame:0,humans:members,chat:[]}
   rooms.delete(r.id)
   for(const p of members){
    p.used++;p.room=null;p.q=null;p.ready=false
    if(people.get(p.id)!==p){race.players.find(s=>s.id===p.id).quit=true;continue}
    p.race=race;status(p)
    send(p,'start',{id:race.id,track:race.track,players:race.players,delay:5500})
   }
   races.add(race)
  }finally{r.starting=false;list()}
 }
 async function finish(p){
  const result=p.pending
  if(!result||p.settling)return
  p.settling=true
  try{
   const confirmed=await wallet.reward(result.id,p,result.place,result.coins)
   if(confirmed!==result.amount)throw Error('El importe recibido no coincide.')
   p.pending=null;p.receipt=result
   send(p,'result',p.receipt)
   list()
  }catch{
   p.retryAt=now()+Math.min(30000,1000*2**Math.min(5,p.retries++))
   send(p,'error',{message:'Premio pendiente de confirmación. Se volverá a intentar.'})
  }finally{p.settling=false}
 }
 function settle(p,r,s,place){
  if(p.race!==r)return
  const bonus=positionPrize(place)
  const result={id:r.id,total:r.players.length,place,coins:s.coins,seconds:s.finished,track:r.track.id,bonus,amount:entryPrize+s.coins+bonus}
  p.race=null;p.pending=result;p.retries=0;p.retryAt=0
  send(p,'finish',result)
  void finish(p)
 }
 async function act(p,a){
  if(!p||people.get(p.id)!==p||p.offline)return
  const type=a?.type
  if(type==='ackResult'){
   if(p.receipt?.id===a.id)p.receipt=null
   return
  }
  if(type==='use'){
   const s=p.race?.players.find(x=>x.id===p.id)
   if(s&&a.race===p.race.id&&now()>=p.race.start&&!s.use&&!s.fall&&!s.stun&&!s.cooldown&&
      Number.isSafeInteger(a.id)&&s.belt.some(x=>x?.[0]===a.id))s.use=a.id
   return
  }
  if(type==='input'){
   const s=p.race?.players.find(x=>x.id===p.id)
   if(s&&Number.isInteger(a.value)){if(a.value&4)s.turboQueued=true;s.control=a.value&15;s.controlAt=now()}
   return
  }
  if(type==='chat'){
   if(!p.race||now()-p.lastChat<1400)return
   const text=clean(a.text)
   if(!text||(!faces.includes(text)&&(!/^[\p{L}\p{N} .,!¡¿?'-]+$/u.test(text)||/(https?|www|@|\d{5}|\.com|\.mx)/i.test(text))))throw Error('Usa texto breve sin enlaces ni datos personales.')
   p.lastChat=now()
   for(const x of p.race.humans)send(x,'chat',{name:p.name,text})
   return
  }
  demand(!p.busy,'Espera un momento.')
  p.busy=true
  try{
   if(type==='retryPayment'){await finish(p);return}
   demand(!p.race&&!p.pending&&!p.room?.starting,'Ya hay una carrera en curso.')
   if(type==='leave'){leave(p);list();return}
   demand(p.used<fee,'Ya corriste las 50 carreras del periodo.')
   if(type==='create'||type==='join'){
    const owner=p.send
    await checkAccess()
    if(owner!==p.send)return
    demand(!p.offline&&people.get(p.id)===p,'La conexión se ha cerrado.')
    demand(!p.room&&cars[a.car]&&Number.isInteger(a.car),'Elige primero un coche.')
    let r
    if(type==='create'){
     demand(tracks[a.track]&&Number.isInteger(a.track),'Elige una pista.')
     const solo=a.solo===true,bots=a.bots
     demand(Number.isInteger(bots)&&bots>=(solo?minSoloBots:0)&&bots<=maxGrid-(solo?1:3),
      bots===undefined?'Actualiza MathWallet para elegir la cantidad de bots.':solo?'Elige entre 9 y 19 bots.':'Elige entre 0 y 17 bots para dejar sitio a tres alumnos.')
     r={id:wallet.uuid(),owner:p,track:a.track,scope:a.scope==='grade'?'grade':'group',members:[],solo,bots}
     rooms.set(r.id,r)
    }else{
     r=rooms.get(a.id)
     demand(r&&!r.solo&&!r.starting&&r.members.length+r.bots<maxGrid&&r.owner.grade===p.grade&&r.owner.period===p.period&&(r.scope==='grade'||r.owner.group===p.group),'Esa sala no está disponible.')
    }
    p.car=a.car;p.receipt=null
    r.members.push(p);p.room=r;p.ready=false
    p.q=question(p.grade,wallet.seed(),p.used)
    send(p,'gate',{q:prompt(p.q),track:r.track});list()
   }else if(type==='bots'){
    const r=p.room
    demand(r&&!r.solo&&r.owner===p,'Solo quien creó la sala puede ajustar los bots.')
    demand(Number.isInteger(a.bots)&&a.bots>=0&&a.bots<=maxGrid-Math.max(3,r.members.length),'No hay espacio para tantos bots.')
    r.bots=a.bots;list()
   }else if(type==='answer'){
    demand(p.room&&p.q,'Vuelve a elegir una sala.')
    if(!correct(p.q,a)){send(p,'retry',{tip:p.q.tip});return}
    p.q=null;p.ready=true
    send(p,'ready',{});list()
    if(p.room.solo)await start(p.room)
   }else if(type==='start'){
    demand(p.room?.owner===p,'Solo quien creó la sala puede iniciar.')
    await start(p.room)
   }
  }finally{p.busy=false}
 }
 function pulse(){
  for(const p of people.values()){
   if(p.pending&&p.retryAt<=now()&&!p.settling)void finish(p)
   if(p.offline&&p.offline<=now()&&!p.pending&&!p.room?.starting)remove(p)
   else if(p.race){
    const s=p.race.players.find(x=>x.id===p.id)
    if(s?.control&&now()-s.controlAt>1600)s.control=0
   }
  }
  for(const r of races){
   const target=Math.min(maxTicks,Math.floor((now()-r.start)/(tick*1000)))
   if(target<0||target<=r.frame)continue
   while(r.frame<target)step(r.track,r.players,r.frame++)
   const final=rank(r.players)
   for(const p of r.humans){
    if(p.race!==r)continue
    const s=r.players.find(x=>x.id===p.id)
    // Entregar también el último fotograma antes de liquidar el premio.
    send(p,'frame',snapshot(r))
    if(!s.finished&&r.frame<maxTicks)continue
    settle(p,r,s,s.finished?final.indexOf(s)+1:null)
   }
   if(r.humans.every(p=>!p.race||p.race!==r)){races.delete(r);list()}
  }
 }
 return {add,attach,detach,remove,act,pulse,people}
}
